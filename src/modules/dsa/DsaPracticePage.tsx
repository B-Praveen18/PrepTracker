import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import {
  Bar, ConfirmButton, Empty, Kpi, KpiGrid, PageHeader, Panel, Pill, btnCls, inputCls, unwrap, type PageProps,
} from '../../components/ui';
import type { DsaDifficulty, DsaFilter, DsaListResult, DsaProblemRecord, DsaStatus } from '../../shared/ipc';

const STATUSES: DsaStatus[] = ['todo', 'attempted', 'solved', 'revisit'];
const STATUS_LABEL: Record<DsaStatus, string> = { todo: 'To do', attempted: 'Attempted', solved: 'Solved', revisit: 'Revisit' };
const DIFF_TONE = { Easy: 'success', Medium: 'warn', Hard: 'error' } as const;
const DIFF_RANK: Record<DsaDifficulty, number> = { Easy: 0, Medium: 1, Hard: 2 };
const STATUS_RANK: Record<DsaStatus, number> = { todo: 0, attempted: 1, revisit: 2, solved: 3 };

type SortKey = 'easy-first' | 'hard-first' | 'topic' | 'status' | 'newest';
const SORTS: Array<[SortKey, string]> = [
  ['easy-first', 'Easiest first'],
  ['hard-first', 'Hardest first'],
  ['topic', 'By topic'],
  ['status', 'Unsolved first'],
  ['newest', 'Recently added'],
];

/** Sorts a copy of the list. Ties keep the built-in learning order (lower id first). */
function sortProblems(list: DsaProblemRecord[], key: SortKey): DsaProblemRecord[] {
  const byId = (a: DsaProblemRecord, b: DsaProblemRecord) => a.id - b.id;
  const cmp: Record<SortKey, (a: DsaProblemRecord, b: DsaProblemRecord) => number> = {
    'easy-first': (a, b) => DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty] || byId(a, b),
    'hard-first': (a, b) => DIFF_RANK[b.difficulty] - DIFF_RANK[a.difficulty] || byId(a, b),
    topic: (a, b) => a.topic.localeCompare(b.topic) || DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty] || byId(a, b),
    status: (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty] || byId(a, b),
    newest: (a, b) => b.id - a.id,
  };
  return [...list].sort(cmp[key]);
}

