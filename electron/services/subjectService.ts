import type {
  CreateSubjectInput,
  CreateTopicInput,
  SubjectRecord,
  TopicRecord,
  UpdateSubjectInput,
  UpdateTopicInput,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { RevisionService } from './revisionService';
import { completeLinkedTasks } from './taskLinks';

interface SubjectRow {
  id: number;
  name: string;
  category: string;
  description: string;
  confidence_level: number;
  is_test_record: number;
  topic_count: number;
  completed_topic_count: number;
  created_at: string;
  updated_at: string;
}

interface TopicRow {
  id: number;
  subject_id: number;
  title: string;
  status: TopicRecord['status'];
  priority: TopicRecord['priority'];
  notes: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

function mapTopicRow(r: TopicRow): TopicRecord {
  return {
    id: r.id,
    subjectId: r.subject_id,
    title: r.title,
    status: r.status,
    priority: r.priority,
    notes: r.notes,
    completedAt: r.completed_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapSubjectRow(row: SubjectRow): SubjectRecord {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    confidenceLevel: row.confidence_level,
    isTestRecord: row.is_test_record === 1,
    topicCount: row.topic_count,
    completedTopicCount: row.completed_topic_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SubjectService {
  private readonly revisions: RevisionService;

  constructor(private readonly manager: DatabaseManager = dbManager) {
    this.revisions = new RevisionService(manager);
  }

  list(): SubjectRecord[] {
    const db = this.manager.getDb();
    const rows = db
      .prepare(
        `SELECT s.id, s.name, s.category, s.description, s.confidence_level, s.is_test_record,
                s.created_at, s.updated_at,
                (SELECT COUNT(*) FROM Topics t WHERE t.subject_id = s.id) AS topic_count,
                (SELECT COUNT(*) FROM Topics t WHERE t.subject_id = s.id AND t.status = 'completed') AS completed_topic_count
         FROM Subjects s
         ORDER BY s.created_at DESC, s.id DESC`
      )
      .all() as SubjectRow[];
    return rows.map(mapSubjectRow);
  }

  create(input: CreateSubjectInput): SubjectRecord {
    const db = this.manager.getDb();
    const now = new Date().toISOString();

    const info = db
      .prepare(
        `INSERT INTO Subjects (name, category, description, confidence_level, is_test_record, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.name,
        input.category,
        input.description ?? '',
        input.confidenceLevel ?? 3,
        input.isTestRecord ? 1 : 0,
        now,
        now
      );

    const created = db
      .prepare(
        `SELECT s.id, s.name, s.category, s.description, s.confidence_level, s.is_test_record,
                s.created_at, s.updated_at,
                (SELECT COUNT(*) FROM Topics t WHERE t.subject_id = s.id) AS topic_count,
                (SELECT COUNT(*) FROM Topics t WHERE t.subject_id = s.id AND t.status = 'completed') AS completed_topic_count
         FROM Subjects s WHERE s.id = ?`
      )
      .get(info.lastInsertRowid) as SubjectRow | undefined;

    if (!created) {
      throw new Error('Failed to load newly inserted subject.');
    }

    return mapSubjectRow(created);
  }

  private getSubject(id: number): SubjectRecord {
    const row = this.manager
      .getDb()
      .prepare(`SELECT s.id, s.name, s.category, s.description, s.confidence_level, s.is_test_record,
                s.created_at, s.updated_at,
                (SELECT COUNT(*) FROM Topics t WHERE t.subject_id = s.id) AS topic_count,
                (SELECT COUNT(*) FROM Topics t WHERE t.subject_id = s.id AND t.status = 'completed') AS completed_topic_count
         FROM Subjects s WHERE s.id = ?`)
      .get(id) as SubjectRow | undefined;
    if (!row) throw new Error('Subject not found.');
    return mapSubjectRow(row);
  }

  update(input: UpdateSubjectInput): SubjectRecord {
    const db = this.manager.getDb();
    const current = this.getSubject(input.id);
    db.prepare(
      `UPDATE Subjects SET name = ?, category = ?, description = ?, confidence_level = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      input.name ?? current.name,
      input.category ?? current.category,
      input.description ?? current.description,
      input.confidenceLevel ?? current.confidenceLevel,
      new Date().toISOString(),
      input.id
    );
    return this.getSubject(input.id);
  }

  listTopics(subjectId: number): TopicRecord[] {
    const rows = this.manager
      .getDb()
      .prepare(`SELECT * FROM Topics WHERE subject_id = ? ORDER BY id ASC`)
      .all(subjectId) as TopicRow[];
    return rows.map(mapTopicRow);
  }

  private getTopic(id: number): TopicRecord {
    const row = this.manager.getDb().prepare(`SELECT * FROM Topics WHERE id = ?`).get(id) as
      | TopicRow
      | undefined;
    if (!row) throw new Error('Topic not found.');
    return mapTopicRow(row);
  }

  createTopic(input: CreateTopicInput): TopicRecord {
    const now = new Date().toISOString();
    const info = this.manager
      .getDb()
      .prepare(
        `INSERT INTO Topics (subject_id, title, priority, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(input.subjectId, input.title, input.priority ?? 'medium', input.notes ?? '', now, now);
    return this.getTopic(Number(info.lastInsertRowid));
  }

  updateTopic(input: UpdateTopicInput): TopicRecord {
    const cur = this.getTopic(input.id);
    const now = new Date().toISOString();
    const status = input.status ?? cur.status;
    // completed_at is set when a topic first becomes completed and cleared if reopened.
    const completedAt =
      status === 'completed' ? (cur.status === 'completed' ? cur.completedAt : now) : null;
    this.manager
      .getDb()
      .prepare(
        `UPDATE Topics SET title = ?, status = ?, priority = ?, notes = ?, completed_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        input.title ?? cur.title,
        status,
        input.priority ?? cur.priority,
        input.notes ?? cur.notes,
        completedAt,
        now,
        input.id
      );
    if (status === 'completed') {
      // Completing a topic creates its Day 2/7/15/30 revisions once; they stay independent afterwards.
      this.revisions.scheduleForTopic(input.id);
      // Tick the matching planned task(s) in the Daily Tracker so the two views agree.
      if (cur.status !== 'completed') completeLinkedTasks(this.manager, 'topic_id', input.id);
    }
    return this.getTopic(input.id);
  }

  deleteTopic(id: number): { deleted: boolean } {
    const result = this.manager.getDb().prepare(`DELETE FROM Topics WHERE id = ?`).run(id);
    return { deleted: result.changes > 0 };
  }

  delete(id: number): { deleted: boolean } {
    const db = this.manager.getDb();
    const result = db.prepare(`DELETE FROM Subjects WHERE id = ?`).run(id);
    return { deleted: result.changes > 0 };
  }

  clearTestRecords(): { deletedCount: number } {
    const db = this.manager.getDb();
    const result = db.prepare(`DELETE FROM Subjects WHERE is_test_record = 1`).run();
    return { deletedCount: result.changes };
  }
}

export const subjectService = new SubjectService();
