import type { Migration } from './001_initial_schema';

/** Lets a daily task point at a DSA problem so completing the task can mark the problem solved. */
export const taskLinksMigration: Migration = {
  version: 3,
  name: '003_task_links',
  up(db): void {
    db.exec(`
      ALTER TABLE DailyTasks ADD COLUMN dsa_problem_id INTEGER REFERENCES DSAProblems(id) ON DELETE SET NULL;
      CREATE INDEX IF NOT EXISTS idx_daily_tasks_dsa ON DailyTasks (dsa_problem_id);
      CREATE INDEX IF NOT EXISTS idx_daily_tasks_topic ON DailyTasks (topic_id);
    `);
  },
};
