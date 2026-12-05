import type { LoadStarterPlanResult, PlanCoverage } from '../../src/shared/ipc';
import {
  DSA_BASICS_TITLES,
  LEGACY_DSA_TITLES,
  MOCK_ROTATION,
  STARTER_CONTENT_VERSION,
  STARTER_DSA,
  STARTER_SUBJECTS,
  WEEKLY_HABITS,
  type PlanQueue,
} from '../data/starterPlan';
import { dbManager, type DatabaseManager } from '../database/connection';
import { addDays, parseDate } from './dates';
import { SettingsService } from './settingsService';

/** Weekly mock tests start once this many DSA problems are done or planned. */
const MOCK_AFTER_PROBLEMS = 25;
/** Fundamentals and Easy problems are quick, so the plan gives two of them per day; Medium/Hard get a day each. */
const isQuick = (p: { title: string; difficulty: string }) => DSA_BASICS_TITLES.has(p.title) || p.difficulty === 'Easy';
const dsaMinutes = (p: { title: string; difficulty: string }) => (isQuick(p) ? 25 : p.difficulty === 'Hard' ? 60 : 40);

/** Core concepts per day: 1 on weekdays, 2 on Saturday so a 90-day plan has room for every important topic. */
const coreSlotsFor = (weekday: number) => (weekday === 6 ? 2 : 1);

interface QueueItem {
  queue: PlanQueue;
  topicId: number;
  subjectId: number;
  subject: string;
  title: string;
  priority: string;
}

interface DsaItem {
  id: number;
  title: string;
  topic: string;
  difficulty: string;
}

const TIERS = ['high', 'medium', 'low'] as const;

/** Takes items from each group in turn (1st of every group, then 2nd, ...) until `n` are picked. */
function roundRobin<T>(groups: T[][], n: number): T[] {
  const out: T[] = [];
  for (let i = 0; out.length < n; i++) {
    let any = false;
    for (const g of groups) {
      if (i < g.length) {
        any = true;
        out.push(g[i]);
        if (out.length === n) break;
      }
    }
    if (!any) break;
  }
  return out;
}

