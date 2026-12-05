import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, CircleDot, ExternalLink, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import {
  ConfirmButton, DIFFICULTY_TEXT, Empty, btnCls, ghostBtnCls, inputCls, unwrap, type PageProps,
} from '../../components/ui';
import type { DsaDifficulty, DsaFilter, DsaListResult, DsaProblemRecord, DsaStatus } from '../../shared/ipc';

const STATUSES: DsaStatus[] = ['todo', 'attempted', 'solved', 'revisit'];
const STATUS_LABEL: Record<DsaStatus, string> = { todo: 'To do', attempted: 'Attempted', solved: 'Solved', revisit: 'Revisit' };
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

function StatusIcon({ status }: { status: DsaStatus }) {
  if (status === 'solved') return <CheckCircle2 className="h-4 w-4 text-success" aria-label="Solved" />;
  if (status === 'attempted') return <CircleDot className="h-4 w-4 text-medium" aria-label="Attempted" />;
  if (status === 'revisit') return <RotateCcw className="h-4 w-4 text-primary" aria-label="Revisit" />;
  return <span className="block h-4 w-4" aria-hidden="true" />;
}

/** Ring showing solved / total, split into Easy, Medium and Hard. */
function SolvedRing({ stats }: { stats: DsaListResult['stats'] }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = stats.total ? stats.solved / stats.total : 0;
  const rows: Array<[string, number, number, string, string]> = [
    ['Easy', stats.easySolved, stats.easy, 'text-easy', 'bg-easy'],
    ['Medium', stats.mediumSolved, stats.medium, 'text-medium', 'bg-medium'],
    ['Hard', stats.hardSolved, stats.hard, 'text-hard', 'bg-hard'],
  ];
  return (
    <section className="rounded-xl bg-surface-low p-4">
      <h2 className="mb-3 text-sm font-medium text-on-surface-variant">Solved problems</h2>
      <div className="flex items-center gap-5">
        <div className="relative h-[120px] w-[120px] shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r={r} fill="none" strokeWidth="7" className="stroke-surface-high" />
            <circle cx="60" cy="60" r={r} fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-primary"
              strokeDasharray={`${c * pct} ${c}`} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold text-on-surface">{stats.solved}</span>
            <span className="text-[11px] text-outline">/ {stats.total}</span>
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-2.5">
          {rows.map(([label, solved, total, text, bar]) => (
            <li key={label}>
              <div className="flex items-baseline justify-between text-xs">
                <span className={`font-medium ${text}`}>{label}</span>
                <span className="text-on-surface"><b className="font-semibold">{solved}</b><span className="text-outline">/{total}</span></span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-surface-high">
                <div className={`h-full ${bar}`} style={{ width: `${total ? (solved / total) * 100 : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function DsaPracticePage({ onNotify, onChanged }: PageProps) {
  const [data, setData] = useState<DsaListResult | null>(null);
  const [filter, setFilter] = useState<DsaFilter>({});
  const [form, setForm] = useState({ title: '', topic: '', difficulty: 'Medium' as DsaDifficulty, platform: 'LeetCode', pattern: '', referenceLink: '' });
  const [showAdd, setShowAdd] = useState(false);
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

  const filtersActive = Boolean(filter.search || filter.topic || filter.difficulty || filter.status);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-on-surface">Problems</h1>
            <p className="mt-0.5 text-sm text-on-surface-variant">Practice by topic and difficulty. Marking one solved schedules its revisions.</p>
          </div>
          <button type="button" className={showAdd ? ghostBtnCls : btnCls} onClick={() => setShowAdd((v) => !v)}>
            {showAdd ? <><X className="h-3.5 w-3.5" /> Close</> : <><Plus className="h-3.5 w-3.5" /> Add problem</>}
          </button>
        </header>

        {showAdd && (
          <form onSubmit={add} className="flex flex-wrap gap-2 rounded-xl bg-surface-low p-3">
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
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-outline" />
            <input className={`${inputCls} w-full pl-8`} placeholder="Search title or pattern" value={filter.search ?? ''} onChange={(e) => setFilter({ ...filter, search: e.target.value || undefined })} />
          </div>
          <select className={inputCls} value={filter.difficulty ?? ''} onChange={(e) => setFilter({ ...filter, difficulty: (e.target.value || undefined) as DsaDifficulty | undefined })}>
            <option value="">Difficulty</option>
            {(['Easy', 'Medium', 'Hard'] as const).map((d) => <option key={d}>{d}</option>)}
          </select>
          <select className={inputCls} value={filter.status ?? ''} onChange={(e) => setFilter({ ...filter, status: (e.target.value || undefined) as DsaStatus | undefined })}>
            <option value="">Status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <select className={inputCls} value={filter.topic ?? ''} onChange={(e) => setFilter({ ...filter, topic: e.target.value || undefined })}>
            <option value="">All topics</option>
            {data?.topics.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className={inputCls} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort problems">
            {SORTS.map(([k, label]) => <option key={k} value={k}>Sort: {label}</option>)}
          </select>
          {filtersActive && (
            <button type="button" className={ghostBtnCls} onClick={() => setFilter({})}>Reset</button>
          )}
        </div>

        {!data || problems.length === 0 ? (
          <Empty>{data?.stats.total ? 'No problems match these filters.' : 'No problems yet. Use Add problem to create one.'}</Empty>
        ) : (
          <div className="overflow-x-auto rounded-xl">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="text-xs text-outline">
                <tr className="border-b border-outline-variant">
                  <th className="w-16 py-2.5 pl-3 font-normal">Status</th>
                  <th className="py-2.5 pr-3 font-normal">Title</th>
                  <th className="pr-3 font-normal">Topic</th>
                  <th className="pr-3 font-normal">Difficulty</th>
                  <th className="pr-3 font-normal">Mark as</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {problems.map((p, i) => (
                  <Fragment key={p.id}>
                    <tr className={i % 2 === 0 ? 'bg-surface-low' : ''}>
                      <td className="rounded-l-lg py-2.5 pl-3"><StatusIcon status={p.status} /></td>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-on-surface" title={p.pattern ? `Pattern: ${p.pattern}` : undefined}>{p.title}</div>
                        {p.pattern && <div className="text-[11px] text-outline">{p.pattern}</div>}
                      </td>
                      <td className="pr-3">
                        <button type="button" className="rounded-full bg-surface-high px-2 py-0.5 text-[11px] text-on-surface-variant hover:text-on-surface"
                          onClick={() => setFilter({ ...filter, topic: p.topic })}>{p.topic}</button>
                      </td>
                      <td className={`pr-3 font-medium ${DIFFICULTY_TEXT[p.difficulty]}`}>{p.difficulty}</td>
                      <td className="pr-3">
                        <select className={`${inputCls} py-1`} value={p.status} onChange={(e) => void setStatus(p, e.target.value as DsaStatus)} aria-label={`Status of ${p.title}`}>
                          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                        </select>
                      </td>
                      <td className="whitespace-nowrap rounded-r-lg pr-2 text-right">
                        <button type="button" className="rounded px-2 py-1 text-[11px] text-on-surface-variant hover:bg-surface-high" onClick={() => setOpenNotes(openNotes === p.id ? null : p.id)}>
                          Notes{p.notes ? ' •' : ''}
                        </button>
                        {/^https?:\/\//i.test(p.referenceLink) && (
                          <a href={p.referenceLink} target="_blank" rel="noreferrer" className="inline-block rounded p-1.5 text-on-surface-variant hover:bg-surface-high" aria-label="Open problem link"><ExternalLink className="h-3.5 w-3.5" /></a>
                        )}
                        <ConfirmButton className="rounded p-1.5 text-outline hover:bg-rose-500/10 hover:text-rose-300" confirmText="Delete?" ariaLabel={`Delete ${p.title}`} onConfirm={() => void remove(p)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </ConfirmButton>
                      </td>
                    </tr>
                    {openNotes === p.id && (
                      <tr>
                        <td colSpan={6} className="px-3 pb-3 pt-1">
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
      </div>

      <aside className="space-y-4">
        {data && <SolvedRing stats={data.stats} />}
        {data && (
          <section className="rounded-xl bg-surface-low p-4">
            <h2 className="mb-3 text-sm font-medium text-on-surface-variant">Topics</h2>
            <div className="flex flex-wrap gap-1.5">
              {data.topicStats.map((t) => {
                const active = filter.topic === t.topic;
                return (
                  <button
                    key={t.topic}
                    type="button"
                    onClick={() => setFilter({ ...filter, topic: active ? undefined : t.topic })}
                    className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                      active ? 'bg-primary font-medium text-surface' : 'bg-surface-high text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {t.topic} <span className={active ? 'text-surface/70' : 'text-outline'}>{t.solved}/{t.total}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </aside>
    </div>
  );
}
