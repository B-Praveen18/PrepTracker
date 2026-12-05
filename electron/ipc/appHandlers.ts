import { app, ipcMain, shell } from 'electron';
import path from 'node:path';
import { IPC_CHANNELS, type AppInfo } from '../../src/shared/ipc';
import { dbManager } from '../database/connection';
import { wrapIpcHandler } from './validators';

export function registerAppHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.APP_GET_INFO, () =>
    wrapIpcHandler<AppInfo>(IPC_CHANNELS.APP_GET_INFO, () => {
      const userDataPath = app.getPath('userData');
      return {
        appName: app.getName(),
        appVersion: app.getVersion(),
        electronVersion: process.versions.electron,
        chromeVersion: process.versions.chrome,
        nodeVersion: process.versions.node,
        platform: process.platform,
        arch: process.arch,
        userDataPath,
        databasePath: dbManager.getDatabasePath(),
        backupsDir: dbManager.getBackupsDir(),
        logsDir: path.join(userDataPath, 'logs'),
        schemaVersion: dbManager.isConnected() ? dbManager.getSchemaVersion() : 0,
        offlineMode: true,
        databaseStatus: dbManager.isConnected() ? 'connected' : 'error',
        databaseSizeBytes: dbManager.getFileSizeBytes(),
      };
    })
  );

  ipcMain.handle(IPC_CHANNELS.APP_OPEN_USER_DATA_FOLDER, () =>
    wrapIpcHandler(IPC_CHANNELS.APP_OPEN_USER_DATA_FOLDER, async () => {
      const result = await shell.openPath(app.getPath('userData'));
      if (result) {
        throw new Error(result);
      }
      return { opened: true };
    })
  );

  ipcMain.handle(IPC_CHANNELS.APP_OPEN_BACKUPS_FOLDER, () =>
    wrapIpcHandler(IPC_CHANNELS.APP_OPEN_BACKUPS_FOLDER, async () => {
      const result = await shell.openPath(dbManager.getBackupsDir());
      if (result) {
        throw new Error(result);
      }
      return { opened: true };
    })
  );
}
