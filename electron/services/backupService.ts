import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import type {
  BackupEntry,
  BackupResult,
  BackupType,
  RestoreResult,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { runMigrations } from '../database/migrator';
import { logger } from '../logger';
import { SettingsService } from './settingsService';

const REQUIRED_CORE_TABLES = [
  'schema_migrations',
  'AppSettings',
  'Subjects',
  'Topics',
  'DailyTasks',
  'StudySessions',
  'DSAProblems',
  'Revisions',
  'RevisionHistory',
];

function getLocalDateStamp(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function sanitizeLabel(label?: string): string {
  if (!label) {
    return '';
  }
  const clean = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return clean ? `-${clean}` : '';
}

function removeWalSidecars(dbPath: string): void {
  for (const suffix of ['-wal', '-shm']) {
    const sidecar = `${dbPath}${suffix}`;
    if (fs.existsSync(sidecar)) {
      fs.unlinkSync(sidecar);
    }
  }
}

export class BackupService {
  private readonly settingsService: SettingsService;

  constructor(private readonly manager: DatabaseManager = dbManager) {
    this.settingsService = new SettingsService(manager);
  }

  async createBackup(backupType: BackupType, label?: string): Promise<BackupResult> {
    const db = this.manager.getDb();
    const backupsDir = this.manager.getBackupsDir();
    fs.mkdirSync(backupsDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeLabel = sanitizeLabel(label);
    const fileName = `preptrack-${backupType}-${timestamp}${safeLabel}.db`;
    const filePath = path.join(backupsDir, fileName);

    await db.backup(filePath);

    const sizeBytes = fs.statSync(filePath).size;
    const schemaVersion = this.manager.getSchemaVersion();
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO backup_history (file_name, file_path, backup_type, size_bytes, schema_version, created_at, status)
       VALUES (?, ?, ?, ?, ?, ?, 'completed')`
    ).run(fileName, filePath, backupType, sizeBytes, schemaVersion, createdAt);

    let prunedCount = 0;
    if (backupType === 'auto-daily') {
      const settings = this.settingsService.getAll();
      prunedCount = this.pruneAutoBackups(settings.autoBackupRetention);
    }

    logger.info('Backup', `Created ${backupType} backup: ${fileName} (${sizeBytes} bytes)`);

    return {
      backup: {
        fileName,
        filePath,
        backupType,
        sizeBytes,
        schemaVersion,
        createdAt,
        existsOnDisk: true,
      },
      prunedCount,
    };
  }

  async ensureDailyAutoBackup(): Promise<BackupResult | null> {
    const settings = this.settingsService.getAll();
    if (!settings.autoBackupEnabled) {
      return null;
    }

    const today = getLocalDateStamp();
    const db = this.manager.getDb();
    const existing = db
      .prepare(
        // created_at is UTC, but "today" is the local date (in India the two differ between midnight and
        // 5:30 AM). Auto-daily backups are named with the local date, so match on the file name instead.
        `SELECT file_name, file_path FROM backup_history
         WHERE backup_type = 'auto-daily' AND file_name LIKE ?
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(`%-${today}.db`) as { file_name: string; file_path: string } | undefined;

    if (existing && fs.existsSync(existing.file_path)) {
      return null;
    }

    return this.createBackup('auto-daily', today);
  }

  pruneAutoBackups(keepCount: number): number {
    const retention = Math.max(1, keepCount);
    const db = this.manager.getDb();
    const rows = db
      .prepare(
        `SELECT id, file_name, file_path FROM backup_history
         WHERE backup_type = 'auto-daily'
         ORDER BY created_at DESC`
      )
      .all() as Array<{ id: number; file_name: string; file_path: string }>;

    const toDelete = rows.slice(retention);
    let pruned = 0;

    for (const row of toDelete) {
      try {
        if (fs.existsSync(row.file_path)) {
          fs.unlinkSync(row.file_path);
        }
        db.prepare(`DELETE FROM backup_history WHERE id = ?`).run(row.id);
        pruned += 1;
      } catch (err) {
        logger.warn('Backup', `Failed to prune old backup ${row.file_name}`, err);
      }
    }

    return pruned;
  }

  listBackups(): BackupEntry[] {
    const db = this.manager.getDb();
    const backupsDir = this.manager.getBackupsDir();

    const rows = db
      .prepare(
        `SELECT file_name, file_path, backup_type, size_bytes, schema_version, created_at
         FROM backup_history
         ORDER BY created_at DESC`
      )
      .all() as Array<{
      file_name: string;
      file_path: string;
      backup_type: BackupType;
      size_bytes: number;
      schema_version: number | null;
      created_at: string;
    }>;

    const entriesByName = new Map<string, BackupEntry>();
    for (const row of rows) {
      const existsOnDisk = fs.existsSync(row.file_path);
      const sizeBytes = existsOnDisk ? fs.statSync(row.file_path).size : row.size_bytes;
      entriesByName.set(row.file_name, {
        fileName: row.file_name,
        filePath: row.file_path,
        backupType: row.backup_type,
        sizeBytes,
        schemaVersion: row.schema_version,
        createdAt: row.created_at,
        existsOnDisk,
      });
    }

    if (fs.existsSync(backupsDir)) {
      const files = fs.readdirSync(backupsDir).filter((name) => name.endsWith('.db'));
      for (const fileName of files) {
        if (!entriesByName.has(fileName)) {
          const fullPath = path.join(backupsDir, fileName);
          const stat = fs.statSync(fullPath);
          entriesByName.set(fileName, {
            fileName,
            filePath: fullPath,
            backupType: fileName.includes('pre-migration')
              ? 'pre-migration'
              : fileName.includes('pre-restore')
                ? 'pre-restore'
                : fileName.includes('auto-daily')
                  ? 'auto-daily'
                  : 'manual',
            sizeBytes: stat.size,
            schemaVersion: null,
            createdAt: stat.mtime.toISOString(),
            existsOnDisk: true,
          });
        }
      }
    }

    return Array.from(entriesByName.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  validateBackupFile(candidatePath: string): { schemaVersion: number } {
    if (!fs.existsSync(candidatePath)) {
      throw new Error('Selected backup file does not exist.');
    }
    const stat = fs.statSync(candidatePath);
    if (!stat.isFile() || stat.size === 0) {
      throw new Error('Selected backup file is empty or invalid.');
    }

    let candidateDb: Database.Database | null = null;
    try {
      candidateDb = new Database(candidatePath, {
        readonly: true,
        fileMustExist: true,
      });

      const integrity = candidateDb.pragma('integrity_check', { simple: true });
      if (integrity !== 'ok') {
        throw new Error(`Backup integrity check failed: ${String(integrity)}`);
      }

      const tables = candidateDb
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
        .all() as Array<{ name: string }>;
      const tableSet = new Set(tables.map((t) => t.name));

      for (const required of REQUIRED_CORE_TABLES) {
        if (!tableSet.has(required)) {
          throw new Error(
            `File is not a valid PrepTrack backup (missing table: ${required}).`
          );
        }
      }

      const row = candidateDb
        .prepare(`SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations`)
        .get() as { version: number };

      return { schemaVersion: row.version };
    } finally {
      if (candidateDb && candidateDb.open) {
        candidateDb.close();
      }
    }
  }

  async restoreFromBackupName(fileName: string): Promise<RestoreResult> {
    if (!fileName || path.basename(fileName) !== fileName || !fileName.endsWith('.db')) {
      throw new Error('Invalid backup filename.');
    }

    const backupsDir = path.resolve(this.manager.getBackupsDir());
    const resolvedPath = path.resolve(backupsDir, fileName);
    if (!resolvedPath.startsWith(`${backupsDir}${path.sep}`)) {
      throw new Error('Backup path escapes the backups directory.');
    }

    return this.restoreFromPath(resolvedPath);
  }

  async restoreFromPath(sourcePath: string): Promise<RestoreResult> {
    // 1. Validate the candidate backup BEFORE touching the live database.
    this.validateBackupFile(sourcePath);

    // 2. Create a reversible safety snapshot of the current database.
    const safetyBackup = await this.createBackup('pre-restore', 'safety');
    const dbPath = this.manager.getDatabasePath();
    const backupsDir = this.manager.getBackupsDir();

    // 3. Close live connection, clear WAL sidecars, and replace database file.
    this.manager.close();
    try {
      removeWalSidecars(dbPath);
      fs.copyFileSync(sourcePath, dbPath);
      const reopenedDb = this.manager.reopen();
      const migrationResult = await runMigrations(reopenedDb, backupsDir);

      // Record the safety backup inside the restored DB history too if missing
      reopenedDb
        .prepare(
          `INSERT OR IGNORE INTO backup_history (file_name, file_path, backup_type, size_bytes, schema_version, created_at, status)
           VALUES (?, ?, 'pre-restore', ?, ?, ?, 'completed')`
        )
        .run(
          safetyBackup.backup.fileName,
          safetyBackup.backup.filePath,
          safetyBackup.backup.sizeBytes,
          safetyBackup.backup.schemaVersion ?? migrationResult.currentVersion,
          safetyBackup.backup.createdAt
        );

      logger.info('Backup', `Restored database from ${sourcePath}`);

      return {
        restoredFrom: sourcePath,
        safetyBackupPath: safetyBackup.backup.filePath,
        schemaVersion: migrationResult.currentVersion,
      };
    } catch (error) {
      logger.error('Backup', 'Restore failed, rolling back to safety backup.', error);
      try {
        this.manager.close();
        removeWalSidecars(dbPath);
        fs.copyFileSync(safetyBackup.backup.filePath, dbPath);
        this.manager.reopen();
      } catch (rollbackError) {
        logger.error('Backup', 'Rollback after failed restore also failed.', rollbackError);
      }
      throw error;
    }
  }
}

export const backupService = new BackupService();
