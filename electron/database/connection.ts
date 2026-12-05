import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { logger } from '../logger';

export class DatabaseManager {
  private db: Database.Database | null = null;
  private databasePath = '';
  private backupsDir = '';

  init(databasePath: string, backupsDir: string): Database.Database {
    this.databasePath = databasePath;
    this.backupsDir = backupsDir;

    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    fs.mkdirSync(backupsDir, { recursive: true });

    return this.openConnection();
  }

  private openConnection(): Database.Database {
    if (this.db) {
      return this.db;
    }

    const db = new Database(this.databasePath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.pragma('busy_timeout = 5000');
    db.pragma('synchronous = NORMAL');

    this.db = db;
    logger.info('Database', `Opened SQLite database at ${this.databasePath}`);
    return db;
  }

  getDb(): Database.Database {
    if (!this.db) {
      throw new Error('Database connection is not initialized.');
    }
    return this.db;
  }

  isConnected(): boolean {
    return this.db !== null && this.db.open;
  }

  getDatabasePath(): string {
    return this.databasePath;
  }

  getBackupsDir(): string {
    return this.backupsDir;
  }

  getFileSizeBytes(): number {
    if (!this.databasePath || !fs.existsSync(this.databasePath)) {
      return 0;
    }
    try {
      return fs.statSync(this.databasePath).size;
    } catch {
      return 0;
    }
  }

  getSchemaVersion(): number {
    const db = this.getDb();
    const hasTable = db
      .prepare(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'schema_migrations'`
      )
      .get();
    if (!hasTable) {
      return 0;
    }
    const row = db
      .prepare(`SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations`)
      .get() as { version: number };
    return row.version;
  }

  close(): void {
    if (!this.db) {
      return;
    }
    try {
      if (this.db.open) {
        this.db.pragma('wal_checkpoint(TRUNCATE)');
        this.db.close();
      }
      logger.info('Database', 'Closed SQLite database connection.');
    } finally {
      this.db = null;
    }
  }

  reopen(): Database.Database {
    this.close();
    return this.openConnection();
  }
}

export const dbManager = new DatabaseManager();
