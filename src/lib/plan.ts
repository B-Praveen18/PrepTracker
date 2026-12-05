import type { LoadStarterPlanResult, PlanCoverageItem } from '../shared/ipc';
import { daysBetween, fmtDate } from './format';

export const PLAN_LENGTHS = [7, 14, 30, 60, 90, 120, 180] as const;

/** One-line summary shown after a plan is built, e.g. "Covers 90/136 DSA problems, ...". */
export function describePlan(r: LoadStarterPlanResult, startDate: string): string {
  const part = (x: PlanCoverageItem, label: string) => `${Math.min(x.total, x.planned + x.done)}/${x.total} ${label}`;
  const c = r.coverage;
  const parts = [
    part(c.dsa, 'DSA problems'),
    part(c.core, 'core CS topics'),
    part(c.language, 'language topics'),
    part(c.systemDesign, 'system design'),
    part(c.sql, 'SQL'),
    part(c.tools, 'tools & SE'),
    part(c.aptitude, 'aptitude'),
    part(c.projects, 'project'),
    part(c.hr, 'HR'),
  ];
  return (
    `Plan ready: ${r.planDays} days, ${fmtDate(startDate)} to ${fmtDate(r.lastPlannedDate)}. Covers ${parts.join(', ')} ` +
    `(including ones you already finished). Completed work was kept.`
  );
}

export type PlanStatus =
  | { kind: 'none' }
  | { kind: 'upcoming'; startDate: string; total: number; inDays: number }
  | { kind: 'active'; startDate: string; total: number; day: number }
  | { kind: 'finished'; startDate: string; total: number; endDate: string };

/** Where today falls in the saved plan window. */
export function planStatus(startDate: string, total: number, today: string): PlanStatus {
  if (!startDate || total <= 0) return { kind: 'none' };
  const day = daysBetween(startDate, today) + 1;
  if (day < 1) return { kind: 'upcoming', startDate, total, inDays: 1 - day };
  if (day > total) return { kind: 'finished', startDate, total, endDate: shiftDays(startDate, total - 1) };
  return { kind: 'active', startDate, total, day };
}

export function shiftDays(s: string, days: number): string {
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
