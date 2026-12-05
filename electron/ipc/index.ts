import { ipcMain } from 'electron';
import { registerAppHandlers } from './appHandlers';
import { registerBackupHandlers } from './backupHandlers';
import { buildRoutes } from './routes';
import { wrapIpcHandler } from './validators';

export function registerAllIpcHandlers(): void {
  registerAppHandlers();
  registerBackupHandlers();

  // All data channels share one definition with the browser build (see routes.ts).
  for (const [channel, route] of Object.entries(buildRoutes())) {
    ipcMain.handle(channel, (_event, arg: unknown) => wrapIpcHandler(channel, () => route(arg)));
  }
}
