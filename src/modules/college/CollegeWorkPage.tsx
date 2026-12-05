import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ConfirmButton, Empty, Kpi, KpiGrid, PageHeader, Panel, Pill, btnCls, ghostBtnCls, inputCls, unwrap, type PageProps,
} from '../../components/ui';
import { fmtDate, localToday, shiftDate } from '../../lib/format';
import type { CollegeItem, CollegeKind, CollegeListResult } from '../../shared/ipc';

const KINDS: Array<[CollegeKind, string]> = [
  ['assignment', 'Assignment'], ['lab', 'Lab record'], ['exam', 'Exam / test'],
  ['class-study', 'Class study'], ['project', 'Project'], ['other', 'Other'],
];
const KIND_LABEL = Object.fromEntries(KINDS) as Record<CollegeKind, string>;

const SECTIONS: Array<{ key: CollegeItem['state']; title: string; tone: 'error' | 'warn' | 'info' | 'success' }> = [
  { key: 'overdue', title: 'Overdue', tone: 'error' },
  { key: 'today', title: 'Due today', tone: 'warn' },
  { key: 'upcoming', title: 'Upcoming', tone: 'info' },
  { key: 'done', title: 'Completed', tone: 'success' },
];

export function CollegeWorkPage({ onNotify, onChanged }: PageProps) {
  const [data, setData] = useState<CollegeListResult | null>(null);
  const [form, setForm] = useState({ course: '', title: '', kind: 'assignment' as CollegeKind, dueDate: shiftDate(localToday(), 1) });
  const [filter, setFilter] = useState({ course: '', kind: '' });

  const load = useCallback(async () => {
    const r = await unwrap(window.preptrack.college.list(), onNotify);
    if (r) setData(r);
  }, [onNotify]);
  useEffect(() => { void load(); }, [load]);
  const refresh = async () => { await load(); onChanged(); };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await unwrap(window.preptrack.college.create(form), onNotify)) {
      setForm({ ...form, title: '' });
      await refresh();
    }
  };
  const patch = async (id: number, p: { status?: 'pending' | 'done'; dueDate?: string }) => {
    if (await unwrap(window.preptrack.college.update({ id, ...p }), onNotify)) await refresh();
  };
  const remove = async (id: number) => {
    if (await unwrap(window.preptrack.college.delete(id), onNotify)) await refresh();
  };

  const filtered = useMemo(
    () => (data?.items ?? []).filter((i) => (!filter.course || i.course === filter.course) && (!filter.kind || i.kind === filter.kind)),
    [data, filter]
  );
  const st = data?.stats;

  return (
    <div className="space-y-6">
      <PageHeader title="College Work" subtitle="Assignments, lab records, exams and class study for your semester." />
      <KpiGrid cols={6}>
        <Kpi label="Pending" value={st?.pending ?? 0} />
        <Kpi label="Due today" value={st?.dueToday ?? 0} tone={st?.dueToday ? 'warn' : undefined} />
        <Kpi label="Overdue" value={st?.overdue ?? 0} tone={st?.overdue ? 'error' : undefined} />
        <Kpi label="Next 7 days" value={st?.dueThisWeek ?? 0} />
        <Kpi label="Completed" value={st?.done ?? 0} tone="success" />
        <Kpi label="Courses" value={data?.courses.length ?? 0} />
      </KpiGrid>

      <Panel title="Add college work">
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <input className={`${inputCls} w-44`} placeholder="Course (e.g. Compiler Design)" list="college-courses" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} maxLength={80} />
          <datalist id="college-courses">{data?.courses.map((c) => <option key={c} value={c} />)}</datalist>
          <input className={`${inputCls} min-w-[200px] flex-1`} placeholder="What is it? (e.g. Unit 3 assignment)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} />
          <select className={inputCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as CollegeKind })}>
            {KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <label className="flex items-center gap-1 text-[11px] text-outline">Due <input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></label>
          <button className={btnCls} disabled={!form.course.trim() || !form.title.trim() || !form.dueDate}><Plus className="h-3.5 w-3.5" /> Add</button>
        </form>
      </Panel>

      <div className="flex flex-wrap gap-2">
        <select className={inputCls} value={filter.course} onChange={(e) => setFilter({ ...filter, course: e.target.value })}>
          <option value="">All courses</option>{data?.courses.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className={inputCls} value={filter.kind} onChange={(e) => setFilter({ ...filter, kind: e.target.value })}>
          <option value="">All types</option>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>

      {data && data.items.length === 0 && <Empty>Nothing yet. Add your assignments, lab records and exam dates above, and they will also show on the Study Calendar.</Empty>}
      {SECTIONS.map(({ key, title, tone }) => {
        const rows = filtered.filter((i) => i.state === key);
        if (rows.length === 0) return null;
        return (
          <Panel key={key} title={`${title} (${rows.length})`} right={<Pill tone={tone}>{title}</Pill>}>
            <ul className="divide-y divide-slate-800">
              {rows.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <input type="checkbox" className="h-4 w-4 accent-indigo-400" checked={i.status === 'done'} aria-label="Mark done"
                    onChange={() => void patch(i.id, { status: i.status === 'done' ? 'pending' : 'done' })} />
                  <div className="min-w-0 flex-1">
                    <div className={`truncate text-sm ${i.status === 'done' ? 'text-slate-500 line-through' : 'text-on-surface'}`}>{i.title}</div>
                    <div className="text-[11px] text-outline">{i.course} · {KIND_LABEL[i.kind]}</div>
                  </div>
                  <Pill tone={i.state === 'overdue' ? 'error' : i.state === 'today' ? 'warn' : 'muted'}>
                    {i.state === 'done' ? `Done ${fmtDate(i.completedDate)}` : i.state === 'overdue' ? `${-i.daysLeft}d overdue` : i.state === 'today' ? 'Today' : `${i.daysLeft}d left · ${fmtDate(i.dueDate)}`}
                  </Pill>
                  {i.status === 'pending' && (
                    <button type="button" className={ghostBtnCls} onClick={() => void patch(i.id, { dueDate: shiftDate(i.dueDate < localToday() ? localToday() : i.dueDate, 1) })}>+1 day</button>
                  )}
                  <ConfirmButton className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300" confirmText="Delete?" ariaLabel={`Delete ${i.title}`} onConfirm={() => void remove(i.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </ConfirmButton>
                </li>
              ))}
            </ul>
          </Panel>
        );
      })}
    </div>
  );
}
