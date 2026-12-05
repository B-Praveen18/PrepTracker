import { initialSchemaMigration, type Migration } from './001_initial_schema';

export type { Migration };

export const MIGRATIONS: readonly Migration[] = [initialSchemaMigration];
