import type Database from 'better-sqlite3';

export interface Migration {
  version: number;
  name: string;
  up: (db: Database.Database) => void;
}

export const initialSchemaMigration: Migration = {
  version: 1,
  name: '001_initial_schema',
  up(db: Database.Database): void {
    db.exec(`
      CREATE TABLE IF NOT EXISTS AppSettings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS Subjects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL DEFAULT 'Core CS',
        description TEXT NOT NULL DEFAULT '',
        confidence_level INTEGER NOT NULL DEFAULT 3 CHECK (confidence_level BETWEEN 1 AND 5),
        is_test_record INTEGER NOT NULL DEFAULT 0 CHECK (is_test_record IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_subjects_category ON Subjects (category);

      CREATE TABLE IF NOT EXISTS Topics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject_id INTEGER NOT NULL REFERENCES Subjects(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
        notes TEXT NOT NULL DEFAULT '',
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_topics_subject_status ON Topics (subject_id, status);

      CREATE TABLE IF NOT EXISTS DailyTasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_date TEXT NOT NULL,
        title TEXT NOT NULL,
        module TEXT NOT NULL DEFAULT 'general',
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
        estimated_minutes INTEGER NOT NULL DEFAULT 30 CHECK (estimated_minutes >= 0),
        subject_id INTEGER REFERENCES Subjects(id) ON DELETE SET NULL,
        topic_id INTEGER REFERENCES Topics(id) ON DELETE SET NULL,
        notes TEXT NOT NULL DEFAULT '',
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_daily_tasks_date_status ON DailyTasks (task_date, status);
      CREATE INDEX IF NOT EXISTS idx_daily_tasks_subject ON DailyTasks (subject_id);

      CREATE TABLE IF NOT EXISTS StudySessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_date TEXT NOT NULL,
        module TEXT NOT NULL,
        title TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
        subject_id INTEGER REFERENCES Subjects(id) ON DELETE SET NULL,
        topic_id INTEGER REFERENCES Topics(id) ON DELETE SET NULL,
        focus_score INTEGER NOT NULL DEFAULT 3 CHECK (focus_score BETWEEN 1 AND 5),
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_study_sessions_date ON StudySessions (session_date DESC);
      CREATE INDEX IF NOT EXISTS idx_study_sessions_subject ON StudySessions (subject_id);

      CREATE TABLE IF NOT EXISTS DSAProblems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        platform TEXT NOT NULL DEFAULT 'Local',
        topic TEXT NOT NULL,
        pattern TEXT NOT NULL DEFAULT '',
        difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
        status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'attempted', 'solved', 'revisit')),
        reference_link TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        solved_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_dsa_problems_status_topic ON DSAProblems (status, topic);
      CREATE INDEX IF NOT EXISTS idx_dsa_problems_difficulty ON DSAProblems (difficulty);

      CREATE TABLE IF NOT EXISTS Revisions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source_type TEXT NOT NULL CHECK (source_type IN ('dsa', 'topic', 'subject', 'custom')),
        subject_id INTEGER REFERENCES Subjects(id) ON DELETE SET NULL,
        topic_id INTEGER REFERENCES Topics(id) ON DELETE SET NULL,
        dsa_problem_id INTEGER REFERENCES DSAProblems(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        interval_days INTEGER NOT NULL DEFAULT 1 CHECK (interval_days >= 1),
        ease_factor REAL NOT NULL DEFAULT 2.5,
        repetitions INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
        next_review_date TEXT NOT NULL,
        last_reviewed_at TEXT,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'mastered')),
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_revisions_due ON Revisions (status, next_review_date);

      CREATE TABLE IF NOT EXISTS RevisionHistory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        revision_id INTEGER NOT NULL REFERENCES Revisions(id) ON DELETE CASCADE,
        reviewed_at TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        previous_interval_days INTEGER NOT NULL CHECK (previous_interval_days >= 0),
        new_interval_days INTEGER NOT NULL CHECK (new_interval_days >= 1),
        duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK (duration_minutes >= 0),
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_revision_history_revision_date
        ON RevisionHistory (revision_id, reviewed_at DESC);

      CREATE TABLE IF NOT EXISTS daily_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        log_date TEXT NOT NULL UNIQUE,
        study_minutes INTEGER NOT NULL DEFAULT 0 CHECK (study_minutes >= 0),
        dsa_solved_count INTEGER NOT NULL DEFAULT 0 CHECK (dsa_solved_count >= 0),
        focus_score INTEGER NOT NULL DEFAULT 3 CHECK (focus_score BETWEEN 1 AND 5),
        mood TEXT NOT NULL DEFAULT 'steady' CHECK (mood IN ('focused', 'steady', 'tired', 'energized')),
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_daily_logs_date ON daily_logs (log_date DESC);

      CREATE TABLE IF NOT EXISTS backup_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_name TEXT NOT NULL UNIQUE,
        file_path TEXT NOT NULL,
        backup_type TEXT NOT NULL CHECK (backup_type IN ('auto-daily', 'manual', 'pre-migration', 'pre-restore', 'imported')),
        size_bytes INTEGER NOT NULL DEFAULT 0,
        schema_version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'completed'
      );
    `);

    const now = new Date().toISOString();
    const defaultSettings: Record<string, unknown> = {
      profileName: 'Candidate',
      targetRole: 'Software Engineer',
      targetDate: '',
      dailyStudyGoalMinutes: 180,
      dailyDsaGoal: 3,
      autoBackupEnabled: true,
      autoBackupRetention: 10,
    };

    const insertSetting = db.prepare(
      `INSERT OR IGNORE INTO AppSettings (key, value_json, created_at, updated_at) VALUES (?, ?, ?, ?)`
    );

    for (const [key, value] of Object.entries(defaultSettings)) {
      insertSetting.run(key, JSON.stringify(value), now, now);
    }
  },
};
