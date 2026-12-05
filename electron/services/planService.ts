import type { LoadStarterPlanResult } from '../../src/shared/ipc';
import { STARTER_DSA, STARTER_SUBJECTS, WEEKLY_HABITS, type PlanQueue } from '../data/starterPlan';
import { dbManager, type DatabaseManager } from '../database/connection';
import { addDays, parseDate } from './dates';

/** Weekly mock tests start once this many DSA problems are done or planned. */
const MOCK_AFTER_PROBLEMS = 25;

interface QueueItem {
  topicId: number;
  subjectId: number;
  subject: string;
  title: string;
  priority: string;
}

/**
 * Loads the built-in starter content and (re)builds the daily plan from `startDate`.
 *
 * Every day:  1 DSA problem (basics -> easy -> medium -> hard), 1 core concept (OOP/DBMS/OS/CN rotating),
 *             1 aptitude topic, 30 min revision.
 * Tue/Thu:    SQL practice.   Saturday: catch-up for the first ~25 problems, then a timed mock.   Sunday: project/resume work, HR/communication, review.
 *
 * Each slot is fed from a subject's topic list, so ticking a task completes that topic and schedules its
 * Day 2/7/15/30 revisions. Re-running is safe: content is reused, only *pending* auto-generated tasks from
 * `startDate` onward are replaced, and anything already completed is not re-planned.
 */
export class PlanService {
  constructor(private readonly manager: DatabaseManager = dbManager) {}

