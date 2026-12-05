import type {
  CreateDsaInput,
  DsaFilter,
  DsaListResult,
  DsaProblemRecord,
  UpdateDsaInput,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { todayStr } from './dates';
import { RevisionService } from './revisionService';
import { completeLinkedTasks } from './taskLinks';

interface Row {
  id: number; title: string; platform: string; topic: string; pattern: string;
  difficulty: DsaProblemRecord['difficulty']; status: DsaProblemRecord['status'];
  reference_link: string; notes: string; solved_at: string | null; created_at: string; updated_at: string;
}

const map = (r: Row): DsaProblemRecord => ({
  id: r.id, title: r.title, platform: r.platform, topic: r.topic, pattern: r.pattern,
  difficulty: r.difficulty, status: r.status, referenceLink: r.reference_link, notes: r.notes,
  solvedAt: r.solved_at, createdAt: r.created_at, updatedAt: r.updated_at,
});

export class DsaService {
  private readonly revisions: RevisionService;
  constructor(private readonly manager: DatabaseManager = dbManager) {
    this.revisions = new RevisionService(manager);
  }

  list(filter: DsaFilter = {}): DsaListResult {
    const db = this.manager.getDb();
    const all = (db.prepare(`SELECT * FROM DSAProblems ORDER BY id DESC`).all() as Row[]).map(map);
    const q = filter.search?.toLowerCase();
    const problems = all.filter(
      (p) =>
        (!filter.topic || p.topic === filter.topic) &&
        (!filter.difficulty || p.difficulty === filter.difficulty) &&
        (!filter.status || p.status === filter.status) &&
        (!q || p.title.toLowerCase().includes(q) || p.pattern.toLowerCase().includes(q))
    );
    const n = (f: (p: DsaProblemRecord) => boolean) => all.filter(f).length;
    return {
      problems,
      topics: [...new Set(all.map((p) => p.topic))].sort(),
      stats: {
        total: all.length,
        solved: n((p) => p.status === 'solved'),
        attempted: n((p) => p.status === 'attempted'),
        todo: n((p) => p.status === 'todo'),
        revisit: n((p) => p.status === 'revisit'),
        easy: n((p) => p.difficulty === 'Easy'),
        medium: n((p) => p.difficulty === 'Medium'),
        hard: n((p) => p.difficulty === 'Hard'),
        easySolved: n((p) => p.difficulty === 'Easy' && p.status === 'solved'),
        mediumSolved: n((p) => p.difficulty === 'Medium' && p.status === 'solved'),
        hardSolved: n((p) => p.difficulty === 'Hard' && p.status === 'solved'),
      },
      topicStats: [...new Set(all.map((p) => p.topic))].sort().map((topic) => ({
        topic,
        total: n((p) => p.topic === topic),
        solved: n((p) => p.topic === topic && p.status === 'solved'),
      })),
    };
  }

  private get(id: number): DsaProblemRecord {
    const r = this.manager.getDb().prepare(`SELECT * FROM DSAProblems WHERE id = ?`).get(id) as Row | undefined;
    if (!r) throw new Error('Problem not found.');
    return map(r);
  }

  create(input: CreateDsaInput): DsaProblemRecord {
    const now = new Date().toISOString();
    const status = input.status ?? 'todo';
    const info = this.manager
      .getDb()
      .prepare(
        `INSERT INTO DSAProblems (title, platform, topic, pattern, difficulty, status, reference_link, notes, solved_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.title, input.platform || 'LeetCode', input.topic, input.pattern ?? '', input.difficulty, status,
        input.referenceLink ?? '', input.notes ?? '', status === 'solved' ? todayStr() : null, now, now
      );
    const id = Number(info.lastInsertRowid);
    if (status === 'solved') this.revisions.scheduleForProblem(id);
    return this.get(id);
  }

  update(input: UpdateDsaInput): DsaProblemRecord {
    const cur = this.get(input.id);
    const status = input.status ?? cur.status;
    const solvedAt = status === 'solved' ? (cur.solvedAt ?? todayStr()) : null;
    this.manager
      .getDb()
      .prepare(
        `UPDATE DSAProblems SET title=?, platform=?, topic=?, pattern=?, difficulty=?, status=?, reference_link=?,
           notes=?, solved_at=?, updated_at=? WHERE id=?`
      )
      .run(
        input.title ?? cur.title, input.platform ?? cur.platform, input.topic ?? cur.topic,
        input.pattern ?? cur.pattern, input.difficulty ?? cur.difficulty, status,
        input.referenceLink ?? cur.referenceLink, input.notes ?? cur.notes, solvedAt,
        new Date().toISOString(), input.id
      );
    if (status === 'solved') {
      // Solving creates the Day 2/7/15/30 revisions once; later status changes never touch them.
      this.revisions.scheduleForProblem(input.id);
      // Tick the matching planned task(s) in the Daily Tracker so the two views agree.
      if (cur.status !== 'solved') completeLinkedTasks(this.manager, 'dsa_problem_id', input.id);
    }
    return this.get(input.id);
  }

  delete(id: number): { deleted: boolean } {
    return { deleted: this.manager.getDb().prepare(`DELETE FROM DSAProblems WHERE id = ?`).run(id).changes > 0 };
  }
}

export const dsaService = new DsaService();
