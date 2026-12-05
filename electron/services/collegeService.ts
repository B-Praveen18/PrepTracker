import type {
  CollegeItem,
  CollegeListResult,
  CreateCollegeInput,
  UpdateCollegeInput,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { addDays, daysBetween, todayStr } from './dates';

interface Row {
  id: number; course: string; title: string; kind: CollegeItem['kind']; due_date: string;
  status: 'pending' | 'done'; completed_date: string | null; notes: string;
}

export function mapCollege(r: Row, today: string): CollegeItem {
  const daysLeft = daysBetween(today, r.due_date);
  const state: CollegeItem['state'] =
    r.status === 'done' ? 'done' : daysLeft < 0 ? 'overdue' : daysLeft === 0 ? 'today' : 'upcoming';
  return {
    id: r.id, course: r.course, title: r.title, kind: r.kind, dueDate: r.due_date, status: r.status,
    completedDate: r.completed_date, notes: r.notes, state, daysLeft,
  };
}

export class CollegeService {
  constructor(private readonly manager: DatabaseManager = dbManager) {}

  private get(id: number): CollegeItem {
    const r = this.manager.getDb().prepare(`SELECT * FROM CollegeItems WHERE id = ?`).get(id) as Row | undefined;
    if (!r) throw new Error('Item not found.');
    return mapCollege(r, todayStr());
  }

  list(): CollegeListResult {
    const today = todayStr();
    const items = (
      this.manager.getDb().prepare(`SELECT * FROM CollegeItems ORDER BY due_date ASC, id ASC`).all() as Row[]
    ).map((r) => mapCollege(r, today));
    const weekEnd = addDays(today, 7);
    return {
      today,
      items,
      courses: [...new Set(items.map((i) => i.course))].sort(),
      stats: {
        pending: items.filter((i) => i.status === 'pending').length,
        overdue: items.filter((i) => i.state === 'overdue').length,
        dueToday: items.filter((i) => i.state === 'today').length,
        dueThisWeek: items.filter((i) => i.status === 'pending' && i.dueDate >= today && i.dueDate <= weekEnd).length,
        done: items.filter((i) => i.status === 'done').length,
      },
    };
  }

  create(i: CreateCollegeInput): CollegeItem {
    const now = new Date().toISOString();
    const info = this.manager
      .getDb()
      .prepare(
        `INSERT INTO CollegeItems (course, title, kind, due_date, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(i.course, i.title, i.kind ?? 'assignment', i.dueDate, i.notes ?? '', now, now);
    return this.get(Number(info.lastInsertRowid));
  }

  update(i: UpdateCollegeInput): CollegeItem {
    const c = this.get(i.id);
    const status = i.status ?? c.status;
    const completed = status === 'done' ? (c.completedDate ?? todayStr()) : null;
    this.manager
      .getDb()
      .prepare(
        `UPDATE CollegeItems SET course=?, title=?, kind=?, due_date=?, status=?, completed_date=?, notes=?, updated_at=? WHERE id=?`
      )
      .run(i.course ?? c.course, i.title ?? c.title, i.kind ?? c.kind, i.dueDate ?? c.dueDate, status,
        completed, i.notes ?? c.notes, new Date().toISOString(), i.id);
    return this.get(i.id);
  }

  delete(id: number): { deleted: boolean } {
    return { deleted: this.manager.getDb().prepare(`DELETE FROM CollegeItems WHERE id = ?`).run(id).changes > 0 };
  }
}

export const collegeService = new CollegeService();
