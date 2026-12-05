import type { Migration } from './001_initial_schema';

/** Placement drives: companies applied to, their rounds, and a bank of interview questions per company. */
export const companiesMigration: Migration = {
  version: 5,
  name: '005_companies',
  up(db): void {
    db.exec(`
      CREATE TABLE IF NOT EXISTS Companies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT '',
        company_type TEXT NOT NULL DEFAULT 'other' CHECK (company_type IN ('product', 'service', 'startup', 'other')),
        package_lpa REAL CHECK (package_lpa IS NULL OR package_lpa >= 0),
        location TEXT NOT NULL DEFAULT '',
        apply_link TEXT NOT NULL DEFAULT '',
        deadline TEXT,
        next_round_date TEXT,
        status TEXT NOT NULL DEFAULT 'interested'
          CHECK (status IN ('interested', 'applied', 'online-test', 'interview', 'hr', 'offer', 'rejected', 'withdrawn')),
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_companies_status ON Companies (status);
      CREATE INDEX IF NOT EXISTS idx_companies_deadline ON Companies (deadline);

      CREATE TABLE IF NOT EXISTS CompanyQuestions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_id INTEGER NOT NULL REFERENCES Companies(id) ON DELETE CASCADE,
        round TEXT NOT NULL DEFAULT 'Technical',
        question TEXT NOT NULL,
        answer_notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_company_questions_company ON CompanyQuestions (company_id);
    `);
  },
};