export function DsaPracticePage({ onNotify, onChanged }: PageProps) {
  const [data, setData] = useState<DsaListResult | null>(null);
  const [filter, setFilter] = useState<DsaFilter>({});
  const [form, setForm] = useState({ title: '', topic: '', difficulty: 'Medium' as DsaDifficulty, platform: 'LeetCode', pattern: '', referenceLink: '' });
  const [openNotes, setOpenNotes] = useState<number | null>(null);
  const [sort, setSort] = useState<SortKey>('easy-first');
  const problems = useMemo(() => sortProblems(data?.problems ?? [], sort), [data, sort]);

  const load = useCallback(async () => {
    const res = await unwrap(window.preptrack.dsa.list(filter), onNotify);
    if (res) setData(res);
  }, [filter, onNotify]);
  useEffect(() => { void load(); }, [load]);

  const refresh = async () => { await load(); onChanged(); };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const res = await unwrap(window.preptrack.dsa.create(form), onNotify);
    if (res) { setForm({ ...form, title: '', pattern: '', referenceLink: '' }); await refresh(); }
  };

  const setStatus = async (p: DsaProblemRecord, status: DsaStatus) => {
    const res = await unwrap(window.preptrack.dsa.update({ id: p.id, status }), onNotify);
    if (res) {
      if (status === 'solved' && p.status !== 'solved') onNotify('success', `"${p.title}" solved. Revisions scheduled for Day 2, 7, 15 and 30.`);
      await refresh();
    }
  };

  const saveNotes = async (p: DsaProblemRecord, notes: string) => {
    if (notes === p.notes) return;
    if (await unwrap(window.preptrack.dsa.update({ id: p.id, notes }), onNotify)) await load();
  };

  const remove = async (p: DsaProblemRecord) => {
    if (await unwrap(window.preptrack.dsa.delete(p.id), onNotify)) await refresh();
  };

  const st = data?.stats;
  const pct = st && st.total ? Math.round((st.solved / st.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="DSA Practice" subtitle="Track problems by topic, difficulty and status. Solving a problem schedules its revisions." />
      <KpiGrid>
        <Kpi label="Total problems" value={st?.total ?? 0} />
        <Kpi label="Solved" value={`${st?.solved ?? 0}`} hint={`${pct}% of all problems`} tone="success" />
        <Kpi label="Attempted / revisit" value={`${(st?.attempted ?? 0) + (st?.revisit ?? 0)}`} tone="warn" />
        <Kpi label="By difficulty" value={`${st?.easy ?? 0} / ${st?.medium ?? 0} / ${st?.hard ?? 0}`} hint="Easy / Medium / Hard" />
      </KpiGrid>

      <Panel title="Add problem">
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <input className={`${inputCls} min-w-[220px] flex-1`} placeholder="Problem title (e.g. Two Sum)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} />
          <input className={`${inputCls} w-36`} placeholder="Topic (e.g. Arrays)" list="dsa-topics" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} maxLength={80} />
          <datalist id="dsa-topics">{data?.topics.map((t) => <option key={t} value={t} />)}</datalist>
          <select className={inputCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as DsaDifficulty })}>
            {(['Easy', 'Medium', 'Hard'] as const).map((d) => <option key={d}>{d}</option>)}
          </select>
          <input className={`${inputCls} w-28`} placeholder="Platform" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} maxLength={60} />
          <input className={`${inputCls} w-36`} placeholder="Pattern (optional)" value={form.pattern} onChange={(e) => setForm({ ...form, pattern: e.target.value })} maxLength={120} />
          <input className={`${inputCls} w-48`} placeholder="Link (optional)" value={form.referenceLink} onChange={(e) => setForm({ ...form, referenceLink: e.target.value })} maxLength={500} />
          <button className={btnCls} disabled={!form.title.trim() || !form.topic.trim()}><Plus className="h-3.5 w-3.5" /> Add</button>
        </form>
      </Panel>

      <Panel
        title="Problems"
        right={<div className="w-40"><Bar pct={pct} tone="success" /></div>}
      >
        <div className="mb-3 flex flex-wrap gap-2">
          <input className={`${inputCls} w-52`} placeholder="Search title or pattern" value={filter.search ?? ''} onChange={(e) => setFilter({ ...filter, search: e.target.value || undefined })} />
          <select className={inputCls} value={filter.topic ?? ''} onChange={(e) => setFilter({ ...filter, topic: e.target.value || undefined })}>
            <option value="">All topics</option>
            {data?.topics.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className={inputCls} value={filter.difficulty ?? ''} onChange={(e) => setFilter({ ...filter, difficulty: (e.target.value || undefined) as DsaDifficulty | undefined })}>
            <option value="">All difficulties</option>
            {(['Easy', 'Medium', 'Hard'] as const).map((d) => <option key={d}>{d}</option>)}
          </select>
          <select className={inputCls} value={filter.status ?? ''} onChange={(e) => setFilter({ ...filter, status: (e.target.value || undefined) as DsaStatus | undefined })}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <select className={inputCls} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort problems">
            {SORTS.map(([k, label]) => <option key={k} value={k}>Sort: {label}</option>)}
          </select>
        </div>

        {!data || data.problems.length === 0 ? (
          <Empty>{st?.total ? 'No problems match these filters.' : 'No problems yet. Add your first problem above.'}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wide text-outline">
                <tr><th className="py-2 pr-3">Problem</th><th className="pr-3">Topic</th><th className="pr-3">Difficulty</th><th className="pr-3">Status</th><th className="pr-3">Solved</th><th /></tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {problems.map((p) => (
                  <Fragment key={p.id}>
                    <tr>
                      <td className="py-2 pr-3">
                        <div className="font-medium text-on-surface">{p.title}</div>
                        <div className="text-[11px] text-outline">{p.platform}{p.pattern ? ` · ${p.pattern}` : ''}</div>
                      </td>
                      <td className="pr-3 text-on-surface-variant">{p.topic}</td>
                      <td className="pr-3"><Pill tone={DIFF_TONE[p.difficulty]}>{p.difficulty}</Pill></td>
                      <td className="pr-3">
                        <select className={inputCls} value={p.status} onChange={(e) => void setStatus(p, e.target.value as DsaStatus)}>
                          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                        </select>
                      </td>
                      <td className="pr-3 font-mono text-[11px] text-on-surface-variant">{p.solvedAt ?? '—'}</td>
                      <td className="whitespace-nowrap text-right">
                        <button type="button" className="rounded px-2 py-1 text-[11px] text-on-surface-variant hover:bg-slate-800" onClick={() => setOpenNotes(openNotes === p.id ? null : p.id)}>
                          Notes{p.notes ? ' •' : ''}
                        </button>
                        {/^https?:\/\//i.test(p.referenceLink) && (
                          <a href={p.referenceLink} target="_blank" rel="noreferrer" className="inline-block rounded p-1.5 text-on-surface-variant hover:bg-slate-800" aria-label="Open problem link"><ExternalLink className="h-3.5 w-3.5" /></a>
                        )}
                        <ConfirmButton className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300" confirmText="Delete?" ariaLabel={`Delete ${p.title}`} onConfirm={() => void remove(p)}><Trash2 className="h-3.5 w-3.5" /></ConfirmButton>
                      </td>
                    </tr>
                    {openNotes === p.id && (
                      <tr>
                        <td colSpan={6} className="pb-3">
                          <textarea className={`${inputCls} h-20 w-full`} defaultValue={p.notes} placeholder="Approach, complexity, mistakes…" maxLength={4000} onBlur={(e) => void saveNotes(p, e.target.value)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
