import type { LoadStarterPlanResult } from '../../src/shared/ipc';
import { STARTER_DSA, STARTER_SUBJECTS } from '../data/starterPlan';
import { dbManager, type DatabaseManager } from '../database/connection';
import { addDays } from './dates';

/**
 * Loads the built-in starter content and schedules one DSA problem plus one concept per day.
 * Idempotent: existing subjects/topics/problems are reused, and items that already have a
 * planned task are skipped, so running it again only extends the plan.
 */
export class PlanService {
  constructor(private readonly manager: DatabaseManager = dbManager) {}

  loadStarter(days: number, startDate: string): LoadStarterPlanResult {
    const db = this.manager.getDb();
    const now = new Date().toISOString();
    const result: LoadStarterPlanResult = { subjectsAdded: 0, topicsAdded: 0, problemsAdded: 0, tasksAdded: 0, lastPlannedDate: startDate };

    const run = db.transaction(() => {
      // Subjects and topics
      const concepts: Array<{ topicId: number; subjectId: number; subject: string; title: string; priority: string }[]> = [];
      for (const subj of STARTER_SUBJECTS) {
        let row = db.prepare(`SELECT id FROM Subjects WHERE name = ?`).get(subj.name) as { id: number } | undefined;
        if (!row) {
          const info = db
            .prepare(`INSERT INTO Subjects (name, category, created_at, updated_at) VALUES (?, ?, ?, ?)`)
            .run(subj.name, subj.category, now, now);
          row = { id: Number(info.lastInsertRowid) };
          result.subjectsAdded++;
        }
        const list: (typeof concepts)[number] = [];
        for (const [title, priority] of subj.topics) {
          let t = db.prepare(`SELECT id FROM Topics WHERE subject_id = ? AND title = ?`).get(row.id, title) as { id: number } | undefined;
          if (!t) {
            const info = db
              .prepare(`INSERT INTO Topics (subject_id, title, priority, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`)
              .run(row.id, title, priority, now, now);
            t = { id: Number(info.lastInsertRowid) };
            result.topicsAdded++;
          }
          list.push({ topicId: t.id, subjectId: row.id, subject: subj.name, title, priority });
        }
        concepts.push(list);
      }

      // DSA problems
      const problems: Array<{ id: number; title: string; topic: string; difficulty: string }> = [];
      for (const [title, topic, difficulty, pattern] of STARTER_DSA) {
        let p = db.prepare(`SELECT id FROM DSAProblems WHERE title = ?`).get(title) as { id: number } | undefined;
        if (!p) {
          const info = db
            .prepare(
              `INSERT INTO DSAProblems (title, platform, topic, pattern, difficulty, created_at, updated_at)
               VALUES (?, 'LeetCode', ?, ?, ?, ?, ?)`
            )
            .run(title, topic, pattern, difficulty, now, now);
          p = { id: Number(info.lastInsertRowid) };
          result.problemsAdded++;
        }
        problems.push({ id: p.id, title, topic, difficulty });
      }

      // Interleave OOP and DBMS concepts: OOP, DBMS, OOP, DBMS, ...
      const queue: (typeof concepts)[number] = [];
      const max = Math.max(...concepts.map((c) => c.length));
      for (let i = 0; i < max; i++) for (const c of concepts) if (c[i]) queue.push(c[i]);

      const hasTask = (col: 'topic_id' | 'dsa_problem_id', id: number) =>
        Boolean(db.prepare(`SELECT 1 FROM DailyTasks WHERE ${col} = ? LIMIT 1`).get(id));
      const insert = db.prepare(
        `INSERT INTO DailyTasks (task_date, title, module, priority, estimated_minutes, subject_id, topic_id, dsa_problem_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      // Skip anything already done or already planned, so re-running continues where you left off.
      const pendingProblems = problems.filter((p) => {
        const r = db.prepare(`SELECT status FROM DSAProblems WHERE id = ?`).get(p.id) as { status: string };
        return r.status !== 'solved' && !hasTask('dsa_problem_id', p.id);
      });
      const pendingConcepts = queue.filter((c) => {
        const r = db.prepare(`SELECT status FROM Topics WHERE id = ?`).get(c.topicId) as { status: string };
        return r.status !== 'completed' && !hasTask('topic_id', c.topicId);
      });

      for (let d = 0; d < days; d++) {
        const date = addDays(startDate, d);
        const p = pendingProblems[d];
        const c = pendingConcepts[d];
        if (p) {
          insert.run(date, `DSA: ${p.title} (${p.topic}, ${p.difficulty})`, 'dsa',
            p.difficulty === 'Hard' ? 'high' : 'medium', p.difficulty === 'Hard' ? 60 : 40, null, null, p.id, now, now);
          result.tasksAdded++;
        }
        if (c) {
          insert.run(date, `${c.subject}: ${c.title}`, c.subject.toLowerCase(), c.priority, 30, c.subjectId, c.topicId, null, now, now);
          result.tasksAdded++;
        }
        if (p || c) result.lastPlannedDate = date;
      }
    });
    run();
    return result;
  }
}

export const planService = new PlanService();
