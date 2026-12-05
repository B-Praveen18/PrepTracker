import type {
  AnalyticsSummary,
  CalendarDay,
  CalendarDayDetail,
  CalendarMonthResult,
  DailyTaskRecord,
  DsaProblemRecord,
  StudySessionRecord,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { addDays, daysBetween, fmtDate, parseDate, todayStr } from './dates';
import { mapCollege } from './collegeService';
import { mapRevision } from './revisionService';
import { SettingsService } from './settingsService';

const pad = (n: number) => String(n).padStart(2, '0');

/** Read-only aggregation over the module tables (the calendar keeps no records of its own). */
export class StatsService {
  private readonly settings: SettingsService;
  constructor(private readonly manager: DatabaseManager = dbManager) {
    this.settings = new SettingsService(manager);
  }

  /** Study minutes per date: summed sessions, or the manual daily check-in when no sessions exist. */
  minutesByDate(from: string, to: string): Map<string, number> {
    const db = this.manager.getDb();
    const map = new Map<string, number>();
    const logs = db
      .prepare(`SELECT log_date d, study_minutes m FROM daily_logs WHERE log_date BETWEEN ? AND ? AND study_minutes > 0`)
      .all(from, to) as Array<{ d: string; m: number }>;
    logs.forEach((r) => map.set(r.d, r.m));
    const sess = db
      .prepare(`SELECT session_date d, SUM(duration_minutes) m FROM StudySessions WHERE session_date BETWEEN ? AND ? GROUP BY session_date`)
      .all(from, to) as Array<{ d: string; m: number }>;
    sess.forEach((r) => map.set(r.d, r.m));
    return map;
  }

  private activeDates(): Set<string> {
    const rows = this.manager
      .getDb()
      .prepare(
        `SELECT session_date d FROM StudySessions
         UNION SELECT log_date FROM daily_logs WHERE study_minutes > 0
         UNION SELECT task_date FROM DailyTasks WHERE status = 'completed'
         UNION SELECT solved_at FROM DSAProblems WHERE solved_at IS NOT NULL
         UNION SELECT completed_date FROM RevisionItems WHERE completed_date IS NOT NULL`
      )
      .all() as Array<{ d: string }>;
    return new Set(rows.map((r) => r.d));
  }

  streak(): { current: number; longest: number } {
    const active = this.activeDates();
    const today = todayStr();
    let cursor = active.has(today) ? today : addDays(today, -1);
    let current = 0;
    while (active.has(cursor)) {
      current++;
      cursor = addDays(cursor, -1);
    }
    const sorted = [...active].sort();
    let longest = 0;
    let run = 0;
    sorted.forEach((d, i) => {
      run = i > 0 && daysBetween(sorted[i - 1], d) === 1 ? run + 1 : 1;
      longest = Math.max(longest, run);
    });
    return { current, longest };
  }

  getMonth(year: number, month: number): CalendarMonthResult {
    const db = this.manager.getDb();
    const today = todayStr();
    const first = `${year}-${pad(month)}-01`;
    const dim = new Date(year, month, 0).getDate();
    const last = `${year}-${pad(month)}-${pad(dim)}`;
    const minutes = this.minutesByDate(first, last);

    const count = (sql: string) => {
      const m = new Map<string, number>();
      // Every query filters by "BETWEEN ? AND ?" one or more times: pass first/last for each pair.
      const params = Array.from({ length: (sql.match(/\?/g) ?? []).length }, (_, i) => (i % 2 === 0 ? first : last));
      (db.prepare(sql).all(...params) as Array<{ d: string; c: number }>).forEach((r) => m.set(r.d, r.c));
      return m;
    };
    const tasksTotal = count(`SELECT task_date d, COUNT(*) c FROM DailyTasks WHERE task_date BETWEEN ? AND ? AND status != 'skipped' GROUP BY task_date`);
    const tasksDone = count(`SELECT task_date d, COUNT(*) c FROM DailyTasks WHERE task_date BETWEEN ? AND ? AND status = 'completed' GROUP BY task_date`);
    const solved = count(`SELECT solved_at d, COUNT(*) c FROM DSAProblems WHERE solved_at BETWEEN ? AND ? GROUP BY solved_at`);
    const revDue = count(`SELECT due_date d, COUNT(*) c FROM RevisionItems WHERE due_date BETWEEN ? AND ? GROUP BY due_date`);
    const collegeDue = count(`SELECT due_date d, COUNT(*) c FROM CollegeItems WHERE due_date BETWEEN ? AND ? GROUP BY due_date`);
    const companyEvents = count(`SELECT d, COUNT(*) c FROM (SELECT deadline d FROM Companies WHERE deadline BETWEEN ? AND ? UNION ALL SELECT next_round_date d FROM Companies WHERE next_round_date BETWEEN ? AND ?) GROUP BY d`);
    const revDone = count(`SELECT completed_date d, COUNT(*) c FROM RevisionItems WHERE completed_date BETWEEN ? AND ? GROUP BY completed_date`);

    const days: CalendarDay[] = [];
    for (let d = 1; d <= dim; d++) {
      const date = `${year}-${pad(month)}-${pad(d)}`;
      const m = minutes.get(date) ?? 0;
      const tt = tasksTotal.get(date) ?? 0;
      const td = tasksDone.get(date) ?? 0;
      const ds = solved.get(date) ?? 0;
      const rd = revDone.get(date) ?? 0;
      const active = m > 0 || td > 0 || ds > 0 || rd > 0;
      let state: CalendarDay['state'] = 'none';
      if (active) state = tt > td ? 'partial' : 'completed';
      else if (tt > 0 && date < today) state = 'missed';
      days.push({ date, minutes: m, tasksDone: td, tasksTotal: tt, dsaSolved: ds,
        revisionsDue: revDue.get(date) ?? 0, revisionsDone: rd, collegeDue: collegeDue.get(date) ?? 0,
        companyEvents: companyEvents.get(date) ?? 0, state });
    }

    const studyDays = days.filter((d) => d.state === 'completed' || d.state === 'partial').length;
    const totalMinutes = days.reduce((n, d) => n + d.minutes, 0);
    const sessionCount = db
      .prepare(`SELECT COUNT(*) c FROM StudySessions WHERE session_date BETWEEN ? AND ?`)
      .get(first, last) as { c: number };
    const goal = this.settings.getAll().dailyStudyGoalMinutes;

    const upTasks = (
      db.prepare(`SELECT * FROM DailyTasks WHERE task_date >= ? AND status IN ('pending','in_progress') ORDER BY task_date, id LIMIT 8`).all(today) as never[]
    ).map(mapTaskRow);
    const upRev = (
      db.prepare(`SELECT * FROM RevisionItems WHERE status = 'pending' AND due_date <= ? ORDER BY due_date, id LIMIT 12`).all(addDays(today, 30)) as never[]
    ).map((r) => mapRevision(r, today));

    return {
      year, month, today, days,
      stats: {
        studyDays, totalMinutes,
        avgMinutes: studyDays ? Math.round(totalMinutes / studyDays) : 0,
        completedSessions: sessionCount.c,
        streak: this.streak().current,
        goalMinutes: goal,
        monthGoalMinutes: goal * dim,
      },
      upcoming: { tasks: upTasks, revisions: upRev },
    };
  }

  getDayDetail(date: string): CalendarDayDetail {
    const db = this.manager.getDb();
    const today = todayStr();
    const sessions = (
      db.prepare(`SELECT ss.*, s.name AS subject_name FROM StudySessions ss LEFT JOIN Subjects s ON s.id = ss.subject_id WHERE ss.session_date = ? ORDER BY ss.id`).all(date) as never[]
    ).map(mapSessionRow);
    const tasks = (db.prepare(`SELECT * FROM DailyTasks WHERE task_date = ? ORDER BY id`).all(date) as never[]).map(mapTaskRow);
    const dsa = (db.prepare(`SELECT * FROM DSAProblems WHERE solved_at = ?`).all(date) as never[]).map(mapDsaRow);
    const rev = (
      db.prepare(`SELECT * FROM RevisionItems WHERE due_date = ? OR completed_date = ? ORDER BY id`).all(date, date) as never[]
    ).map((r) => mapRevision(r, today));
    const college = (db.prepare(`SELECT * FROM CollegeItems WHERE due_date = ? OR completed_date = ? ORDER BY id`).all(date, date) as never[]).map((r) => mapCollege(r, today));
    const companies = [
      ...(db.prepare(`SELECT id, name, status FROM Companies WHERE deadline = ?`).all(date) as Array<{ id: number; name: string; status: never }>).map(
        (c) => ({ ...c, event: 'deadline' as const })
      ),
      ...(db.prepare(`SELECT id, name, status FROM Companies WHERE next_round_date = ?`).all(date) as Array<{ id: number; name: string; status: never }>).map(
        (c) => ({ ...c, event: 'round' as const })
      ),
    ];
    const log = db.prepare(`SELECT notes FROM daily_logs WHERE log_date = ?`).get(date) as { notes: string } | undefined;
    return {
      date, sessions, tasks, dsaSolved: dsa, revisionsDue: rev, college, companies,
      totalMinutes: this.minutesByDate(date, date).get(date) ?? 0,
      logNotes: log?.notes ?? '',
    };
  }

  getAnalytics(): AnalyticsSummary {
    const db = this.manager.getDb();
    const today = todayStr();
    const from30 = addDays(today, -29);
    const mins = this.minutesByDate(addDays(today, -400), today);

    const last30 = Array.from({ length: 30 }, (_, i) => {
      const date = addDays(from30, i);
      return { date, minutes: mins.get(date) ?? 0 };
    });

    // Last 8 ISO weeks (Mon start).
    const monday = (s: string) => {
      const d = parseDate(s);
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return fmtDate(d);
    };
    const thisMonday = monday(today);
    const weeklyMinutes = Array.from({ length: 8 }, (_, i) => {
      const start = addDays(thisMonday, (i - 7) * 7);
      let total = 0;
      for (let k = 0; k < 7; k++) total += mins.get(addDays(start, k)) ?? 0;
      return { week: start.slice(5), minutes: total };
    });

    const bySubject = db
      .prepare(
        `SELECT COALESCE(s.name, 'Unassigned') name, SUM(ss.duration_minutes) minutes
         FROM StudySessions ss LEFT JOIN Subjects s ON s.id = ss.subject_id
         GROUP BY COALESCE(s.name, 'Unassigned') ORDER BY minutes DESC LIMIT 8`
      )
      .all() as Array<{ name: string; minutes: number }>;

    const dsaGroup = (col: string) =>
      db
        .prepare(`SELECT ${col} name, SUM(status = 'solved') solved, COUNT(*) total FROM DSAProblems GROUP BY ${col} ORDER BY total DESC LIMIT 10`)
        .all() as Array<{ name: string; solved: number; total: number }>;

    const rv = db
      .prepare(
        `SELECT COUNT(*) total, COALESCE(SUM(status = 'completed'), 0) completed,
                COALESCE(SUM(status = 'pending' AND due_date < ?), 0) overdue FROM RevisionItems`
      )
      .get(today) as { total: number; completed: number; overdue: number };

    const subjectProgress = db
      .prepare(
        `SELECT s.name, s.confidence_level confidence, COUNT(t.id) total,
                COALESCE(SUM(t.status = 'completed'), 0) done
         FROM Subjects s LEFT JOIN Topics t ON t.subject_id = s.id GROUP BY s.id ORDER BY s.name`
      )
      .all() as Array<{ name: string; confidence: number; total: number; done: number }>;

    const totals = db
      .prepare(`SELECT COUNT(*) sessions, COALESCE(SUM(duration_minutes), 0) minutes FROM StudySessions`)
      .get() as { sessions: number; minutes: number };
    const logMinutes = db
      .prepare(`SELECT COALESCE(SUM(study_minutes), 0) m FROM daily_logs WHERE log_date NOT IN (SELECT DISTINCT session_date FROM StudySessions)`)
      .get() as { m: number };
    const solvedCount = db.prepare(`SELECT COUNT(*) c FROM DSAProblems WHERE status = 'solved'`).get() as { c: number };
    const st = this.streak();

    return {
      totals: {
        studyMinutes: totals.minutes + logMinutes.m,
        sessions: totals.sessions,
        dsaSolved: solvedCount.c,
        streak: st.current,
        longestStreak: st.longest,
        activeDays: this.activeDates().size,
      },
      last30,
      bySubject,
      dsaByDifficulty: dsaGroup('difficulty'),
      dsaByTopic: dsaGroup('topic'),
      revision: { total: rv.total, completed: rv.completed, overdue: rv.overdue, pct: rv.total ? Math.round((rv.completed / rv.total) * 100) : 0 },
      subjectProgress,
      weeklyMinutes,
    };
  }
}

// Row mappers (kept local so the calendar needs no dependency on module services).
function mapTaskRow(r: Record<string, any>): DailyTaskRecord {
  return { id: r.id, taskDate: r.task_date, title: r.title, module: r.module, priority: r.priority, status: r.status,
    estimatedMinutes: r.estimated_minutes, subjectId: r.subject_id, topicId: r.topic_id ?? null, dsaProblemId: r.dsa_problem_id ?? null,
    notes: r.notes, completedAt: r.completed_at };
}
function mapSessionRow(r: Record<string, any>): StudySessionRecord {
  return { id: r.id, sessionDate: r.session_date, module: r.module, title: r.title, durationMinutes: r.duration_minutes,
    subjectId: r.subject_id, subjectName: r.subject_name, focusScore: r.focus_score, notes: r.notes };
}
function mapDsaRow(r: Record<string, any>): DsaProblemRecord {
  return { id: r.id, title: r.title, platform: r.platform, topic: r.topic, pattern: r.pattern, difficulty: r.difficulty,
    status: r.status, referenceLink: r.reference_link, notes: r.notes, solvedAt: r.solved_at, createdAt: r.created_at, updatedAt: r.updated_at };
}

export const statsService = new StatsService();
