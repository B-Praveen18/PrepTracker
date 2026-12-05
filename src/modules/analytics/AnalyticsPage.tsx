import { useCallback, useEffect, useState } from 'react';
import { Bar, Empty, Kpi, KpiGrid, PageHeader, Panel, unwrap, type PageProps } from '../../components/ui';
import { fmtMinutes } from '../../lib/format';
import type { AnalyticsSummary } from '../../shared/ipc';

function Columns({ data, label }: { data: Array<{ key: string; value: number }>; label: (v: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-36 items-end gap-[3px]" role="img" aria-label="Bar chart">
      {data.map((d) => (
        <div key={d.key} className="group relative flex h-full flex-1 items-end" title={`${d.key}: ${label(d.value)}`}>
          <div className={`w-full rounded-t ${d.value ? 'bg-indigo-400' : 'bg-slate-800'}`} style={{ height: `${Math.max(d.value ? 4 : 2, (d.value / max) * 100)}%` }} />
        </div>
      ))}
    </div>
  );
}

function Rows({ rows, empty }: { rows: Array<{ name: string; value: number; total: number; text: string }>; empty: string }) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.name} className="text-xs">
          <div className="mb-1 flex justify-between"><span className="text-on-surface">{r.name}</span><span className="font-mono text-on-surface-variant">{r.text}</span></div>
          <Bar pct={r.total ? (r.value / r.total) * 100 : 0} />
        </li>
      ))}
    </ul>
  );
}

export function AnalyticsPage({ onNotify }: PageProps) {
  const [a, setA] = useState<AnalyticsSummary | null>(null);
  const load = useCallback(async () => {
    const r = await unwrap(window.preptrack.analytics.getSummary(), onNotify);
    if (r) setA(r);
  }, [onNotify]);
  useEffect(() => { void load(); }, [load]);

  if (!a) return <p className="text-sm text-on-surface-variant">Loading analytics…</p>;
  const maxSubject = Math.max(1, ...a.bySubject.map((s) => s.minutes));
  const last30Total = a.last30.reduce((n, d) => n + d.minutes, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle="Your preparation trends, computed from local data." />
      <KpiGrid cols={6}>
        <Kpi label="Total study time" value={fmtMinutes(a.totals.studyMinutes)} />
        <Kpi label="Active days" value={a.totals.activeDays} />
        <Kpi label="Current streak" value={`${a.totals.streak}d`} tone="success" />
        <Kpi label="Longest streak" value={`${a.totals.longestStreak}d`} />
        <Kpi label="DSA solved" value={a.totals.dsaSolved} />
        <Kpi label="Revision done" value={`${a.revision.pct}%`} hint={a.revision.overdue ? `${a.revision.overdue} overdue` : undefined} tone={a.revision.overdue ? 'warn' : undefined} />
      </KpiGrid>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Study time, last 30 days" right={<span className="text-[11px] text-outline">{fmtMinutes(last30Total)} total</span>}>
          <Columns data={a.last30.map((d) => ({ key: d.date, value: d.minutes }))} label={fmtMinutes} />
        </Panel>
        <Panel title="Weekly study time (8 weeks)">
          <Columns data={a.weeklyMinutes.map((d) => ({ key: `week of ${d.week}`, value: d.minutes }))} label={fmtMinutes} />
          <div className="mt-1 flex justify-between text-[10px] text-outline"><span>{a.weeklyMinutes[0]?.week}</span><span>{a.weeklyMinutes[a.weeklyMinutes.length - 1]?.week}</span></div>
        </Panel>
        <Panel title="Time by subject">
          <Rows empty="Log study sessions with a subject to see this." rows={a.bySubject.map((s) => ({ name: s.name, value: s.minutes, total: maxSubject, text: fmtMinutes(s.minutes) }))} />
        </Panel>
        <Panel title="Subject progress">
          <Rows empty="Add subjects and topics in the Subject Tracker." rows={a.subjectProgress.map((s) => ({ name: s.name, value: s.done, total: s.total, text: `${s.done}/${s.total} · conf ${s.confidence}/5` }))} />
        </Panel>
        <Panel title="DSA by difficulty">
          <Rows empty="No DSA problems yet." rows={a.dsaByDifficulty.map((d) => ({ name: d.name, value: d.solved, total: d.total, text: `${d.solved}/${d.total} solved` }))} />
        </Panel>
        <Panel title="DSA by topic">
          <Rows empty="No DSA problems yet." rows={a.dsaByTopic.map((d) => ({ name: d.name, value: d.solved, total: d.total, text: `${d.solved}/${d.total} solved` }))} />
        </Panel>
      </div>
    </div>
  );
}
