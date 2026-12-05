import { initialSchemaMigration, type Migration } from './001_initial_schema';
import { revisionScheduleMigration } from './002_revision_schedule';
import { taskLinksMigration } from './003_task_links';

export type { Migration };

export const MIGRATIONS: readonly Migration[] = [
  initialSchemaMigration,
  revisionScheduleMigration,
  taskLinksMigration,
];
