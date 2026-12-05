import type { Migration } from './001_initial_schema';

/** College work (assignments, lab records, exams, class study) kept separate from placement prep. */
export const collegeItemsMigration: Migration = {
  version: 4,
  name: '004_college_items',
  up(db): void {
    db.exec(`
      CREATE TABLE IF NOT EXISTS CollegeItems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        course TEXT NOT NULL,
        title TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'assignment'
          CHECK (kind IN ('assignment', 'lab', 'exam', 'class-study', 'project', 'other')),
        due_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done')),
        completed_date TEXT,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_college_due ON CollegeItems (status, due_date);
      CREATE INDEX IF NOT EXISTS idx_college_course ON CollegeItems (course);
    `);
  },
};
