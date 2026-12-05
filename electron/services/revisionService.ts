import type {
  CreateRevisionInput,
  RevisionEvent,
  RevisionFilter,
  RevisionItem,
  RevisionListResult,
  RevisionState,
  RevisionStats,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { addDays, daysBetween, todayStr } from './dates';

/** Spaced-revision offsets in days after the original completion (Day 0). */
export const REVISION_OFFSETS = [2, 7, 15, 30] as const;

const NO_REVISION_CATEGORIES = new Set(['Aptitude', 'Placement skills']);
const NO_REVISION_SUBJECTS = new Set(['SQL Practice']);

interface Row {
  id: number;
  source_type: RevisionItem['sourceType'];
  topic_id: number | null;
  dsa_problem_id: number | null;
  title: string;
  subject_name: string;
  group_label: string;
  difficulty: string;
  original_date: string;
  revision_number: number;
  interval_days: number;
  due_date: string;
  status: 'pending' | 'completed';
  completed_date: string | null;
  notes: string;
}

function stateOf(r: Row, today: string): RevisionState {
  if (r.status === 'completed') return 'completed';
  if (r.due_date < today) return 'overdue';
  if (r.due_date === today) return 'due';
  return 'upcoming';
}

export function mapRevision(r: Row, today: string): RevisionItem {
  const state = stateOf(r, today);
  return {
    id: r.id,
    sourceType: r.source_type,
    topicId: r.topic_id,
    dsaProblemId: r.dsa_problem_id,
    title: r.title,
    subjectName: r.subject_name,
    groupLabel: r.group_label,
    difficulty: r.difficulty,
    originalDate: r.original_date,
    revisionNumber: r.revision_number,
    intervalDays: r.interval_days,
    dueDate: r.due_date,
    status: r.status,
    completedDate: r.completed_date,
    notes: r.notes,
    state,
    daysOverdue: state === 'overdue' ? daysBetween(r.due_date, today) : 0,
  };
}

export class RevisionService {
  constructor(private readonly manager: DatabaseManager = dbManager) {}

  private insert(
    f: Omit<Row, 'id' | 'status' | 'completed_date' | 'notes'> & { notes?: string }
  ): number {
    const now = new Date().toISOString();
    const info = this.manager
      .getDb()
      .prepare(
        `INSERT INTO RevisionItems (source_type, topic_id, dsa_problem_id, title, subject_name, group_label,
           difficulty, original_date, revision_number, interval_days, due_date, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        f.source_type, f.topic_id, f.dsa_problem_id, f.title, f.subject_name, f.group_label,
        f.difficulty, f.original_date, f.revision_number, f.interval_days, f.due_date,
        f.notes ?? '', now, now
      );
    const rowId = Number(info.lastInsertRowid);
    this.logEvent(rowId, 'scheduled', `Due ${f.due_date}`);
    return rowId;
  }

  private logEvent(itemId: number, event: string, detail = ''): void {
    const now = new Date().toISOString();
    this.manager
      .getDb()
      .prepare(
        `INSERT INTO RevisionEvents (revision_item_id, event, event_date, detail, created_at) VALUES (?, ?, ?, ?, ?)`
      )
      .run(itemId, event, todayStr(), detail, now);
  }

  /**
   * Creates the Day 2/7/15/30 revisions when a topic is first completed.
   * Idempotent: does nothing if the topic already has revisions. Each revision is independent.
   */
  scheduleForTopic(topicId: number): number {
    const db = this.manager.getDb();
    const exists = db.prepare(`SELECT 1 FROM RevisionItems WHERE topic_id = ? LIMIT 1`).get(topicId);
    if (exists) return 0;
    const t = db
      .prepare(
        `SELECT t.title, t.completed_at, s.name AS subject_name, s.category FROM Topics t
         JOIN Subjects s ON s.id = t.subject_id WHERE t.id = ?`
      )
      .get(topicId) as { title: string; completed_at: string | null; subject_name: string; category: string } | undefined;
    if (!t) return 0;
    // Practice-style subjects (aptitude, SQL drills, projects, HR) are improved by doing, not by
    // spaced recall; scheduling revisions for them would bury the important DSA/core revisions.
    if (NO_REVISION_CATEGORIES.has(t.category) || NO_REVISION_SUBJECTS.has(t.subject_name)) return 0;
    const base = todayStr();
    REVISION_OFFSETS.forEach((off, i) =>
      this.insert({
        source_type: 'topic', topic_id: topicId, dsa_problem_id: null, title: t.title,
        subject_name: t.subject_name, group_label: '', difficulty: '', original_date: base,
        revision_number: i + 1, interval_days: off, due_date: addDays(base, off),
      })
    );
    return REVISION_OFFSETS.length;
  }

  scheduleForProblem(problemId: number): number {
    const db = this.manager.getDb();
    const exists = db.prepare(`SELECT 1 FROM RevisionItems WHERE dsa_problem_id = ? LIMIT 1`).get(problemId);
    if (exists) return 0;
    const p = db
      .prepare(`SELECT title, topic, difficulty FROM DSAProblems WHERE id = ?`)
      .get(problemId) as { title: string; topic: string; difficulty: string } | undefined;
    if (!p) return 0;
    const base = todayStr();
    REVISION_OFFSETS.forEach((off, i) =>
      this.insert({
        source_type: 'dsa', topic_id: null, dsa_problem_id: problemId, title: p.title,
        subject_name: 'DSA', group_label: p.topic, difficulty: p.difficulty, original_date: base,
        revision_number: i + 1, interval_days: off, due_date: addDays(base, off),
      })
    );
    return REVISION_OFFSETS.length;
  }

  private get(id: number): RevisionItem {
    const r = this.manager.getDb().prepare(`SELECT * FROM RevisionItems WHERE id = ?`).get(id) as Row | undefined;
    if (!r) throw new Error('Revision not found.');
    return mapRevision(r, todayStr());
  }

  list(filter: RevisionFilter = {}): RevisionListResult {
    const db = this.manager.getDb();
    const today = todayStr();
    const all = (db.prepare(`SELECT * FROM RevisionItems ORDER BY due_date ASC, id ASC`).all() as Row[]).map(
      (r) => mapRevision(r, today)
    );

    const stats: RevisionStats = {
      totalSources: new Set(all.map((i) => `${i.sourceType}:${i.topicId ?? i.dsaProblemId ?? i.title}`)).size,
      dueToday: all.filter((i) => i.state === 'due').length,
      overdue: all.filter((i) => i.state === 'overdue').length,
      upcoming: all.filter((i) => i.state === 'upcoming').length,
      completed: all.filter((i) => i.state === 'completed').length,
      total: all.length,
      completionPct: all.length ? Math.round((all.filter((i) => i.state === 'completed').length / all.length) * 100) : 0,
    };

    const q = filter.search?.toLowerCase();
    const items = all.filter(
      (i) =>
        (!filter.subject || i.subjectName === filter.subject) &&
        (!filter.topic || i.groupLabel === filter.topic) &&
        (!filter.difficulty || i.difficulty === filter.difficulty) &&
        (!filter.state || i.state === filter.state) &&
        (!filter.dueFrom || i.dueDate >= filter.dueFrom) &&
        (!filter.dueTo || i.dueDate <= filter.dueTo) &&
        (!q || i.title.toLowerCase().includes(q))
    );

    return {
      today,
      items,
      stats,
      subjects: [...new Set(all.map((i) => i.subjectName))].sort(),
      topics: [...new Set(all.map((i) => i.groupLabel).filter(Boolean))].sort(),
    };
  }

  complete(id: number, date?: string): RevisionItem {
    const when = date ?? todayStr();
    this.manager
      .getDb()
      .prepare(`UPDATE RevisionItems SET status = 'completed', completed_date = ?, updated_at = ? WHERE id = ?`)
      .run(when, new Date().toISOString(), id);
    this.logEvent(id, 'completed', `Completed on ${when}`);
    return this.get(id);
  }

  reopen(id: number): RevisionItem {
    this.manager
      .getDb()
      .prepare(`UPDATE RevisionItems SET status = 'pending', completed_date = NULL, updated_at = ? WHERE id = ?`)
      .run(new Date().toISOString(), id);
    this.logEvent(id, 'reopened', 'Marked as pending');
    return this.get(id);
  }

  reschedule(id: number, dueDate: string): RevisionItem {
    const before = this.get(id);
    this.manager
      .getDb()
      .prepare(`UPDATE RevisionItems SET due_date = ?, updated_at = ? WHERE id = ?`)
      .run(dueDate, new Date().toISOString(), id);
    this.logEvent(id, 'rescheduled', `${before.dueDate} → ${dueDate}`);
    return this.get(id);
  }

  setNotes(id: number, notes: string): RevisionItem {
    this.manager
      .getDb()
      .prepare(`UPDATE RevisionItems SET notes = ?, updated_at = ? WHERE id = ?`)
      .run(notes, new Date().toISOString(), id);
    return this.get(id);
  }

  /** Manually adds an extra revision, optionally attached to an existing topic / DSA problem. */
  create(input: CreateRevisionInput): RevisionItem {
    const db = this.manager.getDb();
    let source: RevisionItem['sourceType'] = 'custom';
    let subject = input.subjectName || 'General';
    let group = '';
    let difficulty = '';
    let title = input.title ?? '';
    if (input.dsaProblemId) {
      const p = db
        .prepare(`SELECT title, topic, difficulty FROM DSAProblems WHERE id = ?`)
        .get(input.dsaProblemId) as { title: string; topic: string; difficulty: string } | undefined;
      if (!p) throw new Error('DSA problem not found.');
      source = 'dsa'; subject = 'DSA'; group = p.topic; difficulty = p.difficulty; title = p.title;
    } else if (input.topicId) {
      const t = db
        .prepare(`SELECT t.title, s.name AS subject_name FROM Topics t JOIN Subjects s ON s.id = t.subject_id WHERE t.id = ?`)
        .get(input.topicId) as { title: string; subject_name: string } | undefined;
      if (!t) throw new Error('Topic not found.');
      source = 'topic'; subject = t.subject_name; title = t.title;
    }
    if (!title) throw new Error('Title is required.');
    const maxRow = db
      .prepare(
        `SELECT COALESCE(MAX(revision_number), 0) AS n FROM RevisionItems
         WHERE source_type = ? AND COALESCE(topic_id, 0) = ? AND COALESCE(dsa_problem_id, 0) = ? AND title = ?`
      )
      .get(source, input.topicId ?? 0, input.dsaProblemId ?? 0, title) as { n: number };
    const itemId = this.insert({
      source_type: source, topic_id: input.topicId ?? null, dsa_problem_id: input.dsaProblemId ?? null,
      title, subject_name: subject, group_label: group, difficulty, original_date: todayStr(),
      revision_number: maxRow.n + 1, interval_days: 0, due_date: input.dueDate, notes: input.notes,
    });
    return this.get(itemId);
  }

  history(id: number): RevisionEvent[] {
    return (
      this.manager
        .getDb()
        .prepare(`SELECT id, event, event_date, detail FROM RevisionEvents WHERE revision_item_id = ? ORDER BY id DESC`)
        .all(id) as Array<{ id: number; event: string; event_date: string; detail: string }>
    ).map((e) => ({ id: e.id, event: e.event, eventDate: e.event_date, detail: e.detail }));
  }

  delete(id: number): { deleted: boolean } {
    return { deleted: this.manager.getDb().prepare(`DELETE FROM RevisionItems WHERE id = ?`).run(id).changes > 0 };
  }
}

export const revisionService = new RevisionService();
