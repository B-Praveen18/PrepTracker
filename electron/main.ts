import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, dialog, session, shell } from 'electron';
import { dbManager } from './database/connection';
import { runMigrations } from './database/migrator';
import { registerAllIpcHandlers } from './ipc';
import { logger } from './logger';
import { backupService } from './services/backupService';
import { planService } from './services/planService';

if (process.env.PREPTRACK_USER_DATA_DIR) {
  app.setPath('userData', process.env.PREPTRACK_USER_DATA_DIR);
}

app.setAppUserModelId('com.preptrack.desktop');

const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;
let isShuttingDown = false;

function resolveIconPath(): string | undefined {
  const candidates = [
    path.join(app.getAppPath(), 'build', 'icon.png'),
    path.join(process.resourcesPath, 'build', 'icon.png'),
    path.join(__dirname, '..', '..', 'build', 'icon.png'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function configureSecurityPolicies(devServerUrl: string | undefined): void {
  const csp = devServerUrl
    ? [
        "default-src 'self'",
        `script-src 'self' 'unsafe-inline' ${devServerUrl}`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self' data:",
        `connect-src 'self' ${devServerUrl} ws://127.0.0.1:5173 ws://localhost:5173`,
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
      ].join('; ')
    : [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self' data:",
        "connect-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join('; ');

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp],
      },
    });
  });
}

async function initializeBackend(): Promise<void> {
  const userDataPath = app.getPath('userData');
  const logsDir = path.join(userDataPath, 'logs');
  const databasePath = path.join(userDataPath, 'data', 'preptrack.db');
  const backupsDir = path.join(userDataPath, 'backups');

  logger.init(logsDir);
  logger.info('Main', `Starting PrepTrack v${app.getVersion()} (userData: ${userDataPath})`);

  const db = dbManager.init(databasePath, backupsDir);
  await runMigrations(db, backupsDir);
  await backupService.ensureDailyAutoBackup();
  // Add any newer built-in subjects/problems (runs once per content version).
  planService.syncContent();
  registerAllIpcHandlers();
}

function createMainWindow(): BrowserWindow {
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  const iconPath = resolveIconPath();

  const win = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: 'PrepTrack',
    backgroundColor: '#0f172a',
    autoHideMenuBar: true,
    show: false,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  // Never open in-app windows; plain http(s) links go to the system browser instead.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, targetUrl) => {
    const allowedPrefix = devServerUrl ?? 'file://';
    if (!targetUrl.startsWith(allowedPrefix)) {
      event.preventDefault();
      logger.warn('Security', `Blocked external navigation attempt: ${targetUrl}`);
    }
  });

  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });

  if (devServerUrl) {
    void win.loadURL(devServerUrl);
  } else {
    const indexHtmlPath = path.join(app.getAppPath(), 'dist', 'index.html');
    void win.loadFile(indexHtmlPath);
  }

  return win;
}

process.on('uncaughtException', (error) => {
  logger.error('Process', 'Uncaught exception in main process', error);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Process', 'Unhandled promise rejection in main process', reason);
});

if (hasSingleInstanceLock) {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      configureSecurityPolicies(process.env.VITE_DEV_SERVER_URL);
      await initializeBackend();
      mainWindow = createMainWindow();
    } catch (error) {
      logger.error('Main', 'Fatal startup error', error);
      const message = error instanceof Error ? error.message : String(error);
      dialog.showErrorBox(
        'PrepTrack Startup Error',
        `PrepTrack could not initialize its local database.\n\nDetails: ${message}`
      );
      app.quit();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow();
    }
  });

  app.on('before-quit', () => {
    if (!isShuttingDown) {
      isShuttingDown = true;
      dbManager.close();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
