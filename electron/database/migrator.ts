import fs from 'node:fs';
import path from 'node:path';
import type Database from 'better-sqlite3';
import { MIGRATIONS, type Migration } from './migrations';
import { logger } from '../logger';

export interface MigrationRunResult {
  previousVersion: number;
  currentVersion: number;
  applied: string[];
  preMigrationBackupPath: string | null;
}

export async function runMigrations(
  db: Database.Database,
  backupsDir: string,
  migrations: readonly Migration[] = MIGRATIONS
): Promise<MigrationRunResult> {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db
    .prepare(`SELECT version FROM schema_migrations ORDER BY version ASC`)
    .all() as Array<{ version: number }>;

  const appliedSet = new Set(appliedRows.map((row) => row.version));
  const previousVersion =
    appliedRows.length > 0 ? appliedRows[appliedRows.length - 1].version : 0;

  const sortedMigrations = [...migrations].sort((a, b) => a.version - b.version);
  const pending = sortedMigrations.filter((m) => !appliedSet.has(m.version));

  if (pending.length === 0) {
    logger.info('Migrator', `Database schema is up to date at v${previousVersion}.`);
    return {
      previousVersion,
      currentVersion: previousVersion,
      applied: [],
      preMigrationBackupPath: null,
    };
  }

  let preMigrationBackupPath: string | null = null;
  if (appliedSet.size > 0) {
    fs.mkdirSync(backupsDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `preptrack-pre-migration-v${previousVersion}-${stamp}.db`;
    preMigrationBackupPath = path.join(backupsDir, fileName);
    await db.backup(preMigrationBackupPath);
    logger.info('Migrator', `Created pre-migration backup at ${preMigrationBackupPath}`);
  }

  const recordMigration = db.prepare(
    `INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)`
  );

  const applied: string[] = [];
  for (const migration of pending) {
    const applyOne = db.transaction(() => {
      migration.up(db);
      recordMigration.run(migration.version, migration.name, new Date().toISOString());
    });
    applyOne();
    applied.push(migration.name);
    logger.info('Migrator', `Applied migration ${migration.name} (v${migration.version})`);
  }

  const currentVersion = sortedMigrations[sortedMigrations.length - 1]?.version ?? previousVersion;

  return {
    previousVersion,
    currentVersion,
    applied,
    preMigrationBackupPath,
  };
}
