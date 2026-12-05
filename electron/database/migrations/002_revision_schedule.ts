import type { Migration } from './001_initial_schema';

/**
 * Spaced-revision schedule: one row per individual revision (Day 2/7/15/30),
 * each with its own independent status. Due dates are computed and stored in SQLite.
 * (The legacy SM-2 style `Revisions` table from v1 is left untouched and unused.)
 */
export const revisionScheduleMigration: Migration = {
  version: 2,
  name: '002_revision_schedule',
  up(db): void {
    db.exec(`
      CREATE TABLE IF NOT EXISTS RevisionItems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source_type TEXT NOT NULL CHECK (source_type IN ('dsa', 'topic', 'custom')),
        topic_id INTEGER REFERENCES Topics(id) ON DELETE SET NULL,
        dsa_problem_id INTEGER REFERENCES DSAProblems(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        subject_name TEXT NOT NULL DEFAULT 'General',
        group_label TEXT NOT NULL DEFAULT '',
        difficulty TEXT NOT NULL DEFAULT '',
        original_date TEXT NOT NULL,
        revision_number INTEGER NOT NULL CHECK (revision_number >= 1),
        interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
        due_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
        completed_date TEXT,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_revitems_due ON RevisionItems (status, due_date);
      CREATE INDEX IF NOT EXISTS idx_revitems_topic ON RevisionItems (topic_id);
      CREATE INDEX IF NOT EXISTS idx_revitems_dsa ON RevisionItems (dsa_problem_id);

      CREATE TABLE IF NOT EXISTS RevisionEvents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        revision_item_id INTEGER NOT NULL REFERENCES RevisionItems(id) ON DELETE CASCADE,
        event TEXT NOT NULL,
        event_date TEXT NOT NULL,
        detail TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_revevents_item ON RevisionEvents (revision_item_id, id DESC);
    `);
  },
};
