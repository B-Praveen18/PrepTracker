import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarClock, Check, ChevronLeft, ChevronRight, ListPlus, Plus, SkipForward, Trash2 } from 'lucide-react';
import {
  Bar, ConfirmButton, Empty, Kpi, KpiGrid, PageHeader, Panel, Pill, btnCls, ghostBtnCls, inputCls, unwrap, type PageProps,
} from '../../components/ui';
import { fmtDateLong, fmtMinutes, localToday, shiftDate } from '../../lib/format';
import { PLAN_LENGTHS, describePlan } from '../../lib/plan';
import type { DailyDayResult, DailyTaskRecord, TaskStatus, TopicPriority } from '../../shared/ipc';

const PRIORITY_TONE = { high: 'error', medium: 'warn', low: 'muted' } as const;

export function DailyTrackerPage({ onNotify, onChanged }: PageProps) {
  const [date, setDate] = useState(localToday());
  const [day, setDay] = useState<DailyDayResult | null>(null);
  const [task, setTask] = useState({ title: '', priority: 'medium' as TopicPriority, estimatedMinutes: 30, subjectId: '' });
  const [planDays, setPlanDays] = useState(90);
  const [planStart, setPlanStart] = useState(localToday());
  const [sess, setSess] = useState({ title: '', durationMinutes: 45, subjectId: '', focusScore: 4, module: 'study' });

  const load = useCallback(async () => {
    const res = await unwrap(window.preptrack.daily.getDay(date), onNotify);
    if (res) setDay(res);
  }, [date, onNotify]);
  useEffect(() => { void load(); }, [load]);
  const refresh = async () => { await load(); onChanged(); };

  const addTask = async (e: FormEvent) => {
    e.preventDefault();
    const r = await unwrap(window.preptrack.daily.createTask({
      taskDate: date, title: task.title, priority: task.priority, estimatedMinutes: task.estimatedMinutes,
      subjectId: task.subjectId ? Number(task.subjectId) : null,
    }), onNotify);
    if (r) { setTask({ ...task, title: '' }); await refresh(); }
  };

  const setStatus = async (t: DailyTaskRecord, status: TaskStatus) => {
    if (await unwrap(window.preptrack.daily.updateTask({ id: t.id, status }), onNotify)) await refresh();
  };
  const moveTask = async (t: DailyTaskRecord, to: string) => {
    if (await unwrap(window.preptrack.daily.updateTask({ id: t.id, taskDate: to }), onNotify)) {
      onNotify('success', `Moved "${t.title}" to ${to}.`);
      await refresh();
    }
  };
  const delTask = async (t: DailyTaskRecord) => { if (await unwrap(window.preptrack.daily.deleteTask(t.id), onNotify)) await refresh(); };

  const addSession = async (e: FormEvent) => {
    e.preventDefault();
    const r = await unwrap(window.preptrack.daily.createSession({
      sessionDate: date, title: sess.title, durationMinutes: sess.durationMinutes,
      subjectId: sess.subjectId ? Number(sess.subjectId) : null, focusScore: sess.focusScore, module: sess.module,
    }), onNotify);
    if (r) { setSess({ ...sess, title: '' }); await refresh(); }
  };
  const loadPlan = async () => {
    const r = await unwrap(window.preptrack.plan.loadStarter({ days: planDays, startDate: planStart }), onNotify);
    if (r) {
      onNotify('success', describePlan(r, planStart));
      setDate(planStart < localToday() ? localToday() : planStart);
      await refresh();
    }
  };

  const delSession = async (id: number) => { if (await unwrap(window.preptrack.daily.deleteSession(id), onNotify)) await refresh(); };

  const done = day?.tasks.filter((t) => t.status === 'completed').length ?? 0;
  const total = day?.tasks.filter((t) => t.status !== 'skipped').length ?? 0;
  const goalPct = day && day.goalMinutes ? Math.round((day.totalMinutes / day.goalMinutes) * 100) : 0;
  const isToday = date === localToday();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Tracker"
        subtitle={day?.plan ? `${fmtDateLong(date)} · Plan day ${day.plan.day} of ${day.plan.total}` : fmtDateLong(date)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1 text-[11px] text-outline">
              Start on
              <input type="date" className={inputCls} value={planStart} onChange={(e) => e.target.value && setPlanStart(e.target.value)} aria-label="Plan start date" />
            </label>
            <select className={inputCls} value={planDays} onChange={(e) => setPlanDays(Number(e.target.value))} aria-label="Plan length">
              {PLAN_LENGTHS.map((n) => <option key={n} value={n}>{n} days</option>)}
            </select>
            <ConfirmButton className={btnCls} confirmText={`Click again: start ${planDays}-day plan`} onConfirm={() => void loadPlan()}><ListPlus className="h-3.5 w-3.5" /> Load starter plan</ConfirmButton>
            <button type="button" className={ghostBtnCls} onClick={() => setDate(shiftDate(date, -1))} aria-label="Previous day"><ChevronLeft className="h-3.5 w-3.5" /></button>
            <button type="button" className={ghostBtnCls} disabled={isToday} onClick={() => setDate(localToday())}>Today</button>
            <button type="button" className={ghostBtnCls} onClick={() => setDate(shiftDate(date, 1))} aria-label="Next day"><ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
        }
      />
      <KpiGrid cols={4}>
        <article className="rounded-xl border border-outline-variant bg-surface-low p-4">
          <div className="text-xs font-medium text-on-surface-variant">Study time</div>
          <div className="mt-1 font-display text-[28px] font-semibold leading-9">{fmtMinutes(day?.totalMinutes ?? 0)}</div>
          <div className="mb-1 text-[11px] text-outline">Goal {fmtMinutes(day?.goalMinutes ?? 0)} · {goalPct}%</div>
          <Bar pct={goalPct} tone={goalPct >= 100 ? 'success' : 'primary'} />
        </article>
        <Kpi label="Tasks done" value={`${done}/${total}`} tone={total > 0 && done === total ? 'success' : undefined} />
        <Kpi label="DSA solved" value={day?.dsaSolvedToday ?? 0} />
        <Kpi label="Streak" value={`${day?.streak ?? 0} ${day?.streak === 1 ? 'day' : 'days'}`} hint={day?.revisionsDueToday ? `${day.revisionsDueToday} revisions due` : undefined} tone="success" />
      </KpiGrid>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Tasks">
          <form onSubmit={addTask} className="mb-3 flex flex-wrap gap-2">
            <input className={`${inputCls} min-w-[160px] flex-1`} placeholder="Add a task" value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} maxLength={200} />
            <select className={inputCls} value={task.priority} onChange={(e) => setTask({ ...task, priority: e.target.value as TopicPriority })}>
              <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
            </select>
            <input type="number" min={0} max={1440} className={`${inputCls} w-20`} title="Estimated minutes" value={task.estimatedMinutes} onChange={(e) => setTask({ ...task, estimatedMinutes: Number(e.target.value) })} />
            <select className={inputCls} value={task.subjectId} onChange={(e) => setTask({ ...task, subjectId: e.target.value })}>
              <option value="">No subject</option>{day?.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <button className={btnCls} disabled={!task.title.trim()}><Plus className="h-3.5 w-3.5" /> Add</button>
          </form>
          {!day || day.tasks.length === 0 ? <Empty>No tasks planned for this day. Use “Load starter plan” above for a daily DSA + core CS + aptitude routine.</Empty> : (
            <ul className="divide-y divide-slate-800">
              {day.tasks.map((t) => (
                <li key={t.id} className="flex items-center gap-2 py-2">
                  <button type="button" aria-label="Toggle complete" onClick={() => void setStatus(t, t.status === 'completed' ? 'pending' : 'completed')}
                    className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${t.status === 'completed' ? 'border-success bg-success text-white' : 'border-slate-600 hover:border-success'}`}>
                    {t.status === 'completed' && <Check className="h-3 w-3" strokeWidth={3.5} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className={`truncate text-sm ${t.status === 'completed' || t.status === 'skipped' ? 'text-slate-500 line-through' : 'text-on-surface'}`}>{t.title}</div>
                    <div className="text-[11px] text-outline">{fmtMinutes(t.estimatedMinutes)} planned{t.status === 'skipped' ? ' · skipped' : ''}</div>
                  </div>
                  <Pill tone={PRIORITY_TONE[t.priority]}>{t.priority}</Pill>
                  {t.status !== 'completed' && (
                    <>
                      <button type="button" title="Move to tomorrow" className="rounded p-1.5 text-on-surface-variant hover:bg-slate-800" onClick={() => void moveTask(t, shiftDate(date, 1))}><CalendarClock className="h-3.5 w-3.5" /></button>
                      <button type="button" title="Skip" className="rounded p-1.5 text-on-surface-variant hover:bg-slate-800" onClick={() => void setStatus(t, t.status === 'skipped' ? 'pending' : 'skipped')}><SkipForward className="h-3.5 w-3.5" /></button>
                    </>
                  )}
                  <button type="button" aria-label="Delete task" className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300" onClick={() => void delTask(t)}><Trash2 className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Study sessions">
          <form onSubmit={addSession} className="mb-3 flex flex-wrap gap-2">
            <input className={`${inputCls} min-w-[140px] flex-1`} placeholder="What did you study?" value={sess.title} onChange={(e) => setSess({ ...sess, title: e.target.value })} maxLength={200} />
            <input type="number" min={1} max={1440} className={`${inputCls} w-20`} title="Minutes" value={sess.durationMinutes} onChange={(e) => setSess({ ...sess, durationMinutes: Number(e.target.value) })} />
            <select className={inputCls} value={sess.subjectId} onChange={(e) => setSess({ ...sess, subjectId: e.target.value })}>
              <option value="">No subject</option>{day?.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className={inputCls} title="Type" value={sess.module} onChange={(e) => setSess({ ...sess, module: e.target.value })}>
              <option value="study">Placement prep</option><option value="college">College study</option>
            </select>
            <select className={inputCls} title="Focus" value={sess.focusScore} onChange={(e) => setSess({ ...sess, focusScore: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Focus {n}</option>)}
            </select>
            <button className={btnCls} disabled={!sess.title.trim() || sess.durationMinutes < 1}><Plus className="h-3.5 w-3.5" /> Log</button>
          </form>
          {!day || day.sessions.length === 0 ? <Empty>No study sessions logged for this day.</Empty> : (
            <ul className="divide-y divide-slate-800">
              {day.sessions.map((s) => (
                <li key={s.id} className="flex items-center gap-2 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-on-surface">{s.title}</div>
                    <div className="text-[11px] text-outline">{s.module === 'college' ? 'College · ' : ''}{s.subjectName ?? 'No subject'} · focus {s.focusScore}/5</div>
                  </div>
                  <span className="font-mono text-xs text-on-surface-variant">{fmtMinutes(s.durationMinutes)}</span>
                  <button type="button" aria-label="Delete session" className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300" onClick={() => void delSession(s.id)}><Trash2 className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
