import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseManager } from '../electron/database/connection';
import { runMigrations } from '../electron/database/migrator';
import { addDays, todayStr } from '../electron/services/dates';
import { DailyService } from '../electron/services/dailyService';
import { DsaService } from '../electron/services/dsaService';
import { RevisionService } from '../electron/services/revisionService';
import { StatsService } from '../electron/services/statsService';
import { SubjectService } from '../electron/services/subjectService';
import { PlanService } from '../electron/services/planService';
import { STARTER_SUBJECTS } from '../electron/data/starterPlan';
import { parse, int, str, oneOf } from '../electron/ipc/schema';

describe('module services', () => {
  let root: string;
  let manager: DatabaseManager;

  beforeEach(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'preptrack-mod-'));
    manager = new DatabaseManager();
    const db = manager.init(path.join(root, 'd', 'p.db'), path.join(root, 'b'));
    await runMigrations(db, path.join(root, 'b'));
  });
  afterEach(() => {
    manager.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('solving a DSA problem stores Day 2/7/15/30 revisions once, each independent', () => {
    const dsa = new DsaService(manager);
    const rev = new RevisionService(manager);
    const p = dsa.create({ title: 'Binary Search', topic: 'Arrays', difficulty: 'Easy', status: 'solved' });
    expect(p.solvedAt).toBe(todayStr());

    let list = rev.list();
    expect(list.items.map((i) => i.dueDate)).toEqual([2, 7, 15, 30].map((n) => addDays(todayStr(), n)));
    expect(list.items.map((i) => i.revisionNumber)).toEqual([1, 2, 3, 4]);
    expect(list.stats.upcoming).toBe(4);

    // Re-saving as solved must not duplicate; completing one must not touch the others.
    dsa.update({ id: p.id, status: 'solved', notes: 'x' });
    rev.complete(list.items[0].id);
    list = rev.list();
    expect(list.items).toHaveLength(4);
    expect(list.items.map((i) => i.status)).toEqual(['completed', 'pending', 'pending', 'pending']);
    expect(list.stats.completionPct).toBe(25);

    // Un-solving and re-solving keeps the existing schedule.
    dsa.update({ id: p.id, status: 'attempted' });
    expect(dsa.update({ id: p.id, status: 'solved' }).solvedAt).toBe(todayStr());
    expect(rev.list().items).toHaveLength(4);
  });

  it('topic completion schedules revisions; reschedule/reopen/overdue/history work', () => {
    const subj = new SubjectService(manager);
    const rev = new RevisionService(manager);
    const s = subj.create({ name: 'OS', category: 'Core CS' });
    const t = subj.createTopic({ subjectId: s.id, title: 'Deadlocks' });
    subj.updateTopic({ id: t.id, status: 'completed' });
    const items = rev.list().items;
    expect(items).toHaveLength(4);
    expect(items[0].subjectName).toBe('OS');

    const yesterday = addDays(todayStr(), -1);
    expect(rev.reschedule(items[0].id, yesterday).state).toBe('overdue');
    expect(rev.reschedule(items[0].id, todayStr()).state).toBe('due');
    expect(rev.complete(items[0].id).state).toBe('completed');
    expect(rev.reopen(items[0].id).status).toBe('pending');
    expect(rev.history(items[0].id).map((e) => e.event)).toContain('rescheduled');

    const manual = rev.create({ title: 'Deadlocks', topicId: t.id, dueDate: addDays(todayStr(), 3) });
    expect(manual.revisionNumber).toBe(5);
    expect(rev.list({ state: 'due' }).items).toHaveLength(1);
  });

  it('daily tracker, calendar and analytics aggregate from the same tables', () => {
    const daily = new DailyService(manager);
    const stats = new StatsService(manager);
    const today = todayStr();
    const subj = new SubjectService(manager).create({ name: 'DBMS', category: 'Core CS' });

    const task = daily.createTask({ taskDate: today, title: 'Read ACID', subjectId: subj.id });
    daily.createTask({ taskDate: today, title: 'Practice SQL' });
    daily.createSession({ sessionDate: today, title: 'ACID', durationMinutes: 90, subjectId: subj.id });
    daily.updateTask({ id: task.id, status: 'completed' });

    const day = daily.getDay(today);
    expect(day.totalMinutes).toBe(90);
    expect(day.streak).toBe(1);

    const [y, m] = today.split('-').map(Number);
    const month = stats.getMonth(y, m);
    const cell = month.days.find((d) => d.date === today)!;
    expect(cell).toMatchObject({ minutes: 90, tasksDone: 1, tasksTotal: 2, state: 'partial' });
    expect(month.stats.studyDays).toBe(1);

    // Rescheduling an unfinished task moves it to another day.
    const moved = daily.updateTask({ id: day.tasks.find((t) => t.status === 'pending')!.id, taskDate: addDays(today, 1) });
    expect(moved.taskDate).toBe(addDays(today, 1));

    const a = stats.getAnalytics();
    expect(a.totals.studyMinutes).toBe(90);
    expect(a.bySubject[0]).toMatchObject({ name: 'DBMS', minutes: 90 });
    expect(a.last30).toHaveLength(30);
  });

  it('schema validator rejects bad payloads and strips unknown keys', () => {
    const schema = { title: str(10, true), n: int(1, 5), level: oneOf(['a', 'b']) };
    expect(parse({ title: ' ok ', n: 3, evil: 1 }, schema)).toEqual({ title: 'ok', n: 3 });
    expect(() => parse({ title: '' }, schema)).toThrow();
    expect(() => parse({ title: 'x', n: 9 }, schema)).toThrow();
    expect(() => parse({ title: 'x', level: 'z' }, schema)).toThrow();
    expect(() => parse('nope', schema)).toThrow();
  });

  it('starter plan loads content, plans daily DSA + concept + habits, rebuilds safely, and links completion to revisions', () => {
    const plan = new PlanService(manager);
    const daily = new DailyService(manager);
    const rev = new RevisionService(manager);
    const count = () => (manager.getDb().prepare(`SELECT COUNT(*) c FROM DailyTasks`).get() as { c: number }).c;
    const today = todayStr();

    const r1 = plan.loadStarter(7, today);
    expect(r1.subjectsAdded).toBe(STARTER_SUBJECTS.length);
    expect(r1.problemsAdded).toBeGreaterThan(90);
    const total = count();
    expect(total).toBe(r1.tasksAdded);
    // 7 days x (DSA + concept + aptitude + revisions) + weekend extras (1 Sat + 3 Sun, at most once each in 7 days)
    expect(total).toBeGreaterThanOrEqual(28 + 4);

    // Re-running replaces unfinished generated tasks instead of duplicating them.
    const r2 = plan.loadStarter(7, today);
    expect(r2.subjectsAdded + r2.topicsAdded + r2.problemsAdded).toBe(0);
    expect(count()).toBe(total);

    const day0 = daily.getDay(today);
    const dsaTask = day0.tasks.find((t) => t.dsaProblemId)!;
    const topicTask = day0.tasks.find((t) => t.topicId && !t.title.startsWith('Aptitude'))!;
    expect(dsaTask.title.startsWith('DSA:')).toBe(true);
    // Day 1 starts from fundamentals, not interview problems.
    expect(dsaTask.title).toContain('Largest Element in an Array');
    expect(day0.tasks.some((t) => t.title.startsWith('Aptitude'))).toBe(true);
    // Aptitude tasks are linked to topics, so completing them schedules revisions too.
    expect(day0.tasks.find((t) => t.title.startsWith('Aptitude'))!.topicId).not.toBeNull();

    daily.updateTask({ id: dsaTask.id, status: 'completed' });
    daily.updateTask({ id: topicTask.id, status: 'completed' });
    expect(rev.list().items).toHaveLength(8);
    daily.updateTask({ id: dsaTask.id, status: 'pending' });
    expect(rev.list().items).toHaveLength(8);
    // Aptitude is practice: completing it does not add spaced revisions.
    daily.updateTask({ id: day0.tasks.find((t) => t.title.startsWith('Aptitude'))!.id, status: 'completed' });
    expect(rev.list().items).toHaveLength(8);

    // No timed mock in the first weeks: Saturday is catch-up until ~25 problems are done.
    const all = manager.getDb().prepare(`SELECT title FROM DailyTasks`).all() as Array<{ title: string }>;
    expect(all.some((t) => t.title.startsWith('Weekly timed mock'))).toBe(false);

    // Completed work is kept and not re-planned on rebuild.
    plan.loadStarter(7, today);
    expect(daily.getDay(today).tasks.filter((t) => t.topicId === topicTask.topicId)).toHaveLength(1);
  });

  it('college work tracks due state and shows on the calendar', async () => {
    const { CollegeService } = await import('../electron/services/collegeService');
    const college = new CollegeService(manager);
    const stats = new StatsService(manager);
    const today = todayStr();
    const a = college.create({ course: 'Compiler Design', title: 'Unit 3 assignment', dueDate: addDays(today, 2), kind: 'assignment' });
    const b = college.create({ course: 'Compiler Design', title: 'Lab record', dueDate: addDays(today, -1), kind: 'lab' });
    let list = college.list();
    expect(list.stats).toMatchObject({ pending: 2, overdue: 1, dueThisWeek: 1 });
    expect(list.items.find((i) => i.id === b.id)!.state).toBe('overdue');
    expect(college.update({ id: b.id, status: 'done' }).completedDate).toBe(today);
    expect(college.update({ id: a.id, dueDate: today }).state).toBe('today');
    list = college.list();
    expect(list.stats).toMatchObject({ pending: 1, overdue: 0, dueToday: 1, done: 1 });
    const [y, m] = today.split('-').map(Number);
    expect(stats.getMonth(y, m).days.find((d) => d.date === today)!.collegeDue).toBe(1);
    expect(stats.getDayDetail(today).college.map((c) => c.id)).toContain(a.id);
  });
});