/** Merges lists as A1, B1, C1, A2, B2, ... keeping each list's own order. */
function interleave<T>(lists: T[][]): T[] {
  const out: T[] = [];
  const max = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

/**
 * Chooses up to `slots` topics from several subjects: high priority first, then medium, then low,
 * sharing any partial tier evenly between subjects. Returns them interleaved in each subject's learning order.
 */
export function selectTopics<T extends { priority: string }>(lists: T[][], slots: number): T[] {
  const chosen = new Set<T>();
  let left = Math.max(0, slots);
  for (const tier of TIERS) {
    if (left === 0) break;
    const groups = lists.map((l) => l.filter((x) => x.priority === tier));
    const count = groups.reduce((n, g) => n + g.length, 0);
    const picked = count <= left ? groups.flat() : roundRobin(groups, left);
    picked.forEach((x) => chosen.add(x));
    left -= picked.length;
  }
  return interleave(lists.map((l) => l.filter((x) => chosen.has(x))));
}

/**
 * Chooses up to `slots` DSA problems: fundamentals, then Easy, then Medium, then Hard. When a band does not fit,
 * it is shared evenly across topics so every topic (graphs, DP, ...) still gets problems. Keeps the planned order.
 */
export function selectDsa<T extends DsaItem>(queue: T[], slots: number): T[] {
  const band = (p: T) => (DSA_BASICS_TITLES.has(p.title) ? 0 : p.difficulty === 'Easy' ? 1 : p.difficulty === 'Medium' ? 2 : 3);
  const chosen = new Set<T>();
  let left = Math.max(0, slots);
  for (let b = 0; b <= 3 && left > 0; b++) {
    const candidates = queue.filter((p) => band(p) === b);
    if (candidates.length <= left) {
      candidates.forEach((p) => chosen.add(p));
      left -= candidates.length;
    } else {
      const topics = [...new Set(candidates.map((p) => p.topic))];
      roundRobin(topics.map((t) => candidates.filter((p) => p.topic === t)), left).forEach((p) => chosen.add(p));
      left = 0;
    }
  }
  return queue.filter((p) => chosen.has(p));
}

/** Days needed to work through `list` when quick problems are done two a day. */
function daysNeeded(list: Array<{ title: string; difficulty: string }>): number {
  let days = 0;
  for (let i = 0; i < list.length; days++) i += isQuick(list[i]) && list[i + 1] && isQuick(list[i + 1]) ? 2 : 1;
  return days;
}

/** Like selectDsa, but sized so the picks fill `days` days with quick problems paired up. */
export function selectDsaForDays<T extends DsaItem>(queue: T[], days: number): T[] {
  let slots = days;
  let picked = selectDsa(queue, slots);
  for (let i = 0; i < 10; i++) {
    const spare = days - daysNeeded(picked);
    if (spare <= 0 || picked.length >= queue.length) break;
    slots += spare;
    picked = selectDsa(queue, slots);
  }
  // Fill any half-empty last day, one problem at a time while it still fits.
  while (picked.length < queue.length) {
    const next = selectDsa(queue, picked.length + 1);
    if (daysNeeded(next) > days) break;
    picked = next;
  }
  // Never overshoot: trim from the end if an adjustment added too much.
  while (picked.length && daysNeeded(picked) > days) picked = picked.slice(0, -1);
  return picked;
}

const COVERAGE_KEYS = ['dsa', 'core', 'language', 'systemDesign', 'sql', 'tools', 'aptitude', 'projects', 'hr'] as const;
const emptyCoverage = (): PlanCoverage =>
  Object.fromEntries(COVERAGE_KEYS.map((k) => [k, { planned: 0, done: 0, total: 0 }])) as PlanCoverage;

/**
 * The weekday "extra" slot (Mon-Fri) rotates through these subjects. Each entry gives the task prefix,
 * the module name stored on the task, and the minutes planned.
 */
const EXTRA_SLOT: Partial<Record<PlanQueue, { module: string; minutes: number }>> = {
  language: { module: 'language', minutes: 20 },
  sql: { module: 'sql', minutes: 20 },
  systemDesign: { module: 'system-design', minutes: 30 },
  tools: { module: 'tools', minutes: 20 },
};
const EXTRA_QUEUES: PlanQueue[] = ['language', 'sql', 'systemDesign', 'tools'];
const EXTRA_MODULES = new Set(Object.values(EXTRA_SLOT).map((x) => x!.module));

/**
 * Loads the built-in starter content and (re)builds the daily plan from `startDate`.
 *
 * Every day:  DSA (2 quick fundamentals/Easy problems, or 1 Medium/Hard), 1 core concept (OOP/DBMS/OS/CN rotating; 2 on Saturday), 1 aptitude topic,
 *             30 min revision.
 * Mon-Fri:    one extra slot: interview language, SQL, system design or tools (most important first).
 * Saturday:   catch-up for the first ~25 problems, then a timed mock (contest / company-pattern rotation).
 * Sunday:     project/resume work, HR/communication, weekly review.
 *
 * Shorter plans cannot hold everything, so they take the most important items first and spread them across
 * topics (see selectDsa / selectTopics). The result reports exactly what the plan covers.
 *
 * Each slot is fed from a subject's topic list, so ticking a task completes that topic and schedules its
 * Day 2/7/15/30 revisions. Re-running is safe: content is reused, only *pending* auto-generated tasks from
 * `startDate` onward are replaced, and anything already completed is not re-planned.
 */
export class PlanService {
  constructor(private readonly manager: DatabaseManager = dbManager) {}

  /** Inserts the built-in subjects, topics and DSA problems if missing. Call inside a transaction. */
  private ensureContent(result: LoadStarterPlanResult) {
    const db = this.manager.getDb();
    const now = new Date().toISOString();
    const language = new SettingsService(this.manager).getAll().interviewLanguage;

    // Subjects and topics, grouped by the slot they feed. Only unfinished topics go into the lists.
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
      // Both language subjects exist to browse, but only the chosen one is planned and counted.
      const planned = subj.queue !== 'language' || subj.language === language;
      const cov = planned ? result.coverage[subj.queue] : { planned: 0, done: 0, total: 0 };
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
        cov.total++;
        if (t.status === 'completed') cov.done++;
        else list.push({ queue: subj.queue, topicId: t.id, subjectId: row.id, subject: subj.name, title, priority });
      }
      if (planned) byQueue.set(subj.queue, [...(byQueue.get(subj.queue) ?? []), list]);
    }

    // Problems renamed to their exact LeetCode titles: migrate older databases instead of duplicating.
    for (const [oldTitle, newTitle] of Object.entries(LEGACY_DSA_TITLES)) {
      const exists = db.prepare(`SELECT 1 FROM DSAProblems WHERE title = ?`).get(newTitle);
      if (!exists) {
        db.prepare(`UPDATE DSAProblems SET title = ?, updated_at = ? WHERE title = ?`).run(newTitle, now, oldTitle);
        db.prepare(`UPDATE RevisionItems SET title = ? WHERE source_type = 'dsa' AND title = ?`).run(newTitle, oldTitle);
      }
    }

    const dsaQueue: DsaItem[] = [];
    for (const [title, topic, difficulty, pattern] of STARTER_DSA) {
      let p = db.prepare(`SELECT id, status FROM DSAProblems WHERE title = ?`).get(title) as { id: number; status: string } | undefined;
      if (!p) {
        const info = db
          .prepare(`INSERT INTO DSAProblems (title, platform, topic, pattern, difficulty, created_at, updated_at) VALUES (?, 'LeetCode', ?, ?, ?, ?, ?)`)
          .run(title, topic, pattern, difficulty, now, now);
        p = { id: Number(info.lastInsertRowid), status: 'todo' };
        result.problemsAdded++;
      }
      result.coverage.dsa.total++;
      if (p.status === 'solved') result.coverage.dsa.done++;
      else dsaQueue.push({ id: p.id, title, topic, difficulty });
    }
    return { byQueue, dsaQueue };
  }

  private newResult(days: number, startDate: string): LoadStarterPlanResult {
    return {
      planDays: days, coverage: emptyCoverage(), subjectsAdded: 0, topicsAdded: 0, problemsAdded: 0, tasksAdded: 0,
      lastPlannedDate: startDate,
    };
  }

  /** Loads only the built-in content (no dated tasks). Used for first-run setup in the browser build. */
  loadContent(): LoadStarterPlanResult {
    const result = this.newResult(0, '');
    this.manager.getDb().transaction(() => {
      this.ensureContent(result);
    })();
    return result;
  }

  /**
   * Adds built-in content that is newer than what this database has seen (new subjects, problems).
   * Runs at startup; does nothing once the stored content version is current, so deleted items stay deleted.
   */
  syncContent(): boolean {
    const settings = new SettingsService(this.manager);
    if (settings.getAll().contentVersion >= STARTER_CONTENT_VERSION) return false;
    this.loadContent();
    settings.update({ contentVersion: STARTER_CONTENT_VERSION });
    return true;
  }

  loadStarter(days: number, startDate: string): LoadStarterPlanResult {
    const db = this.manager.getDb();
    const now = new Date().toISOString();
    const result = this.newResult(days, startDate);

    db.transaction(() => {
      const { byQueue, dsaQueue } = this.ensureContent(result);
      const solvedBefore = result.coverage.dsa.done;

      // Replace the unfinished part of any earlier generated plan.
      db.prepare(
        `DELETE FROM DailyTasks WHERE status = 'pending' AND task_date >= ?
           AND (topic_id IS NOT NULL OR dsa_problem_id IS NOT NULL OR module IN ('habit','project','interview','review','sql','language','system-design','tools','aptitude','mock')
                OR title LIKE 'Weekly timed mock%' OR title LIKE 'Weekly catch-up%')`
      ).run(startDate);

      // What is already completed on each day (so a rebuild never adds a second task to a finished slot).
      const coreModules = new Set(
        STARTER_SUBJECTS.filter((x) => x.queue === 'core').map((x) => x.name.toLowerCase().replace(/\s+/g, '-'))
      );
      const doneStmt = db.prepare(`SELECT module, dsa_problem_id FROM DailyTasks WHERE task_date = ? AND status = 'completed'`);
      const daysInfo = Array.from({ length: days }, (_, d) => {
        const date = addDays(startDate, d);
        const weekday = parseDate(date).getDay();
        const done = doneStmt.all(date) as Array<{ module: string; dsa_problem_id: number | null }>;
        return {
          date,
          weekday,
          dsaSlots: done.some((r) => r.dsa_problem_id !== null) ? 0 : 1,
          coreSlots: Math.max(0, coreSlotsFor(weekday) - done.filter((r) => coreModules.has(r.module)).length),
          doneApt: done.some((r) => r.module === 'aptitude'),
          extraSlots: weekday >= 1 && weekday <= 5 && !done.some((r) => EXTRA_MODULES.has(r.module)) ? 1 : 0,
          doneHabit: done.some((r) => r.module === 'habit'),
        };
      });

      // Choose what fits: most important first, spread across topics.
      const dsa = selectDsaForDays(dsaQueue, daysInfo.reduce((n, x) => n + x.dsaSlots, 0));
      const core = selectTopics(byQueue.get('core') ?? [], daysInfo.reduce((n, x) => n + x.coreSlots, 0));
      const queue = (q: PlanQueue) => interleave(byQueue.get(q) ?? []);
      const apt = queue('aptitude');
      const extra = selectTopics(EXTRA_QUEUES.map((q) => interleave(byQueue.get(q) ?? [])), daysInfo.reduce((n, x) => n + x.extraSlots, 0));
      const projects = queue('projects');
      const hr = queue('hr');

      const insert = db.prepare(
        `INSERT INTO DailyTasks (task_date, title, module, priority, estimated_minutes, subject_id, topic_id, dsa_problem_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const add = (date: string, title: string, module: string, priority: string, minutes: number, item?: QueueItem, dsaId?: number) => {
        insert.run(date, title, module, priority, minutes, item?.subjectId ?? null, item?.topicId ?? null, dsaId ?? null, now, now);
        result.tasksAdded++;
      };

      const used = { dsa: 0, core: 0, extra: 0, apt: 0, projects: 0, hr: 0, mock: 0 };
      for (const day of daysInfo) {
        const { date, weekday } = day;

        if (day.dsaSlots > 0 && dsa[used.dsa]) {
          // Two quick (fundamental/Easy) problems in a day, otherwise one.
          const first = dsa[used.dsa];
          const second = dsa[used.dsa + 1];
          const today = isQuick(first) && second && isQuick(second) ? [first, second] : [first];
          for (const p of today) {
            used.dsa++;
            add(date, `DSA: ${p.title} (${p.topic}, ${p.difficulty})`, 'dsa', p.difficulty === 'Hard' ? 'high' : 'medium', dsaMinutes(p), undefined, p.id);
          }
        }

        for (let i = 0; i < day.coreSlots; i++) {
          const c = core[used.core];
          if (!c) break;
          used.core++;
          add(date, `${c.subject}: ${c.title}`, c.subject.toLowerCase().replace(/\s+/g, '-'), c.priority, 30, c);
        }

        if (!day.doneApt) {
          const a = apt[used.apt];
          if (a) {
            used.apt++;
            add(date, `Aptitude - ${a.title} (30 min)`, 'aptitude', 'medium', 30, a);
          } else {
            add(date, 'Aptitude: timed mixed practice set (30 min)', 'aptitude', 'medium', 30);
          }
        }

        if (!day.doneHabit) add(date, 'Clear due revisions in Revision Tracker', 'habit', 'high', 30);

        if (day.extraSlots > 0) {
          // Weekday extra slot: interview language, SQL, system design or tools, most important first.
          const q = extra[used.extra];
          if (q) {
            used.extra++;
            const slot = EXTRA_SLOT[q.queue]!;
            const prefix = q.queue === 'sql' ? 'SQL' : q.queue === 'language' ? q.subject.replace(' Fundamentals', '') : q.subject;
            add(date, `${prefix}: ${q.title} (${slot.minutes} min)`, slot.module, q.priority, slot.minutes, q);
            result.coverage[q.queue].planned++;
          } else {
            add(date, 'SQL: write 3 practice queries (20 min)', 'sql', 'medium', 20);
          }
        }

        for (const hb of WEEKLY_HABITS[weekday] ?? []) {
          // Mocks only help once there is a base: until ~25 problems are done, Saturday is catch-up.
          if (hb.module === 'mock') {
            if (solvedBefore + used.dsa < MOCK_AFTER_PROBLEMS) {
              add(date, "Weekly catch-up: finish pending tasks, re-solve 2 of this week's problems without help", 'mock', 'medium', 60);
            } else {
              // Rotate a contest-style set with the two common online-test patterns.
              const mock = MOCK_ROTATION[used.mock++ % MOCK_ROTATION.length];
              add(date, mock.title, 'mock', 'high', mock.minutes);
            }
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

      result.coverage.dsa.planned = used.dsa;
      result.coverage.core.planned = used.core;
      result.coverage.aptitude.planned = used.apt;
      result.coverage.projects.planned = used.projects;
      result.coverage.hr.planned = used.hr;
    })();

    // Remember the plan window so the Daily Tracker can show "Day N of M".
    new SettingsService(this.manager).update({ planStartDate: startDate, planDays: days });
    return result;
  }
}

export const planService = new PlanService();