  loadStarter(days: number, startDate: string): LoadStarterPlanResult {
    const db = this.manager.getDb();
    const now = new Date().toISOString();
    const result: LoadStarterPlanResult = { subjectsAdded: 0, topicsAdded: 0, problemsAdded: 0, tasksAdded: 0, lastPlannedDate: startDate };

    db.transaction(() => {
      // Subjects and topics, grouped by the slot they feed.
      const byQueue = new Map<PlanQueue, QueueItem[][]>();
      for (const subj of STARTER_SUBJECTS) {
        let row = db.prepare(`SELECT id FROM Subjects WHERE name = ?`).get(subj.name) as { id: number } | undefined;
        if (!row) {
          const info = db
            .prepare(`INSERT INTO Subjects (name, category, created_at, updated_at) VALUES (?, ?, ?, ?)`)
            .run(subj.name, subj.category, now, now);
          row = { id: Number(info.lastInsertRowid) };
          result.subjectsAdded++;
        }
        const list: QueueItem[] = [];
        for (const [title, priority] of subj.topics) {
          let t = db.prepare(`SELECT id, status FROM Topics WHERE subject_id = ? AND title = ?`).get(row.id, title) as
            | { id: number; status: string }
            | undefined;
          if (!t) {
            const info = db
              .prepare(`INSERT INTO Topics (subject_id, title, priority, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`)
              .run(row.id, title, priority, now, now);
            t = { id: Number(info.lastInsertRowid), status: 'pending' };
            result.topicsAdded++;
          }
          if (t.status !== 'completed') list.push({ topicId: t.id, subjectId: row.id, subject: subj.name, title, priority });
        }
        byQueue.set(subj.queue, [...(byQueue.get(subj.queue) ?? []), list]);
      }

      // Interleave subjects inside a queue (e.g. OOP, DBMS, OS, CN, OOP, ...).
      const queue = (q: PlanQueue): QueueItem[] => {
        const lists = byQueue.get(q) ?? [];
        const out: QueueItem[] = [];
        const max = Math.max(0, ...lists.map((l) => l.length));
        for (let i = 0; i < max; i++) for (const l of lists) if (l[i]) out.push(l[i]);
        return out;
      };
      const core = queue('core');
      const sql = queue('sql');
      const apt = queue('aptitude');
      const projects = queue('projects');
      const hr = queue('hr');

      // DSA problems
      const problems: Array<{ id: number; title: string; topic: string; difficulty: string; solved: boolean }> = [];
      for (const [title, topic, difficulty, pattern] of STARTER_DSA) {
        let p = db.prepare(`SELECT id, status FROM DSAProblems WHERE title = ?`).get(title) as { id: number; status: string } | undefined;
        if (!p) {
          const info = db
            .prepare(`INSERT INTO DSAProblems (title, platform, topic, pattern, difficulty, created_at, updated_at) VALUES (?, 'LeetCode', ?, ?, ?, ?, ?)`)
            .run(title, topic, pattern, difficulty, now, now);
          p = { id: Number(info.lastInsertRowid), status: 'todo' };
          result.problemsAdded++;
        }
        problems.push({ id: p.id, title, topic, difficulty, solved: p.status === 'solved' });
      }
      const dsaQueue = problems.filter((p) => !p.solved);
      const solvedBefore = problems.length - dsaQueue.length;

      // Replace the unfinished part of any earlier generated plan.
      db.prepare(
        `DELETE FROM DailyTasks WHERE status = 'pending' AND task_date >= ?
           AND (topic_id IS NOT NULL OR dsa_problem_id IS NOT NULL OR module IN ('habit','project','interview','review','sql','aptitude','mock')
                OR title LIKE 'Weekly timed mock%' OR title LIKE 'Weekly catch-up%')`
      ).run(startDate);

      const insert = db.prepare(
        `INSERT INTO DailyTasks (task_date, title, module, priority, estimated_minutes, subject_id, topic_id, dsa_problem_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const add = (date: string, title: string, module: string, priority: string, minutes: number, item?: QueueItem, dsaId?: number) => {
        insert.run(date, title, module, priority, minutes, item?.subjectId ?? null, item?.topicId ?? null, dsaId ?? null, now, now);
        result.tasksAdded++;
      };

      const used = { dsa: 0, core: 0, sql: 0, apt: 0, projects: 0, hr: 0 };
      for (let d = 0; d < days; d++) {
        const date = addDays(startDate, d);
        const weekday = parseDate(date).getDay();

        const p = dsaQueue[used.dsa++];
        if (p) add(date, `DSA: ${p.title} (${p.topic}, ${p.difficulty})`, 'dsa', p.difficulty === 'Hard' ? 'high' : 'medium', p.difficulty === 'Hard' ? 60 : 40, undefined, p.id);

        const c = core[used.core++];
        if (c) add(date, `${c.subject}: ${c.title}`, c.subject.toLowerCase().replace(/\s+/g, '-'), c.priority, 30, c);

        const a = apt[used.apt++];
        if (a) add(date, `Aptitude - ${a.title} (30 min)`, 'aptitude', 'medium', 30, a);
        else add(date, 'Aptitude: timed mixed practice set (30 min)', 'aptitude', 'medium', 30);

        add(date, 'Clear due revisions in Revision Tracker', 'habit', 'high', 30);

        if (weekday === 2 || weekday === 4) {
          const q = sql[used.sql++];
          if (q) add(date, `SQL: ${q.title} (20 min)`, 'sql', 'medium', 20, q);
          else add(date, 'SQL: write 3 practice queries (20 min)', 'sql', 'medium', 20);
        }

        for (const hb of WEEKLY_HABITS[weekday] ?? []) {
          // Mocks only help once there is a base: until ~25 problems are done, Saturday is catch-up.
          if (hb.module === 'mock' && solvedBefore + used.dsa < MOCK_AFTER_PROBLEMS) {
            add(date, 'Weekly catch-up: finish pending tasks, re-solve 2 of this week\'s problems without help', 'mock', 'medium', 60);
            continue;
          }
          if (hb.module === 'project' && projects[used.projects]) {
            const it = projects[used.projects++];
            add(date, `Project/resume: ${it.title}`, 'project', 'medium', hb.minutes, it);
          } else if (hb.module === 'interview' && hr[used.hr]) {
            const it = hr[used.hr++];
            add(date, `Communication: ${it.title}`, 'interview', 'medium', hb.minutes, it);
          } else {
            add(date, hb.title, hb.module, 'medium', hb.minutes);
          }
        }
        result.lastPlannedDate = date;
      }
    })();
    return result;
  }
}

export const planService = new PlanService();
