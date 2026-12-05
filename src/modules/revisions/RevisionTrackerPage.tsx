import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, History, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  ConfirmButton, Empty, Kpi, KpiGrid, PageHeader, Panel, Pill, btnCls, ghostBtnCls, inputCls, unwrap, type PageProps,
} from '../../components/ui';
import { fmtDate, localToday, shiftDate } from '../../lib/format';
import type { RevisionEvent, RevisionItem, RevisionListResult, RevisionState } from '../../shared/ipc';
import type { ModuleId } from '../../shared/modules';

interface Props extends PageProps {
  onNavigate: (id: ModuleId) => void;
}

const sourceKey = (i: RevisionItem) => `${i.sourceType}:${i.topicId ?? i.dsaProblemId ?? i.title}`;
const dayLabel = (i: RevisionItem) => (i.intervalDays > 0 ? `Day ${i.intervalDays}` : 'Extra');

const SECTIONS: Array<{ state: RevisionState; title: string; tone: 'error' | 'warn' | 'info' | 'success' }> = [
  { state: 'overdue', title: 'Overdue', tone: 'error' },
  { state: 'due', title: 'Due today', tone: 'warn' },
  { state: 'upcoming', title: 'Upcoming', tone: 'info' },
  { state: 'completed', title: 'Completed', tone: 'success' },
];

