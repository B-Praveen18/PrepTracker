import type {
  DailyCheckInInput,
  DailyLogRecord,
  DashboardSummary,
  ModuleTableCounts,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { SettingsService } from './settingsService';

interface DailyLogRow {
  id: number;
  log_date: string;
  study_minutes: number;
  dsa_solved_count: number;
  focus_score: number;
  mood: 'focused' | 'steady' | 'tired' | 'energized';
  notes: string;
  updated_at: string;
}

function mapDailyLogRow(row: DailyLogRow): DailyLogRecord {
  return {
    id: row.id,
    logDate: row.log_date,
    studyMinutes: row.study_minutes,
    dsaSolvedCount: row.dsa_solved_count,
    focusScore: row.focus_score,
    mood: row.mood,
    notes: row.notes,
    updatedAt: row.updated_at,
  };
}

export function getTodayDateString(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export class DashboardService {
  private readonly settingsService: SettingsService;

  constructor(private readonly manager: DatabaseManager = dbManager) {
    this.settingsService = new SettingsService(manager);
  }

  getSummary(): DashboardSummary {
    const db = this.manager.getDb();
    const todayDate = getTodayDateString();

    const todayRow = db
      .prepare(
        `SELECT id, log_date, study_minutes, dsa_solved_count, focus_score, mood, notes, updated_at
         FROM daily_logs WHERE log_date = ?`
      )
      .get(todayDate) as DailyLogRow | undefined;

    const recentRows = db
      .prepare(
        `SELECT id, log_date, study_minutes, dsa_solved_count, focus_score, mood, notes, updated_at
         FROM daily_logs
         ORDER BY log_date DESC
         LIMIT 7`
      )
      .all() as DailyLogRow[];

    const countTable = (table: string): number => {
      const res = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as {
        count: number;
      };
      return res.count;
    };

    const counts: ModuleTableCounts = {
      dailyLogs: countTable('daily_logs'),
      dsaProblems: countTable('DSAProblems'),
      subjects: countTable('Subjects'),
      subjectTopics: countTable('Topics'),
      revisionItems: countTable('RevisionItems'),
      studySessions: countTable('StudySessions'),
      backups: countTable('backup_history'),
    };

    const lastBackupRow = db
      .prepare(`SELECT created_at FROM backup_history ORDER BY created_at DESC LIMIT 1`)
      .get() as { created_at: string } | undefined;

    return {
      todayDate,
      todayLog: todayRow ? mapDailyLogRow(todayRow) : null,
      recentLogs: recentRows.map(mapDailyLogRow),
      counts,
      settings: this.settingsService.getAll(),
      lastBackupAt: lastBackupRow?.created_at ?? null,
    };
  }

  saveDailyCheckIn(input: DailyCheckInInput): DailyLogRecord {
    const db = this.manager.getDb();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO daily_logs (log_date, study_minutes, dsa_solved_count, focus_score, mood, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(log_date) DO UPDATE SET
         study_minutes = excluded.study_minutes,
         dsa_solved_count = excluded.dsa_solved_count,
         focus_score = excluded.focus_score,
         mood = excluded.mood,
         notes = excluded.notes,
         updated_at = excluded.updated_at`
    ).run(
      input.logDate,
      input.studyMinutes,
      input.dsaSolvedCount,
      input.focusScore,
      input.mood,
      input.notes,
      now,
      now
    );

    const saved = db
      .prepare(
        `SELECT id, log_date, study_minutes, dsa_solved_count, focus_score, mood, notes, updated_at
         FROM daily_logs WHERE log_date = ?`
      )
      .get(input.logDate) as DailyLogRow | undefined;

    if (!saved) {
      throw new Error('Failed to load saved daily check-in.');
    }

    return mapDailyLogRow(saved);
  }
}

export const dashboardService = new DashboardService();
