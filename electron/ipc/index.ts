import { registerAppHandlers } from './appHandlers';
import { registerBackupHandlers } from './backupHandlers';
import { registerDashboardHandlers } from './dashboardHandlers';
import { registerModuleHandlers } from './moduleHandlers';
import { registerSettingsHandlers } from './settingsHandlers';
import { registerSubjectHandlers } from './subjectHandlers';

export function registerAllIpcHandlers(): void {
  registerAppHandlers();
  registerDashboardHandlers();
  registerSettingsHandlers();
  registerBackupHandlers();
  registerSubjectHandlers();
  registerModuleHandlers();
}
