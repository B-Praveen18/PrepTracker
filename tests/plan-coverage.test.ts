import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DSA_BASICS_TITLES, STARTER_DSA, STARTER_SUBJECTS } from '../electron/data/starterPlan';
import { DatabaseManager } from '../electron/database/connection';
import { runMigrations } from '../electron/database/migrator';
import { DailyService } from '../electron/services/dailyService';
import { addDays, todayStr } from '../electron/services/dates';
import { DsaService } from '../electron/services/dsaService';
import { PlanService, selectDsa, selectDsaForDays, selectTopics } from '../electron/services/planService';
import { MOCK_ROTATION, STARTER_CONTENT_VERSION } from '../electron/data/starterPlan';
import { CompanyService } from '../electron/services/companyService';
import { SettingsService } from '../electron/services/settingsService';
import { StatsService } from '../electron/services/statsService';
import { RevisionService } from '../electron/services/revisionService';
import { SubjectService } from '../electron/services/subjectService';

const coreSubjects = STARTER_SUBJECTS.filter((s) => s.queue === 'core');
const allTopicsOf = (q: string) => STARTER_SUBJECTS.filter((s) => s.queue === q).flatMap((s) => s.topics);

describe('starter plan coverage', () => {
  let root: string;
  let manager: DatabaseManager;
  const tasks = () =>
    manager.getDb().prepare(`SELECT title, module, topic_id, dsa_problem_id, task_date FROM DailyTasks ORDER BY task_date, id`).all() as Array<{
      title: string; module: string; topic_id: number | null; dsa_problem_id: number | null; task_date: string;
    }>;

  /** Every day has 1 or 2 DSA problems, and 2 only when both are quick (fundamentals or Easy). */
  const expectDsaDays = (days: number) => {
    for (let d = 0; d < days; d++) {
      const rows = manager.getDb()
        .prepare(`SELECT p.title, p.difficulty FROM DailyTasks t JOIN DSAProblems p ON p.id = t.dsa_problem_id WHERE t.task_date = ?`)
        .all(addDays(todayStr(), d)) as Array<{ title: string; difficulty: string }>;
      expect(rows.length, `day ${d}`).toBeGreaterThanOrEqual(1);
      expect(rows.length, `day ${d}`).toBeLessThanOrEqual(2);
      if (rows.length === 2) {
        for (const x of rows) expect(DSA_BASICS_TITLES.has(x.title) || x.difficulty === 'Easy', x.title).toBe(true);
      }
    }
  };

  beforeEach(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'preptrack-cov-'));
    manager = new DatabaseManager();
    const db = manager.init(path.join(root, 'd', 'p.db'), path.join(root, 'b'));
    await runMigrations(db, path.join(root, 'b'));
  });
  afterEach(() => {
    manager.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('data has no duplicate titles and valid priorities', () => {
    const dsaTitles = STARTER_DSA.map((p) => p[0]);
    expect(new Set(dsaTitles).size).toBe(dsaTitles.length);
    for (const s of STARTER_SUBJECTS) {
      const titles = s.topics.map((t) => t[0]);
      expect(new Set(titles).size, s.name).toBe(titles.length);
      for (const [, p] of s.topics) expect(['high', 'medium', 'low']).toContain(p);
    }
  });

  it('a 90-day plan covers every DSA topic, every high/medium core topic and all practice topics', () => {
    const r = new PlanService(manager).loadStarter(90, todayStr());
    const t = tasks();
    const db = manager.getDb();

    // DSA: quick problems two a day, so a 90-day plan holds well over 90 problems, and every topic appears.
    expect(r.coverage.dsa.planned).toBeGreaterThan(110);
    expectDsaDays(90);
    const plannedProblems = db
      .prepare(`SELECT p.topic, p.difficulty, p.title FROM DailyTasks d JOIN DSAProblems p ON p.id = d.dsa_problem_id ORDER BY d.task_date`)
      .all() as Array<{ topic: string; difficulty: string; title: string }>;
    const bankTopics = new Set(STARTER_DSA.filter((p) => !DSA_BASICS_TITLES.has(p[0])).map((p) => p[1]));
    const plannedTopics = new Set(plannedProblems.map((p) => p.topic));
    for (const topic of bankTopics) expect(plannedTopics.has(topic), topic).toBe(true);
    // Graphs and DP get Medium problems, not just Easy ones.
    expect(plannedProblems.some((p) => p.topic === 'Graphs' && p.difficulty === 'Medium')).toBe(true);
    expect(plannedProblems.some((p) => p.topic === 'Dynamic Programming' && p.difficulty === 'Medium')).toBe(true);
    // Basics come first.
    expect(DSA_BASICS_TITLES.has(plannedProblems[0].title)).toBe(true);

    // Core: every high-priority topic is in, and (nearly) all medium ones too.
    const plannedCore = new Set(
      (db.prepare(`SELECT t.title FROM DailyTasks d JOIN Topics t ON t.id = d.topic_id JOIN Subjects s ON s.id = t.subject_id
                    WHERE s.name IN (${coreSubjects.map(() => '?').join(',')})`).all(...coreSubjects.map((s) => s.name)) as Array<{ title: string }>
      ).map((x) => x.title)
    );
    const high = allTopicsOf('core').filter((x) => x[1] === 'high');
    const medium = allTopicsOf('core').filter((x) => x[1] === 'medium');
    for (const [title] of high) expect(plannedCore.has(title), title).toBe(true);
    expect(medium.filter(([title]) => plannedCore.has(title)).length).toBeGreaterThanOrEqual(medium.length - 1);
    expect(plannedCore.has('Design pattern: Singleton')).toBe(true);
    expect(plannedCore.has('SQL vs NoSQL')).toBe(true);

    // Practice subjects are fully covered.
    expect(r.coverage.aptitude).toMatchObject({ planned: 39, total: 39 });
    // Weekday extra slot: every high-priority topic of the interview language, SQL, system design and tools fits.
    const extraNames = STARTER_SUBJECTS.filter((x) => ['language', 'sql', 'systemDesign', 'tools'].includes(x.queue) && x.language !== 'cpp');
    const plannedExtra = new Set(
      (db.prepare(`SELECT s.name || '|' || t.title k FROM DailyTasks d JOIN Topics t ON t.id = d.topic_id JOIN Subjects s ON s.id = t.subject_id`).all() as Array<{ k: string }>).map((x) => x.k)
    );
    for (const subj of extraNames) {
      for (const [title, p] of subj.topics) if (p === 'high') expect(plannedExtra.has(`${subj.name}|${title}`), `${subj.name}: ${title}`).toBe(true);
    }
    // Only the chosen language (Java by default) is scheduled.
    expect([...plannedExtra].some((k) => k.startsWith('C++ Fundamentals|'))).toBe(false);
    expect(r.coverage.language.planned).toBeGreaterThan(10);
    expect(r.coverage.systemDesign.planned).toBeGreaterThan(8);
    expect(r.coverage.projects).toMatchObject({ planned: 12, total: 12 });
    expect(r.coverage.hr).toMatchObject({ planned: 12, total: 12 });

    // No topic or problem is scheduled twice.
    const linked = t.filter((x) => x.topic_id !== null).map((x) => x.topic_id);
    expect(new Set(linked).size).toBe(linked.length);
    const dsaIds = t.filter((x) => x.dsa_problem_id !== null).map((x) => x.dsa_problem_id);
    expect(new Set(dsaIds).size).toBe(dsaIds.length);
  });

  it('a 30-day plan takes the most important items and spreads them across subjects', () => {
    const r = new PlanService(manager).loadStarter(30, todayStr());
    // 30 days of quick problems at two a day: all fundamentals plus most Easy problems.
    expect(r.coverage.dsa.planned).toBeGreaterThanOrEqual(55);
    expectDsaDays(30);
    const db = manager.getDb();
    const coreRows = db
      .prepare(`SELECT s.name, t.priority FROM DailyTasks d JOIN Topics t ON t.id = d.topic_id JOIN Subjects s ON s.id = t.subject_id
                WHERE s.name IN (${coreSubjects.map(() => '?').join(',')})`)
      .all(...coreSubjects.map((s) => s.name)) as Array<{ name: string; priority: string }>;
    expect(coreRows.length).toBe(r.coverage.core.planned);
    expect(coreRows.every((x) => x.priority === 'high')).toBe(true);
    for (const s of coreSubjects) expect(coreRows.filter((x) => x.name === s.name).length, s.name).toBeGreaterThanOrEqual(7);
  });

  it('extending a plan continues with new items and never repeats finished ones', () => {
    const plan = new PlanService(manager);
    const daily = new DailyService(manager);
    plan.loadStarter(30, todayStr());
    const first = daily.getDay(todayStr()).tasks.find((x) => x.dsaProblemId)!;
    daily.updateTask({ id: first.id, status: 'completed' });
    const r = plan.loadStarter(90, todayStr());
    expect(r.coverage.dsa.done).toBe(1);
    const again = manager.getDb().prepare(`SELECT COUNT(*) c FROM DailyTasks WHERE dsa_problem_id = ?`).get(first.dsaProblemId) as { c: number };
    expect(again.c).toBe(1);
  });

  it('solving or completing from the module pages ticks the matching Daily Tracker task', () => {
    new PlanService(manager).loadStarter(7, todayStr());
    const daily = new DailyService(manager);
    const day = daily.getDay(todayStr());
    const dsaTask = day.tasks.find((x) => x.dsaProblemId)!;
    const topicTask = day.tasks.find((x) => x.topicId && !x.title.startsWith('Aptitude'))!;
    new DsaService(manager).update({ id: dsaTask.dsaProblemId!, status: 'solved' });
    new SubjectService(manager).updateTopic({ id: topicTask.topicId!, status: 'completed' });
    const after = daily.getDay(todayStr()).tasks;
    expect(after.find((x) => x.id === dsaTask.id)!.status).toBe('completed');
    expect(after.find((x) => x.id === topicTask.id)!.status).toBe('completed');
  });

  it('renames old problem titles instead of duplicating them', () => {
    const now = new Date().toISOString();
    manager.getDb()
      .prepare(`INSERT INTO DSAProblems (title, topic, difficulty, status, solved_at, created_at, updated_at) VALUES (?, 'Sliding Window', 'Hard', 'solved', '2026-01-01', ?, ?)`)
      .run('Maximum Sliding Window', now, now);
    new PlanService(manager).loadContent();
    const rows = manager.getDb().prepare(`SELECT title, status FROM DSAProblems WHERE title LIKE '%Sliding Window%Max%' OR title = 'Maximum Sliding Window'`).all() as Array<{ title: string; status: string }>;
    expect(rows).toEqual([{ title: 'Sliding Window Maximum', status: 'solved' }]);
  });

  it('selection helpers keep order and respect the slot count', () => {
    const lists = [
      [{ id: 'a1', priority: 'high' }, { id: 'a2', priority: 'low' }, { id: 'a3', priority: 'high' }],
      [{ id: 'b1', priority: 'medium' }, { id: 'b2', priority: 'high' }],
    ];
    expect(selectTopics(lists, 3).map((x) => x.id)).toEqual(['a1', 'b2', 'a3']);
    expect(selectTopics(lists, 0)).toEqual([]);
    expect(selectTopics(lists, 99).map((x) => x.id)).toEqual(['a1', 'b1', 'a2', 'b2', 'a3']);
    const q = [
      { id: 1, title: 'x1', topic: 'A', difficulty: 'Medium' },
      { id: 2, title: 'x2', topic: 'A', difficulty: 'Medium' },
      { id: 3, title: 'x3', topic: 'B', difficulty: 'Medium' },
    ];
    expect(selectDsa(q, 2).map((x) => x.id)).toEqual([1, 3]);
    // Quick problems pair up, so 2 days hold 4 Easy problems but only 2 Medium ones.
    const easy = [1, 2, 3, 4, 5].map((i) => ({ id: i, title: `e${i}`, topic: 'A', difficulty: 'Easy' }));
    expect(selectDsaForDays(easy, 2).length).toBe(4);
    expect(selectDsaForDays(q, 2).length).toBe(2);
  });

  it('switching the interview language to C++ schedules C++ topics instead of Java', () => {
    new SettingsService(manager).update({ interviewLanguage: 'cpp' });
    const r = new PlanService(manager).loadStarter(90, todayStr());
    const names = (manager.getDb().prepare(`SELECT DISTINCT s.name n FROM DailyTasks d JOIN Topics t ON t.id = d.topic_id JOIN Subjects s ON s.id = t.subject_id`).all() as Array<{ n: string }>).map((x) => x.n);
    expect(names).toContain('C++ Fundamentals');
    expect(names).not.toContain('Java Fundamentals');
    expect(r.coverage.language.total).toBe(STARTER_SUBJECTS.find((x) => x.language === 'cpp')!.topics.length);
  });

  it('language and system design topics get revisions; tools topics do not', () => {
    const plan = new PlanService(manager);
    plan.loadContent();
    const db = manager.getDb();
    const topicOf = (subject: string) =>
      (db.prepare(`SELECT t.id FROM Topics t JOIN Subjects s ON s.id = t.subject_id WHERE s.name = ? LIMIT 1`).get(subject) as { id: number }).id;
    const subjects = new SubjectService(manager);
    subjects.updateTopic({ id: topicOf('Java Fundamentals'), status: 'completed' });
    subjects.updateTopic({ id: topicOf('System Design'), status: 'completed' });
    subjects.updateTopic({ id: topicOf('Tools & SE Basics'), status: 'completed' });
    const bySubject = new RevisionService(manager).list().items.map((i) => i.subjectName);
    expect(bySubject.filter((n) => n === 'Java Fundamentals')).toHaveLength(4);
    expect(bySubject.filter((n) => n === 'System Design')).toHaveLength(4);
    expect(bySubject).not.toContain('Tools & SE Basics');
  });

  it('Saturday mocks rotate contest and company-pattern tests once the basics are done', () => {
    new PlanService(manager).loadStarter(120, todayStr());
    const mocks = (manager.getDb().prepare(`SELECT title FROM DailyTasks WHERE module = 'mock' ORDER BY task_date`).all() as Array<{ title: string }>).map((x) => x.title);
    expect(mocks[0]).toContain('Weekly catch-up');
    for (const m of MOCK_ROTATION) expect(mocks).toContain(m.title);
  });

  it('content sync adds new built-in items once and then leaves deletions alone', () => {
    const plan = new PlanService(manager);
    expect(plan.syncContent()).toBe(true);
    expect(new SettingsService(manager).getAll().contentVersion).toBe(STARTER_CONTENT_VERSION);
    const sd = manager.getDb().prepare(`SELECT id FROM Subjects WHERE name = 'System Design'`).get() as { id: number };
    new SubjectService(manager).delete(sd.id);
    expect(plan.syncContent()).toBe(false);
    expect(manager.getDb().prepare(`SELECT 1 FROM Subjects WHERE name = 'System Design'`).get()).toBeUndefined();
    expect(STARTER_DSA.length).toBeGreaterThan(250);
  });

  it('companies: pipeline, deadlines on the calendar and a question bank', () => {
    const svc = new CompanyService(manager);
    const today = todayStr();
    const a = svc.create({ name: 'Acme Corp', role: 'SDE', companyType: 'product', packageLpa: 12.5, deadline: addDays(today, 2) });
    const b = svc.create({ name: 'Globex', status: 'applied', deadline: today, nextRoundDate: addDays(today, 5) });
    expect(svc.list().stats).toMatchObject({ total: 2, applied: 1, deadlinesThisWeek: 2, offers: 0 });
    expect(a.daysToDeadline).toBe(2);
    expect(svc.update({ id: a.id, status: 'interview', packageLpa: null }).packageLpa).toBeNull();
    expect(svc.update({ id: b.id, status: 'offer' }).status).toBe('offer');
    expect(svc.list().stats).toMatchObject({ inProgress: 1, offers: 1 });

    const q = svc.addQuestion({ companyId: a.id, round: 'Technical 1', question: 'Explain HashMap internals' });
    svc.addQuestion({ companyId: a.id, round: 'HR', question: 'Why this company?' });
    expect(svc.listQuestions(a.id)).toHaveLength(2);
    expect(svc.list().companies.find((c) => c.id === a.id)!.questionCount).toBe(2);
    svc.deleteQuestion(q.id);
    expect(svc.listQuestions(a.id)).toHaveLength(1);

    const [y, m] = today.split('-').map(Number);
    const stats = new StatsService(manager);
    expect(stats.getMonth(y, m).days.find((d) => d.date === today)!.companyEvents).toBe(1);
    expect(stats.getDayDetail(today).companies).toEqual([{ id: b.id, name: 'Globex', status: 'offer', event: 'deadline' }]);

    svc.delete(a.id);
    expect(manager.getDb().prepare(`SELECT COUNT(*) c FROM CompanyQuestions`).get()).toEqual({ c: 0 }); // cascade
  });
});
