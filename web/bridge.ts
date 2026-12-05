/// <reference types="vite/client" />
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { MIGRATIONS } from '../electron/database/migrations';
import { buildRoutes } from '../electron/ipc/routes';
import { wrapIpcHandler } from '../electron/ipc/validators';
import { todayStr } from '../electron/services/dates';
import { planService } from '../electron/services/planService';
import type { AppInfo, BackupEntry, IpcResult, PreptrackApi } from '../src/shared/ipc';
import { dbManager } from './connection';
import { SqlJsConnection } from './sqljsDb';
import { loadDatabaseBytes, saveDatabaseBytes } from './storage';

const APP_VERSION = '0.1.0';
const READ_ONLY = /:(list|listQuestions|getAll|getSummary|getMonth|getDay|history|getInfo)$/;

let SQL: SqlJsStatic;
let lastSavedBytes = 0;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function migrate(conn: SqlJsConnection): void {
  conn.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)`);
  const done = new Set(
    (conn.prepare('SELECT version FROM schema_migrations').all() as Array<{ version: number }>).map((r) => r.version)
  );
  for (const m of [...MIGRATIONS].sort((a, b) => a.version - b.version)) {
    if (done.has(m.version)) continue;
    conn.transaction(() => {
      m.up(conn as never);
      conn.prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)').run(
        m.version, m.name, new Date().toISOString()
      );
    })();
  }
}

function openConnection(bytes?: Uint8Array): SqlJsConnection {
  const conn = new SqlJsConnection(new SQL.Database(bytes));
  conn.exec('PRAGMA foreign_keys = ON');
  return conn;
}

async function saveNow(): Promise<void> {
  clearTimeout(saveTimer);
  if (!dbManager.isConnected()) return;
  const bytes = dbManager.getConnection().export();
  lastSavedBytes = bytes.length;
  await saveDatabaseBytes(bytes);
}

function scheduleSave(): void {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void saveNow(), 400);
}

function download(bytes: Uint8Array, fileName: string): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/x-sqlite3' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

/**
 * Downloads the whole database as a .db file and records it in backup_history, so the Dashboard can
 * show "last backup" and remind people who have never saved a copy outside the browser.
 */
async function downloadBackup(): Promise<{ name: string; size: number }> {
  const conn = dbManager.getConnection();
  const now = new Date().toISOString();
  const name = `preptrack-backup-${todayStr()}.db`;
  conn
    .prepare(
      `INSERT INTO backup_history (file_name, file_path, backup_type, size_bytes, schema_version, created_at, status)
       VALUES (?, 'Downloaded to your computer', 'manual', 0, ?, ?, 'completed')`
    )
    .run(`${name}#${now}`, dbManager.getSchemaVersion(), now);
  const bytes = conn.export();
  download(bytes, name);
  await saveNow();
  return { name, size: bytes.length };
}

let storagePersisted = false;

