import type {
  CompanyListResult,
  CompanyQuestion,
  CompanyRecord,
  CreateCompanyInput,
  CreateCompanyQuestionInput,
  UpdateCompanyInput,
} from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';
import { addDays, daysBetween, todayStr } from './dates';

interface Row {
  id: number; name: string; role: string; company_type: CompanyRecord['companyType']; package_lpa: number | null;
  location: string; apply_link: string; deadline: string | null; next_round_date: string | null;
  status: CompanyRecord['status']; notes: string; question_count: number;
}

const SELECT = `SELECT c.*, (SELECT COUNT(*) FROM CompanyQuestions q WHERE q.company_id = c.id) AS question_count FROM Companies c`;
const IN_PROGRESS = new Set(['online-test', 'interview', 'hr']);

const map = (r: Row, today: string): CompanyRecord => ({
  id: r.id, name: r.name, role: r.role, companyType: r.company_type, packageLpa: r.package_lpa, location: r.location,
  applyLink: r.apply_link, deadline: r.deadline, nextRoundDate: r.next_round_date, status: r.status, notes: r.notes,
  questionCount: r.question_count, daysToDeadline: r.deadline ? daysBetween(today, r.deadline) : null,
});

/** Placement drives: companies, where each application stands, and an interview-question bank per company. */
export class CompanyService {
  constructor(private readonly manager: DatabaseManager = dbManager) {}

  private get(id: number): CompanyRecord {
    const r = this.manager.getDb().prepare(`${SELECT} WHERE c.id = ?`).get(id) as Row | undefined;
    if (!r) throw new Error('Company not found.');
    return map(r, todayStr());
  }

  list(): CompanyListResult {
    const today = todayStr();
    const rows = this.manager
      .getDb()
      .prepare(`${SELECT} ORDER BY CASE WHEN c.deadline IS NULL THEN 1 ELSE 0 END, c.deadline, c.name`)
      .all() as Row[];
    const companies = rows.map((r) => map(r, today));
    const weekEnd = addDays(today, 7);
    return {
      today,
      companies,
      stats: {
        total: companies.length,
        applied: companies.filter((c) => c.status !== 'interested').length,
        inProgress: companies.filter((c) => IN_PROGRESS.has(c.status)).length,
        offers: companies.filter((c) => c.status === 'offer').length,
        rejected: companies.filter((c) => c.status === 'rejected').length,
        deadlinesThisWeek: companies.filter(
          (c) => c.deadline && c.deadline >= today && c.deadline <= weekEnd && (c.status === 'interested' || c.status === 'applied')
        ).length,
      },
    };
  }

  create(i: CreateCompanyInput): CompanyRecord {
    const now = new Date().toISOString();
    const info = this.manager
      .getDb()
      .prepare(
        `INSERT INTO Companies (name, role, company_type, package_lpa, location, apply_link, deadline, next_round_date, status, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(i.name, i.role ?? '', i.companyType ?? 'other', i.packageLpa ?? null, i.location ?? '', i.applyLink ?? '',
        i.deadline ?? null, i.nextRoundDate ?? null, i.status ?? 'interested', i.notes ?? '', now, now);
    return this.get(Number(info.lastInsertRowid));
  }

  update(i: UpdateCompanyInput): CompanyRecord {
    const c = this.get(i.id);
    const pick = <K extends keyof UpdateCompanyInput>(k: K, cur: unknown) => (i[k] === undefined ? cur : i[k]);
    this.manager
      .getDb()
      .prepare(
        `UPDATE Companies SET name=?, role=?, company_type=?, package_lpa=?, location=?, apply_link=?, deadline=?,
           next_round_date=?, status=?, notes=?, updated_at=? WHERE id=?`
      )
      .run(
        pick('name', c.name), pick('role', c.role), pick('companyType', c.companyType), pick('packageLpa', c.packageLpa),
        pick('location', c.location), pick('applyLink', c.applyLink), pick('deadline', c.deadline),
        pick('nextRoundDate', c.nextRoundDate), pick('status', c.status), pick('notes', c.notes),
        new Date().toISOString(), i.id
      );
    return this.get(i.id);
  }

  delete(id: number): { deleted: boolean } {
    return { deleted: this.manager.getDb().prepare(`DELETE FROM Companies WHERE id = ?`).run(id).changes > 0 };
  }

  listQuestions(companyId: number): CompanyQuestion[] {
    return (
      this.manager
        .getDb()
        .prepare(`SELECT * FROM CompanyQuestions WHERE company_id = ? ORDER BY id`)
        .all(companyId) as Array<{ id: number; company_id: number; round: string; question: string; answer_notes: string; created_at: string }>
    ).map((q) => ({ id: q.id, companyId: q.company_id, round: q.round, question: q.question, answerNotes: q.answer_notes, createdAt: q.created_at }));
  }

  addQuestion(i: CreateCompanyQuestionInput): CompanyQuestion {
    this.get(i.companyId); // throws if the company does not exist
    const info = this.manager
      .getDb()
      .prepare(`INSERT INTO CompanyQuestions (company_id, round, question, answer_notes, created_at) VALUES (?, ?, ?, ?, ?)`)
      .run(i.companyId, i.round, i.question, i.answerNotes ?? '', new Date().toISOString());
    return this.listQuestions(i.companyId).find((q) => q.id === Number(info.lastInsertRowid))!;
  }

  deleteQuestion(id: number): { deleted: boolean } {
    return { deleted: this.manager.getDb().prepare(`DELETE FROM CompanyQuestions WHERE id = ?`).run(id).changes > 0 };
  }
}

export const companyService = new CompanyService();
