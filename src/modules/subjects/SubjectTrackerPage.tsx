import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ConfirmButton } from '../../components/ui';
import type {
  SubjectRecord,
  TopicPriority,
  TopicRecord,
  TopicStatus,
} from '../../shared/ipc';

interface SubjectTrackerPageProps {
  onNotify: (kind: 'success' | 'error', text: string) => void;
  onChanged: () => void;
}

const STATUS_LABEL: Record<TopicStatus, string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
};
const STATUS_STYLE: Record<TopicStatus, string> = {
  pending: 'border-slate-700 text-slate-300',
  in_progress: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
  completed: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
};
const NEXT_STATUS: Record<TopicStatus, TopicStatus> = {
  pending: 'in_progress',
  in_progress: 'completed',
  completed: 'pending',
};
const CATEGORIES = ['Core CS', 'Aptitude', 'Language', 'Projects', 'HR / Soft Skills'];

const inputCls =
  'rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-indigo-400';
const btnCls =
  'inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-400 disabled:opacity-50';

export function SubjectTrackerPage({ onNotify, onChanged }: SubjectTrackerPageProps) {
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [topics, setTopics] = useState<TopicRecord[]>([]);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [newTopic, setNewTopic] = useState('');
  const [newPriority, setNewPriority] = useState<TopicPriority>('medium');
  const [statusFilter, setStatusFilter] = useState<TopicStatus | 'all'>('all');

  const fail = useCallback(
    (message: string) => onNotify('error', message),
    [onNotify]
  );

  const loadSubjects = useCallback(async () => {
    const res = await window.preptrack.subjects.list();
    if (!res.ok) return fail(res.error.message);
    const sorted = [...res.data].sort((a, b) => a.name.localeCompare(b.name));
    setSubjects(sorted);
    setSelectedId((cur) => (cur !== null && sorted.some((s) => s.id === cur) ? cur : sorted[0]?.id ?? null));
  }, [fail]);

  const loadTopics = useCallback(
    async (subjectId: number | null) => {
      if (subjectId === null) return setTopics([]);
      const res = await window.preptrack.topics.list(subjectId);
      if (!res.ok) return fail(res.error.message);
      setTopics(res.data);
    },
    [fail]
  );

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);
  useEffect(() => {
    void loadTopics(selectedId);
  }, [selectedId, loadTopics]);

  const refresh = async () => {
    await Promise.all([loadSubjects(), loadTopics(selectedId)]);
    onChanged();
  };

  const selected = subjects.find((s) => s.id === selectedId) ?? null;

  const addSubject = async (e: FormEvent) => {
    e.preventDefault();
    const res = await window.preptrack.subjects.create({ name: newName, category: newCategory });
    if (!res.ok) return fail(res.error.message);
    setNewName('');
    setSelectedId(res.data.id);
    await refresh();
  };

  const removeSubject = async (s: SubjectRecord) => {
    const res = await window.preptrack.subjects.delete(s.id);
    if (!res.ok) return fail(res.error.message);
    await refresh();
  };

  const setConfidence = async (s: SubjectRecord, confidenceLevel: number) => {
    const res = await window.preptrack.subjects.update({ id: s.id, confidenceLevel });
    if (!res.ok) return fail(res.error.message);
    await refresh();
  };

  const addTopic = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedId === null) return;
    const res = await window.preptrack.topics.create({
      subjectId: selectedId,
      title: newTopic,
      priority: newPriority,
    });
    if (!res.ok) return fail(res.error.message);
    setNewTopic('');
    await refresh();
  };

  const patchTopic = async (id: number, patch: { status?: TopicStatus; priority?: TopicPriority }) => {
    const res = await window.preptrack.topics.update({ id, ...patch });
    if (!res.ok) return fail(res.error.message);
    await refresh();
  };

  const removeTopic = async (id: number) => {
    const res = await window.preptrack.topics.delete(id);
    if (!res.ok) return fail(res.error.message);
    await refresh();
  };

  const visibleTopics = topics.filter((t) => statusFilter === 'all' || t.status === statusFilter);
  const pct = (s: SubjectRecord) =>
    s.topicCount === 0 ? 0 : Math.round((s.completedTopicCount / s.topicCount) * 100);

  const totalTopics = subjects.reduce((n, s) => n + s.topicCount, 0);
  const doneTopics = subjects.reduce((n, s) => n + s.completedTopicCount, 0);
  const avgConfidence =
    subjects.length === 0
      ? '—'
      : (subjects.reduce((n, s) => n + s.confidenceLevel, 0) / subjects.length).toFixed(1);
  const kpis: [string, string][] = [
    ['Active subjects', String(subjects.length)],
    ['Total topics', String(totalTopics)],
    ['Completed topics', totalTopics ? `${doneTopics} (${Math.round((doneTopics / totalTopics) * 100)}%)` : '0'],
    ['Avg confidence', subjects.length ? `${avgConfidence}/5` : '—'],
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-[28px] font-semibold leading-9 text-on-surface">Subject Tracker</h1>
        <p className="text-sm text-on-surface-variant">
          Manage placement subjects, topic checklists and confidence.
        </p>
      </header>
      <section aria-label="Subject summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map(([label, value]) => (
          <article key={label} className="rounded-xl border border-outline-variant bg-surface-low p-4">
            <div className="text-xs font-medium text-on-surface-variant">{label}</div>
            <div className="mt-1 font-display text-[28px] font-semibold leading-9 text-on-surface">
              {value}
            </div>
          </article>
        ))}
      </section>
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      {/* Subjects */}
      <section className="space-y-3">
        <form onSubmit={addSubject} className="flex gap-2">
          <input
            className={`${inputCls} min-w-0 flex-1`}
            placeholder="New subject (e.g. DBMS)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={100}
          />
          <select className={inputCls} value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button className={btnCls} disabled={!newName.trim()} aria-label="Add subject">
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>

        {subjects.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-800 p-4 text-xs text-slate-400">
            No subjects yet. Add OS, DBMS, CN, OOP, System Design…
          </p>
        )}
        {subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSelectedId(s.id)}
            className={`w-full rounded-xl border p-3 text-left transition ${
              s.id === selectedId
                ? 'border-indigo-400/60 bg-indigo-500/10'
                : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between text-sm font-medium text-white">
              <span className="truncate">{s.name}</span>
              <span className="text-xs text-slate-400">{pct(s)}%</span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {s.category} · {s.completedTopicCount}/{s.topicCount} topics
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full bg-indigo-400" style={{ width: `${pct(s)}%` }} />
            </div>
          </button>
        ))}
      </section>

      {/* Topics */}
      <section className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        {!selected ? (
          <p className="text-xs text-slate-400">Select or add a subject to manage its topics.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">{selected.name}</h2>
                <div className="text-xs text-slate-400">
                  {selected.category} · {pct(selected)}% complete
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <label className="flex items-center gap-1.5">
                  Confidence
                  <select
                    className={inputCls}
                    value={selected.confidenceLevel}
                    onChange={(e) => void setConfidence(selected, Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}/5
                      </option>
                    ))}
                  </select>
                </label>
                <ConfirmButton
                  className="rounded p-1.5 text-rose-300 hover:bg-rose-500/10"
                  confirmText={`Delete subject and ${selected.topicCount} topics?`}
                  ariaLabel="Delete subject"
                  onConfirm={() => void removeSubject(selected)}
                >
                  <Trash2 className="h-4 w-4" />
                </ConfirmButton>
              </div>
            </div>

            <form onSubmit={addTopic} className="mt-4 flex flex-wrap gap-2">
              <input
                className={`${inputCls} min-w-[200px] flex-1`}
                placeholder="Add topic (e.g. Normalization)"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                maxLength={200}
              />
              <select
                className={inputCls}
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TopicPriority)}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <button className={btnCls} disabled={!newTopic.trim()}>
                <Plus className="h-3.5 w-3.5" /> Add topic
              </button>
            </form>

            <div className="mt-4 flex gap-1.5 text-xs">
              {(['all', 'pending', 'in_progress', 'completed'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`rounded-full border px-2.5 py-1 ${
                    statusFilter === f
                      ? 'border-indigo-400/60 bg-indigo-500/10 text-indigo-200'
                      : 'border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f === 'all' ? 'All' : STATUS_LABEL[f]}
                </button>
              ))}
            </div>

            <ul className="mt-3 divide-y divide-slate-800">
              {visibleTopics.length === 0 && (
                <li className="py-4 text-xs text-slate-500">No topics match.</li>
              )}
              {visibleTopics.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => void patchTopic(t.id, { status: NEXT_STATUS[t.status] })}
                    title="Click to advance status"
                    className={`w-24 shrink-0 rounded-full border px-2 py-0.5 text-[11px] ${STATUS_STYLE[t.status]}`}
                  >
                    {STATUS_LABEL[t.status]}
                  </button>
                  <span
                    className={`min-w-0 flex-1 truncate text-sm ${
                      t.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-100'
                    }`}
                  >
                    {t.title}
                  </span>
                  <select
                    className={inputCls}
                    value={t.priority}
                    onChange={(e) => void patchTopic(t.id, { priority: e.target.value as TopicPriority })}
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void removeTopic(t.id)}
                    className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
                    aria-label={`Delete ${t.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
    </div>
  );
}
