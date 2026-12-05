import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../src/shared/ipc';
import { settingsService } from '../services/settingsService';
import { validateUpdateSettingsInput, wrapIpcHandler } from './validators';

export function registerSettingsHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_ALL, () =>
    wrapIpcHandler(IPC_CHANNELS.SETTINGS_GET_ALL, () => {
      return settingsService.getAll();
    })
  );

  ipcMain.handle(IPC_CHANNELS.SETTINGS_UPDATE, (_event, payload: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.SETTINGS_UPDATE, () => {
      const validated = validateUpdateSettingsInput(payload);
      return settingsService.update(validated);
    })
  );
}