/** Asks the browser not to evict this site's data when disk space runs low (it may say no). */
async function requestPersistentStorage(): Promise<void> {
  try {
    if (!navigator.storage?.persist) return;
    storagePersisted = (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    storagePersisted = false;
  }
}

const ok = <T,>(data: T): Promise<IpcResult<T>> => Promise.resolve({ ok: true, data });
const fail = <T,>(message: string): Promise<IpcResult<T>> =>
  Promise.resolve({ ok: false, error: { code: 'UNSUPPORTED', message } });

function buildApi(): PreptrackApi {
  const routes = buildRoutes();
  // Typed loosely on purpose: PreptrackApi gives each channel its precise signature.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const call = (channel: string) => async (arg?: unknown): Promise<any> => {
    const result = await wrapIpcHandler(channel, () => routes[channel](arg));
    if (!READ_ONLY.test(channel)) scheduleSave();
    return result;
  };


  const backupEntry = (fileName: string, size: number): BackupEntry => ({
    fileName, filePath: 'Downloaded to your computer', backupType: 'manual', sizeBytes: size,
    schemaVersion: dbManager.getSchemaVersion(), createdAt: new Date().toISOString(), existsOnDisk: false,
  });

  return {
    app: {
      getInfo: () =>
        ok<AppInfo>({
          appName: 'PrepTrack', appVersion: APP_VERSION, electronVersion: 'n/a (web)',
          chromeVersion: navigator.userAgent, nodeVersion: 'n/a (web)', platform: 'web', arch: '',
          userDataPath: 'This browser', databasePath: 'This browser (IndexedDB)', backupsDir: 'Downloads',
          logsDir: '', schemaVersion: dbManager.getSchemaVersion(), offlineMode: true,
          databaseStatus: dbManager.isConnected() ? 'connected' : 'error', databaseSizeBytes: lastSavedBytes,
          storagePersisted,
        }),
      openUserDataFolder: () => ok({ opened: false }),
      openBackupsFolder: () => ok({ opened: false }),
    },
    dashboard: { getSummary: call('dashboard:getSummary'), saveDailyCheckIn: call('dashboard:saveDailyCheckIn') },
    subjects: {
      list: call('subjects:list'), create: call('subjects:create'), delete: call('subjects:delete'),
      clearTestRecords: call('subjects:clearTestRecords'), update: call('subjects:update'),
    },
    topics: { list: call('topics:list'), create: call('topics:create'), update: call('topics:update'), delete: call('topics:delete') },
    dsa: { list: call('dsa:list'), create: call('dsa:create'), update: call('dsa:update'), delete: call('dsa:delete') },
    revisions: {
      list: call('revisions:list'), complete: call('revisions:complete'), reopen: call('revisions:reopen'),
      reschedule: call('revisions:reschedule'), setNotes: call('revisions:setNotes'), create: call('revisions:create'),
      history: call('revisions:history'), delete: call('revisions:delete'),
    },
    daily: {
      getDay: call('daily:getDay'), createTask: call('daily:createTask'), updateTask: call('daily:updateTask'),
      deleteTask: call('daily:deleteTask'), createSession: call('daily:createSession'), deleteSession: call('daily:deleteSession'),
    },
    calendar: { getMonth: call('calendar:getMonth'), getDay: call('calendar:getDay') },
    companies: {
      list: call('companies:list'), create: call('companies:create'), update: call('companies:update'), delete: call('companies:delete'),
      listQuestions: call('companyQuestions:list'), addQuestion: call('companyQuestions:create'), deleteQuestion: call('companyQuestions:delete'),
    },
    college: { list: call('college:list'), create: call('college:create'), update: call('college:update'), delete: call('college:delete') },
    plan: { loadStarter: call('plan:loadStarter') },
    analytics: { getSummary: call('analytics:getSummary') },
    settings: { getAll: call('settings:getAll'), update: call('settings:update') },
    web: {
      resetData: async () => {
        await resetWebData();
        return { ok: true as const, data: { reset: true as const } };
      },
    },
    backup: {
      list: () => ok<BackupEntry[]>([]),
      create: async () => {
        const { name, size } = await downloadBackup();
        return { ok: true as const, data: { backup: backupEntry(name, size), prunedCount: 0 } };
      },
      restore: () => fail('Restore from the list is not available in the browser. Use "Restore from file" instead.'),
      exportToFile: async () => {
        await downloadBackup();
        return { ok: true as const, data: { canceled: false, exportedPath: 'Downloaded to your computer' } };
      },
      importFromFile: async () => {
        const file = await pickFile('.db,.sqlite,application/x-sqlite3');
        if (!file) return { ok: true as const, data: { canceled: true, restore: null } };
        try {
          const candidate = openConnection(new Uint8Array(await file.arrayBuffer()));
          candidate.prepare('SELECT COUNT(*) AS c FROM Subjects').get(); // throws if not a PrepTrack database
          dbManager.close();
          dbManager.attach(candidate);
          migrate(candidate);
          await saveNow();
          return {
            ok: true as const,
            data: { canceled: false, restore: { restoredFrom: file.name, safetyBackupPath: '', schemaVersion: dbManager.getSchemaVersion() } },
          };
        } catch {
          return { ok: false as const, error: { code: 'INVALID_BACKUP', message: 'That file is not a valid PrepTrack backup.' } };
        }
      },
    },
  };
}

/** Starts the in-browser database and installs window.preptrack (the same API the desktop preload exposes). */
export async function initWebApp(): Promise<void> {
  SQL = await initSqlJs({ locateFile: () => wasmUrl });
  const saved = await loadDatabaseBytes();
  const conn = openConnection(saved ?? undefined);
  dbManager.attach(conn);
  migrate(conn);
  // First visit gets all built-in subjects, topics and DSA problems; returning visitors get anything newer.
  // The dated plan only starts when the person asks for it.
  planService.syncContent();
  await saveNow();
  await requestPersistentStorage();

  window.preptrack = buildApi();
  const flush = () => void saveNow();
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}

/** Wipes this browser's data and reloads with a fresh copy of the starter content. */
export async function resetWebData(): Promise<void> {
  dbManager.close();
  const conn = openConnection();
  dbManager.attach(conn);
  migrate(conn);
  planService.syncContent();
  await saveNow();
}
