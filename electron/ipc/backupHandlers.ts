import { BrowserWindow, dialog, ipcMain } from 'electron';
import {
  IPC_CHANNELS,
  type ExportBackupResult,
  type ImportBackupResult,
} from '../../src/shared/ipc';
import { dbManager } from '../database/connection';
import { backupService } from '../services/backupService';
import {
  validateBackupFileName,
  validateBackupLabel,
  wrapIpcHandler,
} from './validators';

export function registerBackupHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.BACKUP_LIST, () =>
    wrapIpcHandler(IPC_CHANNELS.BACKUP_LIST, () => {
      return backupService.listBackups();
    })
  );

  ipcMain.handle(IPC_CHANNELS.BACKUP_CREATE, (_event, label: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.BACKUP_CREATE, async () => {
      const validLabel = validateBackupLabel(label);
      return backupService.createBackup('manual', validLabel);
    })
  );

  ipcMain.handle(IPC_CHANNELS.BACKUP_RESTORE, (_event, fileName: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.BACKUP_RESTORE, async () => {
      const validName = validateBackupFileName(fileName);
      return backupService.restoreFromBackupName(validName);
    })
  );

  ipcMain.handle(IPC_CHANNELS.BACKUP_EXPORT, (event) =>
    wrapIpcHandler<ExportBackupResult>(IPC_CHANNELS.BACKUP_EXPORT, async () => {
      const owner = BrowserWindow.fromWebContents(event.sender) ?? undefined;
      const dateStr = new Date().toISOString().slice(0, 10);
      const dialogOpts = {
        title: 'Export PrepTrack Database Backup',
        defaultPath: `preptrack-backup-${dateStr}.db`,
        filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      };

      const result = owner
        ? await dialog.showSaveDialog(owner, dialogOpts)
        : await dialog.showSaveDialog(dialogOpts);

      if (result.canceled || !result.filePath) {
        return { canceled: true, exportedPath: null };
      }

      const db = dbManager.getDb();
      await db.backup(result.filePath);

      return { canceled: false, exportedPath: result.filePath };
    })
  );

  ipcMain.handle(IPC_CHANNELS.BACKUP_IMPORT, (event) =>
    wrapIpcHandler<ImportBackupResult>(IPC_CHANNELS.BACKUP_IMPORT, async () => {
      const owner = BrowserWindow.fromWebContents(event.sender) ?? undefined;
      const dialogOpts: Electron.OpenDialogOptions = {
        title: 'Import & Restore PrepTrack Backup',
        properties: ['openFile'],
        filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      };

      const result = owner
        ? await dialog.showOpenDialog(owner, dialogOpts)
        : await dialog.showOpenDialog(dialogOpts);

      if (result.canceled || result.filePaths.length === 0) {
        return { canceled: true, restore: null };
      }

      const restore = await backupService.restoreFromPath(result.filePaths[0]);
      return { canceled: false, restore };
    })
  );
}
