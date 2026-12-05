import { initialSchemaMigration, type Migration } from './001_initial_schema';
import { revisionScheduleMigration } from './002_revision_schedule';

export type { Migration };

export const MIGRATIONS: readonly Migration[] = [initialSchemaMigration, revisionScheduleMigration];
