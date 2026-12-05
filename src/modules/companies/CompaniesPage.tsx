import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, MessageSquareText, Plus, Trash2, X } from 'lucide-react';
import {
  ConfirmButton, Empty, Kpi, KpiGrid, Pill, btnCls, ghostBtnCls, inputCls, unwrap, type PageProps,
} from '../../components/ui';
import { fmtDate, localToday } from '../../lib/format';
import type {
  CompanyListResult, CompanyQuestion, CompanyRecord, CompanyStatus, CompanyType, CreateCompanyInput,
} from '../../shared/ipc';

const STATUSES: Array<[CompanyStatus, string]> = [
  ['interested', 'Interested'],
  ['applied', 'Applied'],
  ['online-test', 'Online test'],
  ['interview', 'Interview'],
  ['hr', 'HR round'],
  ['offer', 'Offer'],
  ['rejected', 'Rejected'],
  ['withdrawn', 'Withdrawn'],
];
const STATUS_LABEL = Object.fromEntries(STATUSES) as Record<CompanyStatus, string>;
const STATUS_TONE: Record<CompanyStatus, 'muted' | 'info' | 'warn' | 'success' | 'error'> = {
  interested: 'muted', applied: 'info', 'online-test': 'warn', interview: 'warn', hr: 'warn', offer: 'success', rejected: 'error', withdrawn: 'muted',
};
const TYPES: Array<[CompanyType, string]> = [['product', 'Product'], ['service', 'Service'], ['startup', 'Startup'], ['other', 'Other']];
const ROUNDS = ['Online test', 'Technical 1', 'Technical 2', 'Managerial', 'HR', 'Group discussion', 'Other'];

const emptyForm = { name: '', role: 'Software Engineer', companyType: 'service' as CompanyType, packageLpa: '', deadline: '', status: 'interested' as CompanyStatus };

/** Deadline pill: days left, today, or passed. */
function DeadlinePill({ c }: { c: CompanyRecord }) {
  if (c.daysToDeadline === null) return <span className="text-outline">—</span>;
  const open = c.status === 'interested' || c.status === 'applied';
  if (c.daysToDeadline < 0) return <span className="text-outline">{fmtDate(c.deadline)}</span>;
  if (c.daysToDeadline === 0) return <Pill tone={open ? 'error' : 'muted'}>Today</Pill>;
  return <Pill tone={open && c.daysToDeadline <= 3 ? 'warn' : 'muted'}>{c.daysToDeadline}d left</Pill>;
}

