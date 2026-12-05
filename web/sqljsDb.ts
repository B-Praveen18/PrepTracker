import type { Database as SqlJsDatabase, SqlValue } from 'sql.js';

/**
 * Minimal better-sqlite3-compatible wrapper over sql.js (SQLite compiled to WebAssembly).
 * It implements only what PrepTrack's services use: prepare().run/get/all, exec, transaction, close.
 */

type Param = string | number | bigint | boolean | null | undefined | Uint8Array;

function toSqlValue(p: Param): SqlValue {
  if (p === undefined || p === null) return null;
  if (typeof p === 'boolean') return p ? 1 : 0;
  if (typeof p === 'bigint') return Number(p);
  return p as SqlValue;
}

export class SqlJsConnection {
  private txDepth = 0;
  open = true;

  constructor(private readonly db: SqlJsDatabase) {}

  /** Exposes the raw sql.js database (for export). */
  get raw(): SqlJsDatabase {
    return this.db;
  }

  exec(sql: string): this {
    this.db.exec(sql);
    return this;
  }

  pragma(source: string): unknown {
    const rows = this.db.exec(`PRAGMA ${source}`);
    return rows[0]?.values[0]?.[0];
  }

  prepare(sql: string) {
    const db = this.db;
    return {
      run(...params: Param[]) {
        const stmt = db.prepare(sql);
        try {
          stmt.bind(params.map(toSqlValue));
          stmt.step();
        } finally {
          stmt.free();
        }
        const changes = db.getRowsModified();
        const idRow = db.exec('SELECT last_insert_rowid()');
        const lastInsertRowid = Number(idRow[0]?.values[0]?.[0] ?? 0);
        return { changes, lastInsertRowid };
      },
      get(...params: Param[]) {
        const stmt = db.prepare(sql);
        try {
          if (params.length) stmt.bind(params.map(toSqlValue));
          return stmt.step() ? stmt.getAsObject() : undefined;
        } finally {
          stmt.free();
        }
      },
      all(...params: Param[]) {
        const stmt = db.prepare(sql);
        try {
          if (params.length) stmt.bind(params.map(toSqlValue));
          const rows: Array<Record<string, SqlValue>> = [];
          while (stmt.step()) rows.push(stmt.getAsObject());
          return rows;
        } finally {
          stmt.free();
        }
      },
    };
  }

  /** Returns a function that runs `fn` atomically; nested calls use savepoints. */
  transaction<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
    return (...args: A): R => {
      const nested = this.txDepth > 0;
      const name = `sp_${this.txDepth}`;
      this.db.run(nested ? `SAVEPOINT ${name}` : 'BEGIN');
      this.txDepth++;
      try {
        const result = fn(...args);
        this.txDepth--;
        this.db.run(nested ? `RELEASE ${name}` : 'COMMIT');
        return result;
      } catch (error) {
        this.txDepth--;
        this.db.run(nested ? `ROLLBACK TO ${name}` : 'ROLLBACK');
        throw error;
      }
    };
  }

  /** Serialises the database. sql.js resets pragmas on export, so foreign keys are re-enabled. */
  export(): Uint8Array {
    const data = this.db.export();
    this.db.run('PRAGMA foreign_keys = ON');
    return data;
  }

  close(): void {
    this.open = false;
    this.db.close();
  }
}
