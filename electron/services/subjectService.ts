import type { CreateSubjectInput, SubjectRecord } from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';

interface SubjectRow {
  id: number;
  name: string;
  category: string;
  description: string;
  confidence_level: number;
  is_test_record: number;
  created_at: string;
  updated_at: string;
}

function mapSubjectRow(row: SubjectRow): SubjectRecord {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    confidenceLevel: row.confidence_level,
    isTestRecord: row.is_test_record === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SubjectService {
  constructor(private readonly manager: DatabaseManager = dbManager) {}

  list(): SubjectRecord[] {
    const db = this.manager.getDb();
    const rows = db
      .prepare(
        `SELECT id, name, category, description, confidence_level, is_test_record, created_at, updated_at
         FROM Subjects
         ORDER BY created_at DESC, id DESC`
      )
      .all() as SubjectRow[];
    return rows.map(mapSubjectRow);
  }

  create(input: CreateSubjectInput): SubjectRecord {
    const db = this.manager.getDb();
    const now = new Date().toISOString();

    const info = db
      .prepare(
        `INSERT INTO Subjects (name, category, description, confidence_level, is_test_record, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.name,
        input.category,
        input.description ?? '',
        input.confidenceLevel ?? 3,
        input.isTestRecord ? 1 : 0,
        now,
        now
      );

    const created = db
      .prepare(
        `SELECT id, name, category, description, confidence_level, is_test_record, created_at, updated_at
         FROM Subjects WHERE id = ?`
      )
      .get(info.lastInsertRowid) as SubjectRow | undefined;

    if (!created) {
      throw new Error('Failed to load newly inserted subject.');
    }

    return mapSubjectRow(created);
  }

  delete(id: number): { deleted: boolean } {
    const db = this.manager.getDb();
    const result = db.prepare(`DELETE FROM Subjects WHERE id = ?`).run(id);
    return { deleted: result.changes > 0 };
  }

  clearTestRecords(): { deletedCount: number } {
    const db = this.manager.getDb();
    const result = db.prepare(`DELETE FROM Subjects WHERE is_test_record = 1`).run();
    return { deletedCount: result.changes };
  }
}

export const subjectService = new SubjectService();