function QuestionBank({ company, onNotify, onChange }: { company: CompanyRecord; onNotify: PageProps['onNotify']; onChange: () => void }) {
  const [questions, setQuestions] = useState<CompanyQuestion[]>([]);
  const [form, setForm] = useState({ round: ROUNDS[1], question: '', answerNotes: '' });

  const load = useCallback(async () => {
    const r = await unwrap(window.preptrack.companies.listQuestions(company.id), onNotify);
    if (r) setQuestions(r);
  }, [company.id, onNotify]);
  useEffect(() => { void load(); }, [load]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await unwrap(window.preptrack.companies.addQuestion({ companyId: company.id, ...form }), onNotify)) {
      setForm({ ...form, question: '', answerNotes: '' });
      await load();
      onChange();
    }
  };
  const remove = async (id: number) => {
    if (await unwrap(window.preptrack.companies.deleteQuestion(id), onNotify)) {
      await load();
      onChange();
    }
  };

  const byRound = ROUNDS.map((r) => [r, questions.filter((q) => q.round === r)] as const).filter(([, list]) => list.length > 0);

  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-on-surface">
        <MessageSquareText className="h-3.5 w-3.5 text-primary" /> Interview question bank
        <span className="font-normal text-outline">Questions asked in each round, from seniors, friends or your own interviews.</span>
      </div>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <select className={inputCls} value={form.round} onChange={(e) => setForm({ ...form, round: e.target.value })} aria-label="Round">
          {ROUNDS.map((r) => <option key={r}>{r}</option>)}
        </select>
        <input className={`${inputCls} min-w-[220px] flex-1`} placeholder="Question asked (e.g. Explain HashMap internals)" value={form.question}
          onChange={(e) => setForm({ ...form, question: e.target.value })} maxLength={1000} />
        <input className={`${inputCls} w-56`} placeholder="Your answer notes (optional)" value={form.answerNotes}
          onChange={(e) => setForm({ ...form, answerNotes: e.target.value })} maxLength={4000} />
        <button className={btnCls} disabled={!form.question.trim()}><Plus className="h-3.5 w-3.5" /> Add question</button>
      </form>
      {byRound.length === 0 ? (
        <p className="mt-2 text-[11px] text-outline">No questions saved yet.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {byRound.map(([round, list]) => (
            <div key={round}>
              <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-outline">{round} · {list.length}</div>
              <ul className="space-y-1">
                {list.map((q) => (
                  <li key={q.id} className="flex items-start gap-2 rounded-lg bg-surface-container px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="text-on-surface">{q.question}</div>
                      {q.answerNotes && <div className="mt-0.5 text-on-surface-variant">{q.answerNotes}</div>}
                    </div>
                    <ConfirmButton className="rounded p-1 text-outline hover:text-rose-300" confirmText="Delete?" ariaLabel="Delete question" onConfirm={() => void remove(q.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </ConfirmButton>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CompaniesPage({ onNotify, onChanged }: PageProps) {
  const [data, setData] = useState<CompanyListResult | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [statusFilter, setStatusFilter] = useState<CompanyStatus | 'all'>('all');
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    const r = await unwrap(window.preptrack.companies.list(), onNotify);
    if (r) setData(r);
  }, [onNotify]);
  useEffect(() => { void load(); }, [load]);
  const refresh = async () => { await load(); onChanged(); };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const input: CreateCompanyInput = {
      name: form.name, role: form.role, companyType: form.companyType, status: form.status,
      packageLpa: form.packageLpa === '' ? null : Number(form.packageLpa),
      deadline: form.deadline || null,
    };
    const r = await unwrap(window.preptrack.companies.create(input), onNotify);
    if (r) {
      setForm(emptyForm);
      setShowAdd(false);
      await refresh();
    }
  };

  const patch = async (id: number, p: Partial<CreateCompanyInput>) => {
    if (await unwrap(window.preptrack.companies.update({ id, ...p }), onNotify)) await refresh();
  };
  const remove = async (id: number) => {
    if (await unwrap(window.preptrack.companies.delete(id), onNotify)) await refresh();
  };

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    (data?.companies ?? []).forEach((c) => m.set(c.status, (m.get(c.status) ?? 0) + 1));
    return m;
  }, [data]);
  const rows = (data?.companies ?? []).filter((c) => statusFilter === 'all' || c.status === statusFilter);
  const st = data?.stats;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-on-surface">Companies</h1>
          <p className="mt-0.5 text-sm text-on-surface-variant">Track every placement drive: deadlines, rounds, results and the questions they ask.</p>
        </div>
        <button type="button" className={showAdd ? ghostBtnCls : btnCls} onClick={() => setShowAdd((v) => !v)}>
          {showAdd ? <><X className="h-3.5 w-3.5" /> Close</> : <><Plus className="h-3.5 w-3.5" /> Add company</>}
        </button>
      </header>

      <KpiGrid cols={6}>
        <Kpi label="Tracking" value={st?.total ?? 0} />
        <Kpi label="Applied" value={st?.applied ?? 0} />
        <Kpi label="In progress" value={st?.inProgress ?? 0} hint="Online test, interview or HR" tone={st?.inProgress ? 'warn' : undefined} />
        <Kpi label="Offers" value={st?.offers ?? 0} tone={st?.offers ? 'success' : undefined} />
        <Kpi label="Deadlines in 7 days" value={st?.deadlinesThisWeek ?? 0} tone={st?.deadlinesThisWeek ? 'warn' : undefined} />
        <Kpi label="Rejected" value={st?.rejected ?? 0} />
      </KpiGrid>

      {showAdd && (
        <form onSubmit={add} className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-low p-3">
          <input className={`${inputCls} w-48`} placeholder="Company name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} />
          <input className={`${inputCls} w-44`} placeholder="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} maxLength={100} />
          <select className={inputCls} value={form.companyType} onChange={(e) => setForm({ ...form, companyType: e.target.value as CompanyType })} aria-label="Company type">
            {TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <input className={`${inputCls} w-28`} type="number" min={0} max={500} step="0.1" placeholder="Package (LPA)" value={form.packageLpa}
            onChange={(e) => setForm({ ...form, packageLpa: e.target.value })} aria-label="Package in LPA" />
          <label className="flex items-center gap-1 text-[11px] text-outline">Deadline
            <input type="date" className={inputCls} value={form.deadline} min={localToday()} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          </label>
          <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CompanyStatus })} aria-label="Status">
            {STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button className={btnCls} disabled={!form.name.trim()}><Plus className="h-3.5 w-3.5" /> Add</button>
        </form>
      )}

      <div className="flex flex-wrap gap-1.5">
        {([['all', 'All'], ...STATUSES] as Array<[CompanyStatus | 'all', string]>).map(([k, label]) => {
          const n = k === 'all' ? data?.companies.length ?? 0 : counts.get(k) ?? 0;
          const active = statusFilter === k;
          return (
            <button key={k} type="button" onClick={() => setStatusFilter(k)}
              className={`rounded-full px-3 py-1 text-xs transition ${active ? 'bg-primary font-medium text-surface' : 'bg-surface-low text-on-surface-variant hover:text-on-surface'}`}>
              {label} <span className={active ? 'text-surface/70' : 'text-outline'}>{n}</span>
            </button>
          );
        })}
      </div>

      {!data || rows.length === 0 ? (
        <Empty>
          {data?.companies.length
            ? 'No companies in this stage.'
            : 'No companies yet. Add each company as soon as its drive is announced: deadline, package, and then update the stage after every round.'}
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-xl">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead className="text-xs text-outline">
              <tr className="border-b border-outline-variant">
                <th className="w-8 py-2.5 pl-3 font-normal" />
                <th className="py-2.5 pr-3 font-normal">Company</th>
                <th className="pr-3 font-normal">Package</th>
                <th className="pr-3 font-normal">Deadline</th>
                <th className="pr-3 font-normal">Next round</th>
                <th className="pr-3 font-normal">Stage</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((c, i) => (
                <Fragment key={c.id}>
                  <tr className={i % 2 === 0 ? 'bg-surface-low' : ''}>
                    <td className="rounded-l-lg py-2.5 pl-3">
                      <button type="button" className="rounded p-0.5 text-outline hover:text-on-surface" onClick={() => setOpenId(openId === c.id ? null : c.id)}
                        aria-label={openId === c.id ? `Hide ${c.name} details` : `Show ${c.name} details`}>
                        {openId === c.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-on-surface">{c.name}</div>
                      <div className="text-[11px] text-outline">{c.role || '—'} · {TYPES.find((t) => t[0] === c.companyType)?.[1]}{c.questionCount ? ` · ${c.questionCount} ${c.questionCount === 1 ? 'question' : 'questions'}` : ''}</div>
                    </td>
                    <td className="pr-3 text-on-surface-variant">{c.packageLpa !== null ? `${c.packageLpa} LPA` : '—'}</td>
                    <td className="pr-3"><DeadlinePill c={c} /></td>
                    <td className="pr-3">
                      <input type="date" className={`${inputCls} py-1`} value={c.nextRoundDate ?? ''} aria-label={`Next round date for ${c.name}`}
                        onChange={(e) => void patch(c.id, { nextRoundDate: e.target.value || null })} />
                    </td>
                    <td className="pr-3">
                      <div className="flex items-center gap-2">
                        <select className={`${inputCls} py-1`} value={c.status} onChange={(e) => void patch(c.id, { status: e.target.value as CompanyStatus })} aria-label={`Stage of ${c.name}`}>
                          {STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                        <Pill tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Pill>
                      </div>
                    </td>
                    <td className="whitespace-nowrap rounded-r-lg pr-2 text-right">
                      {/^https?:\/\//i.test(c.applyLink) && (
                        <a href={c.applyLink} target="_blank" rel="noreferrer" className="inline-block rounded p-1.5 text-on-surface-variant hover:bg-surface-high" aria-label="Open apply link"><ExternalLink className="h-3.5 w-3.5" /></a>
                      )}
                      <ConfirmButton className="rounded p-1.5 text-outline hover:bg-rose-500/10 hover:text-rose-300" confirmText="Delete?" ariaLabel={`Delete ${c.name}`} onConfirm={() => void remove(c.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </ConfirmButton>
                    </td>
                  </tr>
                  {openId === c.id && (
                    <tr>
                      <td colSpan={7} className="px-3 pb-4 pt-2">
                        <div className="grid gap-4 rounded-xl border border-outline-variant bg-surface p-4 lg:grid-cols-[320px_1fr]">
                          <div className="space-y-2 text-xs">
                            <label className="block text-outline">Apply link
                              <input className={`${inputCls} mt-1 w-full`} defaultValue={c.applyLink} placeholder="https://..." maxLength={500}
                                onBlur={(e) => { if (e.target.value !== c.applyLink) void patch(c.id, { applyLink: e.target.value }); }} />
                            </label>
                            <label className="block text-outline">Location
                              <input className={`${inputCls} mt-1 w-full`} defaultValue={c.location} placeholder="e.g. Chennai / Bengaluru" maxLength={100}
                                onBlur={(e) => { if (e.target.value !== c.location) void patch(c.id, { location: e.target.value }); }} />
                            </label>
                            <label className="block text-outline">Deadline
                              <input type="date" className={`${inputCls} mt-1 w-full`} value={c.deadline ?? ''} onChange={(e) => void patch(c.id, { deadline: e.target.value || null })} />
                            </label>
                            <label className="block text-outline">Notes (eligibility, test pattern, contacts)
                              <textarea className={`${inputCls} mt-1 h-24 w-full`} defaultValue={c.notes} maxLength={4000}
                                onBlur={(e) => { if (e.target.value !== c.notes) void patch(c.id, { notes: e.target.value }); }} />
                            </label>
                          </div>
                          <QuestionBank company={c} onNotify={onNotify} onChange={() => void load()} />
                        </div>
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
  );
}
