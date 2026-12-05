import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  Bar, Empty, Kpi, KpiGrid, PageHeader, Panel, Pill, btnCls, ghostBtnCls, inputCls, unwrap, type PageProps,
} from '../../components/ui';
import { fmtDate, fmtDateLong, fmtMinutes, localToday, shiftDate } from '../../lib/format';
import type { CalendarDay, CalendarDayDetail, CalendarMonthResult } from '../../shared/ipc';

type Layer = 'study' | 'tasks' | 'dsa' | 'revisions' | 'college' | 'companies';
const LAYERS: Array<[Layer, string]> = [['study', 'Study time'], ['tasks', 'Tasks'], ['dsa', 'DSA'], ['revisions', 'Revisions'], ['college', 'College'], ['companies', 'Companies']];
const DOT: Record<CalendarDay['state'], string> = { completed: 'bg-emerald-400', partial: 'bg-amber-400', missed: 'bg-rose-400', none: 'bg-transparent' };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function StudyCalendarPage({ onNotify, onChanged }: PageProps) {
  const now = new Date();
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [view, setView] = useState<'month' | 'week'>('month');
  const [layers, setLayers] = useState<Set<Layer>>(new Set(['study', 'tasks', 'dsa', 'revisions', 'college', 'companies']));
  const [selected, setSelected] = useState(localToday());
  const [month, setMonth] = useState<CalendarMonthResult | null>(null);
  const [detail, setDetail] = useState<CalendarDayDetail | null>(null);
  const [planTitle, setPlanTitle] = useState('');

  const loadMonth = useCallback(async () => {
    const r = await unwrap(window.preptrack.calendar.getMonth(ym), onNotify);
    if (r) setMonth(r);
  }, [ym, onNotify]);
  const loadDetail = useCallback(async () => {
    const r = await unwrap(window.preptrack.calendar.getDay(selected), onNotify);
    if (r) setDetail(r);
  }, [selected, onNotify]);
  useEffect(() => { void loadMonth(); }, [loadMonth]);
  useEffect(() => { void loadDetail(); }, [loadDetail]);

  const refresh = async () => { await Promise.all([loadMonth(), loadDetail()]); onChanged(); };

  const go = (delta: number) => {
    const d = new Date(ym.year, ym.month - 1 + delta, 1);
    setYm({ year: d.getFullYear(), month: d.getMonth() + 1 });
  };
  const toggle = (l: Layer) => {
    const next = new Set(layers);
    if (next.has(l)) next.delete(l); else next.add(l);
    setLayers(next);
  };

  const cells = useMemo(() => {
    if (!month) return [];
    const lead = (new Date(ym.year, ym.month - 1, 1).getDay() + 6) % 7;
    const all: Array<CalendarDay | null> = [...Array<null>(lead).fill(null), ...month.days];
    if (view === 'month') return all;
    const week = month.days.findIndex((d) => d.date === selected);
    const idx = week < 0 ? 0 : week + lead;
    const start = idx - (idx % 7);
    return all.slice(start, start + 7);
  }, [month, view, selected, ym]);

  const plan = async (e: FormEvent) => {
    e.preventDefault();
    if (await unwrap(window.preptrack.daily.createTask({ taskDate: selected, title: planTitle }), onNotify)) {
      setPlanTitle('');
      await refresh();
    }
  };
  const moveTask = async (id: number, to: string) => {
    if (await unwrap(window.preptrack.daily.updateTask({ id, taskDate: to }), onNotify)) await refresh();
  };

  const s = month?.stats;
  const goalPct = s && s.monthGoalMinutes ? Math.round((s.totalMinutes / s.monthGoalMinutes) * 100) : 0;
  const title = new Date(ym.year, ym.month - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const today = month?.today ?? localToday();

  return (
    <div className="space-y-6">
      <PageHeader title="Study Calendar" subtitle="Everything here is read from your trackers. Nothing is stored twice." />
      <KpiGrid cols={6}>
        <Kpi label="Study days" value={s?.studyDays ?? 0} />
        <Kpi label="Study hours" value={fmtMinutes(s?.totalMinutes ?? 0)} />
        <Kpi label="Avg / study day" value={fmtMinutes(s?.avgMinutes ?? 0)} />
        <Kpi label="Sessions" value={s?.completedSessions ?? 0} />
        <Kpi label="Streak" value={`${s?.streak ?? 0}d`} tone="success" />
        <article className="rounded-xl border border-outline-variant bg-surface-low p-4">
          <div className="text-xs font-medium text-on-surface-variant">Monthly goal</div>
          <div className="mt-1 font-display text-[28px] font-semibold leading-9">{goalPct}%</div>
          <Bar pct={goalPct} tone={goalPct >= 100 ? 'success' : 'primary'} />
        </article>
      </KpiGrid>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Panel>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button type="button" className={ghostBtnCls} onClick={() => go(-1)} aria-label="Previous month"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <h2 className="min-w-[150px] text-center text-base font-semibold">{title}</h2>
              <button type="button" className={ghostBtnCls} onClick={() => go(1)} aria-label="Next month"><ChevronRight className="h-3.5 w-3.5" /></button>
              <button type="button" className={ghostBtnCls} onClick={() => { setYm({ year: now.getFullYear(), month: now.getMonth() + 1 }); setSelected(localToday()); }}>Today</button>
            </div>
            <div className="flex items-center gap-1 text-xs">
              {(['month', 'week'] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} className={`rounded-full border px-2.5 py-1 capitalize ${view === v ? 'border-indigo-400/60 bg-indigo-500/10 text-indigo-200' : 'border-slate-800 text-slate-400'}`}>{v}</button>
              ))}
            </div>
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] text-outline">
            Show:
            {LAYERS.map(([l, label]) => (
              <button key={l} type="button" onClick={() => toggle(l)} className={`rounded-full border px-2 py-0.5 ${layers.has(l) ? 'border-indigo-400/50 text-indigo-200' : 'border-slate-800 text-slate-500'}`}>{label}</button>
            ))}
            <span className="ml-auto flex items-center gap-3">
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-400" />complete</span>
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-400" />partial</span>
              <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rose-400" />missed</span>
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-outline">{WEEKDAYS.map((w) => <div key={w}>{w}</div>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((c, i) =>
              c === null ? <div key={`b${i}`} /> : (
                <button key={c.date} type="button" onClick={() => setSelected(c.date)}
                  className={`flex min-h-[78px] flex-col rounded-lg border p-1.5 text-left transition ${c.date === selected ? 'border-indigo-400 bg-indigo-500/10' : 'border-slate-800 hover:border-slate-600'} ${c.date === today ? 'ring-1 ring-indigo-400/50' : ''}`}>
                  <span className="flex items-center justify-between">
                    <span className={`text-xs ${c.date === today ? 'font-bold text-primary' : 'text-on-surface'}`}>{Number(c.date.slice(8))}</span>
                    <i className={`h-2 w-2 rounded-full ${DOT[c.state]}`} />
                  </span>
                  <span className="mt-auto space-y-0.5 text-[10px] leading-tight text-on-surface-variant">
                    {layers.has('study') && c.minutes > 0 && <span className="block font-mono">{fmtMinutes(c.minutes)}</span>}
                    {layers.has('tasks') && c.tasksTotal > 0 && <span className="block">☑ {c.tasksDone}/{c.tasksTotal}</span>}
                    {layers.has('dsa') && c.dsaSolved > 0 && <span className="block text-emerald-300">{c.dsaSolved} DSA</span>}
                    {layers.has('revisions') && c.revisionsDue > 0 && <span className="block text-amber-300">↻ {c.revisionsDone}/{c.revisionsDue}</span>}
                    {layers.has('college') && c.collegeDue > 0 && <span className="block text-sky-300">🎓 {c.collegeDue} due</span>}
                    {layers.has('companies') && c.companyEvents > 0 && <span className="block text-primary">🏢 {c.companyEvents}</span>}
                  </span>
                </button>
              )
            )}
          </div>
        </Panel>

        <aside className="space-y-5">
          <Panel title={fmtDateLong(selected)} right={selected > today ? <Pill tone="info">Planned</Pill> : <Pill tone="muted">History</Pill>}>
            {!detail ? null : (
              <div className="space-y-4 text-xs">
                <div className="text-on-surface-variant">Total study time: <span className="font-mono text-on-surface">{fmtMinutes(detail.totalMinutes)}</span></div>
                <section>
                  <h3 className="mb-1 font-medium text-on-surface">Study sessions</h3>
                  {detail.sessions.length === 0 ? <p className="text-outline">None logged.</p> : detail.sessions.map((x) => (
                    <div key={x.id} className="flex justify-between py-0.5"><span>{x.title}<span className="text-outline"> · {x.subjectName ?? 'No subject'}</span></span><span className="font-mono">{fmtMinutes(x.durationMinutes)}</span></div>
                  ))}
                </section>
                <section>
                  <h3 className="mb-1 font-medium text-on-surface">Tasks <span className="text-outline">({selected > today ? 'planned' : 'completed vs pending'})</span></h3>
                  {detail.tasks.length === 0 ? <p className="text-outline">No tasks.</p> : detail.tasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-2 py-0.5">
                      <span className={t.status === 'completed' ? 'text-emerald-300' : 'text-on-surface'}>{t.status === 'completed' ? '✓' : '○'} {t.title}</span>
                      {(t.status === 'pending' || t.status === 'in_progress') && (
                        <button type="button" title="Reschedule to the next day" className="rounded p-1 text-on-surface-variant hover:bg-slate-800" onClick={() => void moveTask(t.id, shiftDate(t.taskDate, 1))}><CalendarClock className="h-3.5 w-3.5" /></button>
                      )}
                    </div>
                  ))}
                  <form onSubmit={plan} className="mt-2 flex gap-2">
                    <input className={`${inputCls} min-w-0 flex-1`} placeholder="Plan a session / task" value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} maxLength={200} />
                    <button className={btnCls} disabled={!planTitle.trim()} aria-label="Add planned task"><Plus className="h-3.5 w-3.5" /></button>
                  </form>
                </section>
                <section>
                  <h3 className="mb-1 font-medium text-on-surface">DSA solved</h3>
                  {detail.dsaSolved.length === 0 ? <p className="text-outline">None.</p> : detail.dsaSolved.map((p) => <div key={p.id} className="py-0.5">{p.title} <span className="text-outline">· {p.topic} · {p.difficulty}</span></div>)}
                </section>
                <section>
                  <h3 className="mb-1 font-medium text-on-surface">Revisions</h3>
                  {detail.revisionsDue.length === 0 ? <p className="text-outline">None.</p> : detail.revisionsDue.map((r) => (
                    <div key={r.id} className="py-0.5">{r.status === 'completed' ? '✓' : '↻'} {r.title} <span className="text-outline">· Day {r.intervalDays || '+'}</span></div>
                  ))}
                </section>
                <section>
                  <h3 className="mb-1 font-medium text-on-surface">College work</h3>
                  {detail.college.length === 0 ? <p className="text-outline">None.</p> : detail.college.map((c) => (
                    <div key={c.id} className="py-0.5">{c.status === 'done' ? '✓' : '🎓'} {c.title} <span className="text-outline">· {c.course}</span></div>
                  ))}
                </section>
                {detail.companies.length > 0 && (
                  <section>
                    <h3 className="mb-1 font-medium text-on-surface">Companies</h3>
                    {detail.companies.map((c) => (
                      <div key={`${c.id}-${c.event}`} className="py-0.5">🏢 {c.name} <span className="text-outline">· {c.event === 'deadline' ? 'application deadline' : 'next round'}</span></div>
                    ))}
                  </section>
                )}
                {detail.logNotes && <section><h3 className="mb-1 font-medium text-on-surface">Notes</h3><p className="text-on-surface-variant">{detail.logNotes}</p></section>}
              </div>
            )}
          </Panel>

          <Panel title="Upcoming">
            {!month || (month.upcoming.tasks.length === 0 && month.upcoming.revisions.length === 0) ? <Empty>Nothing scheduled.</Empty> : (
              <div className="space-y-3 text-xs">
                {month.upcoming.revisions.slice(0, 6).map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">↻ {r.title} <span className="text-outline">· Day {r.intervalDays || '+'}</span></span>
                    <Pill tone={r.state === 'overdue' ? 'error' : r.state === 'due' ? 'warn' : 'muted'}>{r.state === 'overdue' ? `${r.daysOverdue}d late` : fmtDate(r.dueDate)}</Pill>
                  </div>
                ))}
                {month.upcoming.tasks.slice(0, 5).map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2"><span className="truncate">○ {t.title}</span><Pill>{fmtDate(t.taskDate)}</Pill></div>
                ))}
              </div>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
