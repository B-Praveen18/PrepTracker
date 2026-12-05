import { SqlJsConnection } from './sqljsDb';

/**
 * Browser replacement for electron/database/connection.ts. The web build swaps this file in
 * (see vite.web.config.mts) so the shared services run unchanged on top of sql.js.
 */
export class DatabaseManager {
  private conn: SqlJsConnection | null = null;

  attach(conn: SqlJsConnection): void {
    this.conn = conn;
  }

  getDb(): never {
    if (!this.conn) throw new Error('Database connection is not initialized.');
    return this.conn as never;
  }

  getConnection(): SqlJsConnection {
    if (!this.conn) throw new Error('Database connection is not initialized.');
    return this.conn;
  }

  isConnected(): boolean {
    return this.conn !== null && this.conn.open;
  }

  getSchemaVersion(): number {
    if (!this.conn) return 0;
    const row = this.conn.prepare('SELECT MAX(version) AS v FROM schema_migrations').get() as { v: number | null } | undefined;
    return row?.v ?? 0;
  }

  close(): void {
    this.conn?.close();
    this.conn = null;
  }
}

export const dbManager = new DatabaseManager();
