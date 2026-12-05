import { describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import type { DatabaseManager } from '../electron/database/connection';
import { MIGRATIONS } from '../electron/database/migrations';
import { buildRoutes } from '../electron/ipc/routes';
import { CollegeService } from '../electron/services/collegeService';
import { DailyService } from '../electron/services/dailyService';
import { addDays, todayStr } from '../electron/services/dates';
import { PlanService } from '../electron/services/planService';
import { RevisionService } from '../electron/services/revisionService';
import { StatsService } from '../electron/services/statsService';
import { SubjectService } from '../electron/services/subjectService';
import { SqlJsConnection } from '../web/sqljsDb';

async function freshConnection(bytes?: Uint8Array): Promise<SqlJsConnection> {
  const SQL = await initSqlJs();
  const conn = new SqlJsConnection(new SQL.Database(bytes));
  conn.exec('PRAGMA foreign_keys = ON');
  conn.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)');
  const done = new Set((conn.prepare('SELECT version FROM schema_migrations').all() as Array<{ version: number }>).map((r) => r.version));
  for (const m of MIGRATIONS) {
    if (done.has(m.version)) continue;
    conn.transaction(() => {
      m.up(conn as never);
      conn.prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)').run(m.version, m.name, 'now');
    })();
  }
  return conn;
}

const managerFor = (conn: SqlJsConnection) => ({ getDb: () => conn }) as unknown as DatabaseManager;

describe('services running on sql.js (the browser build)', () => {
  it('runs the full study flow: content, plan, completion, revisions, calendar, analytics', async () => {
    const conn = await freshConnection();
    const m = managerFor(conn);
    const plan = new PlanService(m);
    const today = todayStr();

    // First-visit content has no dated tasks.
    const content = plan.loadContent();
    expect(content.subjectsAdded).toBe(12);
    expect(content.problemsAdded).toBeGreaterThan(100);
    expect((conn.prepare('SELECT COUNT(*) c FROM DailyTasks').get() as { c: number }).c).toBe(0);

    // Plan can start on a chosen future date.
    const start = addDays(today, 3);
    const r = plan.loadStarter(10, start);
    expect(r.tasksAdded).toBeGreaterThan(40);
    const daily = new DailyService(m);
    expect(daily.getDay(today).plan).toBeNull();
    expect(daily.getDay(start).plan).toEqual({ day: 1, total: 10, startDate: start });
    expect(daily.getDay(addDays(start, 4)).plan?.day).toBe(5);

    // Completing the DSA and concept tasks schedules revisions; aptitude does not.
    const day = daily.getDay(start);
    // Revisions come from DSA and core-CS tasks only (Saturday has two core topics).
    const revisable = day.tasks.filter((t) => t.dsaProblemId || /^(OOP|DBMS|Operating Systems|Computer Networks|Java|C\+\+|System Design):/.test(t.title));
    for (const t of day.tasks.filter((t) => t.dsaProblemId || t.topicId)) {
      daily.updateTask({ id: t.id, status: 'completed' });
    }
    const rev = new RevisionService(m).list();
    expect(revisable.length).toBeGreaterThanOrEqual(2);
    expect(rev.items).toHaveLength(revisable.length * 4);
    expect(rev.stats.upcoming).toBe(revisable.length * 4);

    // Rebuilding keeps completed work and does not duplicate.
    const before = (conn.prepare('SELECT COUNT(*) c FROM DailyTasks').get() as { c: number }).c;
    plan.loadStarter(10, start);
    expect((conn.prepare('SELECT COUNT(*) c FROM DailyTasks').get() as { c: number }).c).toBe(before);

    // Calendar, analytics and college read the same data.
    const [y, mo] = start.split('-').map(Number);
    expect(new StatsService(m).getMonth(y, mo).days.length).toBeGreaterThan(27);
    expect(new StatsService(m).getAnalytics().last30).toHaveLength(30);
    const college = new CollegeService(m);
    const c = college.create({ course: 'OS', title: 'Lab', dueDate: today });
    expect(college.update({ id: c.id, status: 'done' }).status).toBe('done');
  });

  it('enforces foreign keys, rolls back failed transactions and survives export/import', async () => {
    const conn = await freshConnection();
    const m = managerFor(conn);
    const subjects = new SubjectService(m);

    const s = subjects.create({ name: 'DBMS', category: 'Core CS' });
    const t = subjects.createTopic({ subjectId: s.id, title: 'ACID' });
    subjects.delete(s.id);
    expect(subjects.listTopics(s.id)).toHaveLength(0); // ON DELETE CASCADE works
    expect(() => conn.prepare('INSERT INTO Topics (subject_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)').run(9999, 'x', 'n', 'n')).toThrow();
    expect(t.id).toBeGreaterThan(0);

    expect(() =>
      conn.transaction(() => {
        subjects.create({ name: 'Rolled back', category: 'x' });
        throw new Error('boom');
      })()
    ).toThrow('boom');
    expect(subjects.list().some((x) => x.name === 'Rolled back')).toBe(false);

    subjects.create({ name: 'OOP', category: 'Core CS' });
    const bytes = conn.export();
    const reopened = await freshConnection(bytes);
    expect(new SubjectService(managerFor(reopened)).list().map((x) => x.name)).toEqual(['OOP']);
    // Foreign keys are re-enabled after export.
    expect(reopened.pragma('foreign_keys')).toBe(1);
    expect(conn.pragma('foreign_keys')).toBe(1);
  });

  it('shared routes validate input the same way as the desktop app', async () => {
    const conn = await freshConnection();
    const routes = buildRoutes();
    // routes use the default service singletons bound to the real connection, so only check validation here.
    expect(() => routes['dsa:create']({ title: '', topic: 'x', difficulty: 'Easy' })).toThrow();
    expect(() => routes['daily:createTask']({ taskDate: 'bad', title: 'x' })).toThrow();
    expect(conn.open).toBe(true);
  });
});