export function RevisionTrackerPage({ onNotify, onChanged, onNavigate }: Props) {
  const [data, setData] = useState<RevisionListResult | null>(null);
  const [f, setF] = useState({ search: '', subject: '', topic: '', difficulty: '', state: '', from: '', to: '' });
  const [expanded, setExpanded] = useState<number | null>(null);
  const [history, setHistory] = useState<RevisionEvent[]>([]);
  const [timelineKey, setTimelineKey] = useState<string | null>(null);
  const [manual, setManual] = useState({ title: '', subjectName: '', dueDate: shiftDate(localToday(), 1) });

  const load = useCallback(async () => {
    const res = await unwrap(window.preptrack.revisions.list(), onNotify);
    if (res) setData(res);
  }, [onNotify]);
  useEffect(() => { void load(); }, [load]);

  const refresh = async () => { await load(); onChanged(); };

  const act = async <T,>(p: Promise<import('../../shared/ipc').IpcResult<T>>) => {
    if (await unwrap(p, onNotify)) await refresh();
  };

  const toggleExpand = async (i: RevisionItem) => {
    if (expanded === i.id) return setExpanded(null);
    setExpanded(i.id);
    setHistory((await unwrap(window.preptrack.revisions.history(i.id), onNotify)) ?? []);
  };

  const filtered = useMemo(() => {
    const q = f.search.toLowerCase();
    return (data?.items ?? []).filter(
      (i) =>
        (!q || i.title.toLowerCase().includes(q)) &&
        (!f.subject || i.subjectName === f.subject) &&
        (!f.topic || i.groupLabel === f.topic) &&
        (!f.difficulty || i.difficulty === f.difficulty) &&
        (!f.state || i.state === f.state) &&
        (!f.from || i.dueDate >= f.from) &&
        (!f.to || i.dueDate <= f.to)
    );
  }, [data, f]);

  const timeline = useMemo(
    () => (timelineKey ? (data?.items ?? []).filter((i) => sourceKey(i) === timelineKey).sort((a, b) => a.revisionNumber - b.revisionNumber) : []),
    [data, timelineKey]
  );

  const addManual = async (e: FormEvent) => {
    e.preventDefault();
    if (await unwrap(window.preptrack.revisions.create(manual), onNotify)) {
      setManual({ ...manual, title: '' });
      await refresh();
    }
  };

  const st = data?.stats;
  const stateTone = (s: RevisionState) => (s === 'overdue' ? 'error' : s === 'due' ? 'warn' : s === 'completed' ? 'success' : 'info');

  return (
    <div className="space-y-6">
      <PageHeader title="Revision Tracker" subtitle="Spaced revision at Day 2, 7, 15 and 30. Every revision keeps its own status." />

      <KpiGrid cols={6}>
        <Kpi label="Topics in revision" value={st?.totalSources ?? 0} />
        <Kpi label="Due today" value={st?.dueToday ?? 0} tone={st?.dueToday ? 'warn' : undefined} />
        <Kpi label="Overdue" value={st?.overdue ?? 0} tone={st?.overdue ? 'error' : undefined} />
        <Kpi label="Upcoming" value={st?.upcoming ?? 0} />
        <Kpi label="Completed" value={st?.completed ?? 0} tone="success" />
        <Kpi label="Completion" value={`${st?.completionPct ?? 0}%`} />
      </KpiGrid>

      <Panel title="Filters">
        <div className="flex flex-wrap gap-2">
          <input className={`${inputCls} w-48`} placeholder="Search" value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })} />
          <select className={inputCls} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}>
            <option value="">All subjects</option>{data?.subjects.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select className={inputCls} value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>
            <option value="">All DSA topics</option>{data?.topics.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select className={inputCls} value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value })}>
            <option value="">Any difficulty</option>{['Easy', 'Medium', 'Hard'].map((d) => <option key={d}>{d}</option>)}
          </select>
          <select className={inputCls} value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>
            <option value="">Any status</option>
            {SECTIONS.map((s) => <option key={s.state} value={s.state}>{s.title}</option>)}
          </select>
          <label className="flex items-center gap-1 text-[11px] text-outline">Due from <input type="date" className={inputCls} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></label>
          <label className="flex items-center gap-1 text-[11px] text-outline">to <input type="date" className={inputCls} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
          <button type="button" className={ghostBtnCls} onClick={() => setF({ search: '', subject: '', topic: '', difficulty: '', state: '', from: '', to: '' })}>Clear</button>
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          {data && data.items.length === 0 && (
            <Empty>No revisions yet. Mark a DSA problem as Solved or a subject topic as Completed and its Day 2, 7, 15 and 30 revisions appear here.</Empty>
          )}
          {SECTIONS.map(({ state, title, tone }) => {
            const rows = filtered.filter((i) => i.state === state);
            if (rows.length === 0) return null;
            return (
              <Panel key={state} title={`${title} (${rows.length})`} right={<Pill tone={tone}>{title}</Pill>}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] uppercase tracking-wide text-outline">
                      <tr><th className="py-2 pr-3">Topic / problem</th><th className="pr-3">Rev</th><th className="pr-3">Original</th><th className="pr-3">Due</th><th className="pr-3">{state === 'completed' ? 'Done on' : 'Status'}</th><th /></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {rows.map((i) => (
                        <Fragment key={i.id}>
                          <tr>
                            <td className="py-2 pr-3">
                              <button type="button" className="text-left font-medium text-on-surface hover:text-primary" onClick={() => setTimelineKey(sourceKey(i))}>{i.title}</button>
                              <div className="text-[11px] text-outline">{i.subjectName}{i.groupLabel ? ` · ${i.groupLabel}` : ''}{i.difficulty ? ` · ${i.difficulty}` : ''}</div>
                            </td>
                            <td className="pr-3 font-mono text-[11px]">#{i.revisionNumber} · {dayLabel(i)}</td>
                            <td className="pr-3 text-on-surface-variant">{fmtDate(i.originalDate)}</td>
                            <td className="pr-3 text-on-surface-variant">{fmtDate(i.dueDate)}</td>
                            <td className="pr-3">
                              {i.state === 'completed' ? fmtDate(i.completedDate) : i.state === 'overdue' ? <Pill tone="error">{i.daysOverdue}d overdue</Pill> : <Pill tone={stateTone(i.state)}>{i.state === 'due' ? 'Due today' : 'Pending'}</Pill>}
                            </td>
                            <td className="whitespace-nowrap text-right">
                              {i.status === 'pending' ? (
                                <button type="button" className={btnCls} onClick={() => void act(window.preptrack.revisions.complete({ id: i.id }))}><Check className="h-3.5 w-3.5" /> Done</button>
                              ) : (
                                <button type="button" className={ghostBtnCls} onClick={() => void act(window.preptrack.revisions.reopen(i.id))}><RotateCcw className="h-3.5 w-3.5" /> Mark pending</button>
                              )}
                              <button type="button" className="ml-1 rounded p-1.5 text-on-surface-variant hover:bg-slate-800" onClick={() => void toggleExpand(i)} aria-label="Details and history"><History className="h-3.5 w-3.5" /></button>
                            </td>
                          </tr>
                          {expanded === i.id && (
                            <tr>
                              <td colSpan={6} className="pb-3">
                                <div className="grid gap-3 rounded-lg border border-outline-variant bg-surface p-3 md:grid-cols-2">
                                  <div className="space-y-2">
                                    <label className="block text-[11px] text-outline">Personal notes</label>
                                    <textarea className={`${inputCls} h-20 w-full`} defaultValue={i.notes} maxLength={4000} placeholder="What to remember next time…"
                                      onBlur={(e) => { if (e.target.value !== i.notes) void act(window.preptrack.revisions.setNotes({ id: i.id, notes: e.target.value })); }} />
                                    <div className="flex flex-wrap items-center gap-2">
                                      <label className="text-[11px] text-outline">Reschedule to</label>
                                      <input type="date" className={inputCls} defaultValue={i.dueDate} onChange={(e) => { if (e.target.value) void act(window.preptrack.revisions.reschedule({ id: i.id, dueDate: e.target.value })); }} />
                                      {i.sourceType !== 'custom' && (
                                        <button type="button" className={ghostBtnCls} onClick={() => onNavigate(i.sourceType === 'dsa' ? 'dsa-practice' : 'subject-tracker')}>Open original</button>
                                      )}
                                      <ConfirmButton className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300" confirmText="Delete?" ariaLabel="Delete revision"
                                        onConfirm={() => void act(window.preptrack.revisions.delete(i.id))}><Trash2 className="h-3.5 w-3.5" /></ConfirmButton>
                                    </div>
                                  </div>
                                  <div>
                                    <div className="mb-1 text-[11px] text-outline">History</div>
                                    <ul className="space-y-1 text-[11px] text-on-surface-variant">
                                      {history.map((h) => (<li key={h.id}><span className="font-mono text-outline">{h.eventDate}</span> · {h.event}{h.detail ? ` — ${h.detail}` : ''}</li>))}
                                    </ul>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            );
          })}
          {data && data.items.length > 0 && filtered.length === 0 && <Empty>No revisions match these filters.</Empty>}
        </div>

        <aside className="space-y-5">
          <Panel title="Revision journey">
            {timeline.length === 0 ? (
              <p className="text-xs text-slate-400">Click a topic or problem name to see its Day 0 → Day 30 timeline.</p>
            ) : (
              <>
                <div className="mb-3 text-sm font-medium text-on-surface">{timeline[0].title}</div>
                <ol className="relative space-y-3 border-l border-outline-variant pl-4">
                  <li className="text-xs"><span className="absolute -left-[5px] mt-1 h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <div className="font-medium text-on-surface">Day 0 → Completed</div><div className="text-outline">{fmtDate(timeline[0].originalDate)}</div></li>
                  {timeline.map((i) => (
                    <li key={i.id} className="text-xs">
                      <span className={`absolute -left-[5px] mt-1 h-2.5 w-2.5 rounded-full ${i.state === 'completed' ? 'bg-emerald-400' : i.state === 'overdue' ? 'bg-rose-400' : i.state === 'due' ? 'bg-amber-400' : 'bg-slate-600'}`} />
                      <div className="font-medium text-on-surface">{dayLabel(i)} → {i.state === 'completed' ? 'Completed' : i.state === 'overdue' ? 'Overdue' : i.state === 'due' ? 'Due today' : 'Pending'}</div>
                      <div className={i.state === 'overdue' ? 'text-error' : 'text-outline'}>Due {fmtDate(i.dueDate)}{i.completedDate ? ` · done ${fmtDate(i.completedDate)}` : ''}</div>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </Panel>

          <Panel title="Add revision manually">
            <form onSubmit={addManual} className="space-y-2">
              <input className={`${inputCls} w-full`} placeholder="Topic or problem" value={manual.title} onChange={(e) => setManual({ ...manual, title: e.target.value })} maxLength={200} />
              <input className={`${inputCls} w-full`} placeholder="Subject (optional)" value={manual.subjectName} onChange={(e) => setManual({ ...manual, subjectName: e.target.value })} maxLength={100} />
              <div className="flex gap-2">
                <input type="date" className={`${inputCls} flex-1`} value={manual.dueDate} onChange={(e) => setManual({ ...manual, dueDate: e.target.value })} />
                <button className={btnCls} disabled={!manual.title.trim() || !manual.dueDate}><Plus className="h-3.5 w-3.5" /> Add</button>
              </div>
            </form>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
