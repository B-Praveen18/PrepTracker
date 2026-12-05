import type {
  CreateSessionInput,
  CreateTaskInput,
  DailyDayResult,
  DailyTaskRecord,
  StudySessionRecord,
  UpdateTaskInput,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { daysBetween } from './dates';
import { DsaService } from './dsaService';
import { SettingsService } from './settingsService';
import { StatsService } from './statsService';
import { SubjectService } from './subjectService';

interface TaskRow {
  id: number; task_date: string; title: string; module: string; priority: DailyTaskRecord['priority'];
  status: DailyTaskRecord['status']; estimated_minutes: number; subject_id: number | null;
  topic_id: number | null; dsa_problem_id: number | null; notes: string;
  completed_at: string | null;
}
interface SessionRow {
  id: number; session_date: string; module: string; title: string; duration_minutes: number;
  subject_id: number | null; subject_name: string | null; focus_score: number; notes: string;
}

export const mapTask = (r: TaskRow): DailyTaskRecord => ({
  id: r.id, taskDate: r.task_date, title: r.title, module: r.module, priority: r.priority,
  status: r.status, estimatedMinutes: r.estimated_minutes, subjectId: r.subject_id,
  topicId: r.topic_id, dsaProblemId: r.dsa_problem_id, notes: r.notes, completedAt: r.completed_at,
});
export const mapSession = (r: SessionRow): StudySessionRecord => ({
  id: r.id, sessionDate: r.session_date, module: r.module, title: r.title,
  durationMinutes: r.duration_minutes, subjectId: r.subject_id, subjectName: r.subject_name,
  focusScore: r.focus_score, notes: r.notes,
});

export const SESSION_SELECT = `SELECT ss.*, s.name AS subject_name FROM StudySessions ss
  LEFT JOIN Subjects s ON s.id = ss.subject_id`;

export class DailyService {
  private readonly stats: StatsService;
  private readonly settings: SettingsService;
  private readonly subjects: SubjectService;
  private readonly dsa: DsaService;

  constructor(private readonly manager: DatabaseManager = dbManager) {
    this.subjects = new SubjectService(manager);
    this.dsa = new DsaService(manager);
    this.stats = new StatsService(manager);
    this.settings = new SettingsService(manager);
  }

  getDay(date: string): DailyDayResult {
    const db = this.manager.getDb();
    const tasks = (
      db
        .prepare(
          `SELECT * FROM DailyTasks WHERE task_date = ?
           ORDER BY CASE status WHEN 'completed' THEN 1 WHEN 'skipped' THEN 2 ELSE 0 END,
                    CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, id`
        )
        .all(date) as TaskRow[]
    ).map(mapTask);
    const sessions = (
      db.prepare(`${SESSION_SELECT} WHERE ss.session_date = ? ORDER BY ss.id DESC`).all(date) as SessionRow[]
    ).map(mapSession);
    const minutes = this.stats.minutesByDate(date, date).get(date) ?? 0;
    const solved = db
      .prepare(`SELECT COUNT(*) AS c FROM DSAProblems WHERE solved_at = ?`)
      .get(date) as { c: number };
    const due = db
      .prepare(`SELECT COUNT(*) AS c FROM RevisionItems WHERE status = 'pending' AND due_date <= ?`)
      .get(date) as { c: number };
    const cfg = this.settings.getAll();
    const planDay = cfg.planStartDate ? daysBetween(cfg.planStartDate, date) + 1 : 0;
    const subjects = db.prepare(`SELECT id, name FROM Subjects ORDER BY name`).all() as Array<{ id: number; name: string }>;
    return {
      date,
      tasks,
      sessions,
      totalMinutes: minutes,
      goalMinutes: cfg.dailyStudyGoalMinutes,
      streak: this.stats.streak().current,
      dsaSolvedToday: solved.c,
      revisionsDueToday: due.c,
      plan: planDay >= 1 && planDay <= cfg.planDays ? { day: planDay, total: cfg.planDays, startDate: cfg.planStartDate } : null,
      subjects,
    };
  }

  private getTask(id: number): DailyTaskRecord {
    const r = this.manager.getDb().prepare(`SELECT * FROM DailyTasks WHERE id = ?`).get(id) as TaskRow | undefined;
    if (!r) throw new Error('Task not found.');
    return mapTask(r);
  }

  createTask(i: CreateTaskInput): DailyTaskRecord {
    const now = new Date().toISOString();
    const info = this.manager
      .getDb()
      .prepare(
        `INSERT INTO DailyTasks (task_date, title, module, priority, estimated_minutes, subject_id, topic_id, dsa_problem_id, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(i.taskDate, i.title, i.module || 'general', i.priority ?? 'medium', i.estimatedMinutes ?? 30,
        i.subjectId ?? null, i.topicId ?? null, i.dsaProblemId ?? null, i.notes ?? '', now, now);
    return this.getTask(Number(info.lastInsertRowid));
  }

  updateTask(i: UpdateTaskInput): DailyTaskRecord {
    const c = this.getTask(i.id);
    const status = i.status ?? c.status;
    const completedAt = status === 'completed' ? (c.completedAt ?? new Date().toISOString()) : null;
    this.manager
      .getDb()
      .prepare(
        `UPDATE DailyTasks SET task_date=?, title=?, module=?, priority=?, status=?, estimated_minutes=?,
           notes=?, completed_at=?, updated_at=? WHERE id=?`
      )
      .run(i.taskDate ?? c.taskDate, i.title ?? c.title, i.module ?? c.module, i.priority ?? c.priority,
        status, i.estimatedMinutes ?? c.estimatedMinutes, i.notes ?? c.notes, completedAt,
        new Date().toISOString(), i.id);
    // Finishing a plan task marks its linked topic/problem done, which schedules its revisions.
    // Un-completing the task never undoes that.
    if (status === 'completed' && c.status !== 'completed') {
      if (c.topicId) this.subjects.updateTopic({ id: c.topicId, status: 'completed' });
      if (c.dsaProblemId) this.dsa.update({ id: c.dsaProblemId, status: 'solved' });
    }
    return this.getTask(i.id);
  }

  deleteTask(id: number): { deleted: boolean } {
    return { deleted: this.manager.getDb().prepare(`DELETE FROM DailyTasks WHERE id = ?`).run(id).changes > 0 };
  }

  createSession(i: CreateSessionInput): StudySessionRecord {
    const now = new Date().toISOString();
    const info = this.manager
      .getDb()
      .prepare(
        `INSERT INTO StudySessions (session_date, module, title, duration_minutes, subject_id, focus_score, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(i.sessionDate, i.module || 'study', i.title, i.durationMinutes, i.subjectId ?? null,
        i.focusScore ?? 3, i.notes ?? '', now, now);
    const r = this.manager
      .getDb()
      .prepare(`${SESSION_SELECT} WHERE ss.id = ?`)
      .get(Number(info.lastInsertRowid)) as SessionRow;
    return mapSession(r);
  }

  deleteSession(id: number): { deleted: boolean } {
    return { deleted: this.manager.getDb().prepare(`DELETE FROM StudySessions WHERE id = ?`).run(id).changes > 0 };
  }
}

export const dailyService = new DailyService();
