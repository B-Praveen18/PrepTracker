import type { DatabaseManager } from '../database/connection';

/**
 * Marks unfinished Daily Tracker tasks that point at a topic or DSA problem as completed.
 * Called when the item itself is completed from its own page (Subject Tracker / DSA Practice).
 */
export function completeLinkedTasks(
  manager: DatabaseManager,
  column: 'topic_id' | 'dsa_problem_id',
  id: number
): number {
  const now = new Date().toISOString();
  return manager
    .getDb()
    .prepare(
      `UPDATE DailyTasks SET status = 'completed', completed_at = ?, updated_at = ?
       WHERE ${column} = ? AND status IN ('pending', 'in_progress')`
    )
    .run(now, now, id).changes;
}
