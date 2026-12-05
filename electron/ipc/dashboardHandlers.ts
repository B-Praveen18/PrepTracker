import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../src/shared/ipc';
import { dashboardService } from '../services/dashboardService';
import { validateDailyCheckInInput, wrapIpcHandler } from './validators';

export function registerDashboardHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.DASHBOARD_GET_SUMMARY, () =>
    wrapIpcHandler(IPC_CHANNELS.DASHBOARD_GET_SUMMARY, () => {
      return dashboardService.getSummary();
    })
  );

  ipcMain.handle(IPC_CHANNELS.DASHBOARD_SAVE_CHECKIN, (_event, payload: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.DASHBOARD_SAVE_CHECKIN, () => {
      const validated = validateDailyCheckInInput(payload);
      return dashboardService.saveDailyCheckIn(validated);
    })
  );
}
