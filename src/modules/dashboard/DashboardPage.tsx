import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, Download, Save, ShieldCheck, Upload } from 'lucide-react';
import { Bar, ConfirmButton, Kpi, KpiGrid, Panel, btnCls, ghostBtnCls, inputCls, unwrap, type Notify } from '../../components/ui';
import { fmtDate, fmtMinutes } from '../../lib/format';
import { PLAN_LENGTHS, describePlan, planStatus, shiftDays } from '../../lib/plan';
import type {
  AppInfo,
  CollegeListResult,
  CompanyListResult,
  DailyCheckInInput,
  DailyDayResult,
  DashboardSummary,
  DsaListResult,
  RevisionStats,
  SubjectRecord,
} from '../../shared/ipc';
import type { ModuleId } from '../../shared/modules';
import { ResourceCards } from './ResourceCards';

interface DashboardPageProps {
  appInfo: AppInfo | null;
  summary: DashboardSummary | null;
  onSaveCheckIn: (input: DailyCheckInInput) => Promise<void>;
  onNavigateModule: (id: ModuleId) => void;
  onNotify: Notify;
  onChanged: () => void;
  isBusy: boolean;
}

const SUBJECT_BLURB: Record<string, string> = {
  OOP: 'Pillars, SOLID, design patterns',
  DBMS: 'Keys, normalization, transactions, indexes',
  'Operating Systems': 'Processes, scheduling, memory, deadlocks',
  'Computer Networks': 'OSI, TCP/IP, HTTP, DNS',
  'SQL Practice': 'Joins, window functions, query patterns',
  Aptitude: 'Quant, logical reasoning, verbal',
  'Projects & Resume': 'Resume, GitHub, project explanation',
  'HR & Communication': 'Introductions, STAR answers, interviews',
  'System Design': 'LLD (parking lot, library) and HLD basics',
  'Java Fundamentals': 'JVM, collections, HashMap, threads, streams',
  'C++ Fundamentals': 'Pointers, OOP in C++, STL, smart pointers',
  'Tools & SE Basics': 'Git, Linux, SDLC, Agile, testing, cloud',
};

/** Days since an ISO timestamp, counted in local calendar days. */
function daysSince(iso: string, today: string): number {
  const d = new Date(iso);
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const [y1, m1, d1] = local.split('-').map(Number);
  const [y2, m2, d2] = today.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2, 12).getTime() - new Date(y1, m1 - 1, d1, 12).getTime()) / 86_400_000);
}

/**
 * Website only: explains that there is no login and that progress lives in this browser, shows when the
 * last backup was downloaded, and offers one-click backup / restore.
 */
function DataNotice({
  lastBackupAt,
  today,
  persisted,
  onBackup,
  onRestore,
}: {
  lastBackupAt: string | null;
  today: string;
  persisted: boolean;
  onBackup: () => void;
  onRestore: () => void;
}) {
  const age = lastBackupAt ? daysSince(lastBackupAt, today) : null;
  const stale = age === null || age > 7;
  const backupText =
    age === null
      ? 'You have not downloaded a backup yet.'
      : age === 0
        ? 'Last backup: today.'
        : `Last backup: ${age} ${age === 1 ? 'day' : 'days'} ago.`;
  return (
    <section
      aria-label="How your data is stored"
      className={`rounded-xl border p-4 ${stale ? 'border-amber-500/40 bg-amber-500/5' : 'border-outline-variant bg-surface-low'}`}
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
        <ShieldCheck className="h-4 w-4 text-success" />
        No login needed. Your progress is saved only in this browser.
      </div>
      <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-xs leading-relaxed text-on-surface-variant md:grid-cols-3">
        <li>
          <b className="font-medium text-on-surface">Private.</b> There is no account and nothing is sent to a server. Nobody else
          can see your data.
        </li>
        <li>
          <b className="font-medium text-on-surface">This device only.</b> Another browser, another device or a private/incognito
          window starts empty. Use a backup file to move your progress.
        </li>
        <li>
          <b className="font-medium text-on-surface">Can be erased.</b> Clearing &quot;cookies and site data&quot; for this site
          deletes your progress. Clearing only cached images and files does not.
        </li>
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-outline-variant pt-3 text-xs">
        <span className={`flex items-center gap-1.5 ${stale ? 'text-amber-300' : 'text-on-surface-variant'}`}>
          {stale && <AlertTriangle className="h-3.5 w-3.5" />}
          {backupText} {stale && 'Download one now and then, and keep it somewhere safe (Drive, email, a pen drive).'}
        </span>
        <span className="text-outline">
          · {persisted ? 'Browser storage is protected.' : 'Your browser may clear site data if the disk gets full.'}
        </span>
        <span className="ml-auto flex gap-2">
          <button type="button" className={btnCls} onClick={onBackup}>
            <Download className="h-3.5 w-3.5" /> Download backup
          </button>
          <button type="button" className={ghostBtnCls} onClick={onRestore}>
            <Upload className="h-3.5 w-3.5" /> Restore from file
          </button>
        </span>
      </div>
    </section>
  );
}

export function DashboardPage({ appInfo, summary, onSaveCheckIn, onNavigateModule, onNotify, onChanged, isBusy }: DashboardPageProps) {
  const [studyMinutes, setStudyMinutes] = useState(90);
  const [dsaSolvedCount, setDsaSolvedCount] = useState(2);
  const [focusScore, setFocusScore] = useState(4);
  const [mood, setMood] = useState<DailyCheckInInput['mood']>('focused');
  const [notes, setNotes] = useState('');

  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [day, setDay] = useState<DailyDayResult | null>(null);
  const [dsa, setDsa] = useState<DsaListResult['stats'] | null>(null);
  const [rev, setRev] = useState<RevisionStats | null>(null);
  const [college, setCollege] = useState<CollegeListResult['stats'] | null>(null);
  const [companies, setCompanies] = useState<CompanyListResult | null>(null);

  // Plan settings form (defaults to the saved plan, or today + 90 days).
  const savedStart = summary?.settings.planStartDate ?? '';
  const savedDays = summary?.settings.planDays ?? 0;
  const [planStart, setPlanStart] = useState('');
  const [planDays, setPlanDays] = useState(90);
  const [savingPlan, setSavingPlan] = useState(false);
  useEffect(() => {
    if (!summary) return;
    setPlanStart(savedStart || summary.todayDate);
    if (savedDays) setPlanDays(savedDays);
  }, [summary, savedStart, savedDays]);

  const startPlan = async () => {
    if (!planStart) return;
    setSavingPlan(true);
    try {
      const r = await unwrap(window.preptrack.plan.loadStarter({ days: planDays, startDate: planStart }), onNotify);
      if (r) {
        onNotify('success', describePlan(r, planStart));
        onChanged();
      }
    } finally {
      setSavingPlan(false);
    }
  };

  useEffect(() => {
    if (summary?.todayLog) {
      setStudyMinutes(summary.todayLog.studyMinutes);
      setDsaSolvedCount(summary.todayLog.dsaSolvedCount);
      setFocusScore(summary.todayLog.focusScore);
      setMood(summary.todayLog.mood);
      setNotes(summary.todayLog.notes);
    }
  }, [summary?.todayLog]);

  // Everything below is read from the same tables as the module pages.
  useEffect(() => {
    if (!summary || !window.preptrack) return;
    let cancelled = false;
    void (async () => {
      const p = window.preptrack;
      const [s, d, dsaRes, r, c, co] = await Promise.all([
        p.subjects.list(), p.daily.getDay(summary.todayDate), p.dsa.list(), p.revisions.list(), p.college.list(), p.companies.list(),
      ]);
      if (cancelled) return;
      if (s.ok) setSubjects([...s.data].sort((a, b) => a.name.localeCompare(b.name)));
      if (d.ok) setDay(d.data);
      if (dsaRes.ok) setDsa(dsaRes.data.stats);
      if (r.ok) setRev(r.data.stats);
      if (c.ok) setCollege(c.data.stats);
      if (co.ok) setCompanies(co.data);
    })();
    return () => {
      cancelled = true;
    };
  }, [summary]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!summary) return;
    await onSaveCheckIn({ logDate: summary.todayDate, studyMinutes, dsaSolvedCount, focusScore, mood, notes });
  };

  const name = summary?.settings.profileName;
  const greeting = name && name !== 'Candidate' ? `Welcome back, ${name}` : 'Welcome to PrepTrack';
  const isWeb = appInfo?.platform === 'web';
  const downloadBackup = async () => {
    const r = await unwrap(window.preptrack.backup.exportToFile(), onNotify);
    if (r && !r.canceled) {
      onNotify('success', 'Backup downloaded. Keep the file somewhere safe; use Restore from file in Settings to bring it back.');
      onChanged();
    }
  };

  const status = planStatus(savedStart, savedDays, summary?.todayDate ?? '');
  const tasksDone = day?.tasks.filter((t) => t.status === 'completed').length ?? 0;
  const tasksTotal = day?.tasks.filter((t) => t.status !== 'skipped').length ?? 0;
  const goalPct = day && day.goalMinutes ? Math.round((day.totalMinutes / day.goalMinutes) * 100) : 0;
  const revisionsNow = (rev?.dueToday ?? 0) + (rev?.overdue ?? 0);
  const dsaPct = dsa && dsa.total ? Math.round((dsa.solved / dsa.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <ResourceCards />

      {/* About + plan status */}
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="rounded-xl border border-outline-variant bg-surface-low p-6">
          <h2 className="text-2xl font-semibold text-on-surface">{greeting}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
            PrepTrack is a free placement preparation tracker for engineering students. It gives you a
            ready-made day-by-day plan across the subjects companies actually test, and it remembers what you have
            learned so you revise it at the right time.
          </p>
          <ul className="mt-4 grid gap-2 text-sm text-on-surface-variant sm:grid-cols-2">
            <li className="flex gap-2"><span className="text-primary">1.</span> DSA every day: two quick problems at first, then one harder problem a day.</li>
            <li className="flex gap-2"><span className="text-primary">2.</span> One core concept: OOP, DBMS, OS or Networks.</li>
            <li className="flex gap-2"><span className="text-primary">3.</span> 30 minutes of aptitude, plus a weekday slot for Java or C++, SQL, system design or tools.</li>
            <li className="flex gap-2"><span className="text-primary">4.</span> Revision on Day 2, 7, 15 and 30 for everything you finish.</li>
          </ul>
        </section>

        <section className="rounded-xl border border-outline-variant bg-surface-low p-6">
          <div className="text-xs font-medium text-on-surface-variant">Your study plan</div>
          {status.kind === 'active' && (
            <>
              <div className="mt-1 font-display text-[32px] font-semibold leading-10 text-on-surface">
                Day {status.day} <span className="text-lg font-medium text-outline">of {status.total}</span>
              </div>
              <div className="my-2"><Bar pct={Math.round((status.day / status.total) * 100)} /></div>
              <div className="text-[11px] text-outline">Started {fmtDate(status.startDate)}</div>
            </>
          )}
          {status.kind === 'upcoming' && (
            <div className="mt-1 text-base font-semibold text-on-surface">
              Starts in {status.inDays} {status.inDays === 1 ? 'day' : 'days'}
              <div className="text-[11px] font-normal text-outline">Day 1 is {fmtDate(status.startDate)}</div>
            </div>
          )}
          {status.kind === 'finished' && (
            <div className="mt-1 text-base font-semibold text-on-surface">
              Plan finished on {fmtDate(status.endDate)}
              <div className="text-[11px] font-normal text-outline">Pick a new start date to plan the next round.</div>
            </div>
          )}
          {status.kind === 'none' && (
            <div className="mt-1 text-base font-semibold text-on-surface">No plan started yet</div>
          )}

          <div className="mt-4 space-y-2 rounded-lg border border-outline-variant bg-surface p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 text-on-surface-variant">
                Start
                <input type="date" className={inputCls} value={planStart} onChange={(e) => e.target.value && setPlanStart(e.target.value)} aria-label="Dashboard plan start date" />
              </label>
              <select className={inputCls} value={planDays} onChange={(e) => setPlanDays(Number(e.target.value))} aria-label="Dashboard plan length">
                {PLAN_LENGTHS.map((n) => <option key={n} value={n}>{n} days</option>)}
              </select>
            </div>
            {planStart && (
              <p className="text-[11px] leading-relaxed text-outline">
                Day 1 = {fmtDate(planStart)} → Day {planDays} = {fmtDate(shiftDays(planStart, planDays - 1))}.
                {status.kind !== 'none' && ' Unfinished tasks move to the new dates; finished work is kept.'}
              </p>
            )}
            <ConfirmButton
              className={`${btnCls} w-full`}
              confirmText={status.kind === 'none' ? `Click again to start ${planDays}-day plan` : 'Click again to update the plan'}
              onConfirm={() => void startPlan()}
            >
              {savingPlan ? 'Building plan...' : status.kind === 'none' ? 'Start plan' : 'Update plan'}
            </ConfirmButton>
          </div>

          {status.kind !== 'none' && (
            <button type="button" className={`${ghostBtnCls} mt-3 w-full`} onClick={() => onNavigateModule('daily-tracker')}>
              Open today&apos;s plan <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </section>
      </div>

      {isWeb && summary && (
        <DataNotice
          lastBackupAt={summary.lastBackupAt}
          today={summary.todayDate}
          persisted={Boolean(appInfo?.storagePersisted)}
          onBackup={() => void downloadBackup()}
          onRestore={() => onNavigateModule('settings')}
        />
      )}

      <KpiGrid>
        <article className="rounded-xl border border-outline-variant bg-surface-low p-4">
          <div className="text-xs font-medium text-on-surface-variant">Studied today</div>
          <div className="mt-1 font-display text-[28px] font-semibold leading-9 text-on-surface">{fmtMinutes(day?.totalMinutes ?? 0)}</div>
          <div className="mb-1 text-[11px] text-outline">Goal {fmtMinutes(day?.goalMinutes ?? 0)}</div>
          <Bar pct={goalPct} tone={goalPct >= 100 ? 'success' : 'primary'} />
        </article>
        <Kpi label="Current streak" value={`${day?.streak ?? 0} ${day?.streak === 1 ? 'day' : 'days'}`} tone="success" />
        <Kpi label="DSA solved" value={`${dsa?.solved ?? 0}/${dsa?.total ?? 0}`} hint={`${dsaPct}% of the problem bank`} />
        <Kpi
          label="Revisions to do"
          value={revisionsNow}
          hint={rev?.overdue ? `${rev.overdue} overdue` : 'Due today or overdue'}
          tone={rev?.overdue ? 'error' : revisionsNow ? 'warn' : undefined}
        />
      </KpiGrid>

      {/* Today + check-in */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel
          title="Today's plan"
          right={
            <button type="button" className={ghostBtnCls} onClick={() => onNavigateModule('daily-tracker')}>
              Open Daily Tracker
            </button>
          }
        >
          {!day || day.tasks.length === 0 ? (
            <p className="text-xs text-on-surface-variant">
              {status.kind === 'upcoming'
                ? `Nothing for today. Your plan starts on ${fmtDate(status.startDate)}.`
                : status.kind === 'finished'
                  ? 'Your plan is finished. Set a new start date in "Your study plan" to plan the next round.'
                  : 'Nothing planned for today yet. Set a start date in "Your study plan" above and click Start plan.'}
            </p>
          ) : (
            <>
              <div className="mb-2 text-[11px] text-outline">{tasksDone} of {tasksTotal} done</div>
              <ul className="divide-y divide-slate-800">
                {day.tasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-2.5 py-2 text-sm">
                    {t.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-600" />
                    )}
                    <span className={`min-w-0 flex-1 truncate ${t.status === 'completed' || t.status === 'skipped' ? 'text-slate-500 line-through' : 'text-on-surface'}`}>
                      {t.title}
                    </span>
                    <span className="shrink-0 text-[11px] text-outline">{fmtMinutes(t.estimatedMinutes)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 rounded-xl border border-outline-variant bg-surface-low p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-on-surface">Daily check-in</h2>
              <p className="text-xs text-on-surface-variant">A quick note on how today went ({summary?.todayDate ?? ''}).</p>
            </div>
            {summary?.todayLog && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Saved
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="text-on-surface-variant">Study minutes</span>
              <input type="number" min={0} max={1440} value={studyMinutes} onChange={(e) => setStudyMinutes(Number(e.target.value))} className={`${inputCls} mt-1 w-full`} />
            </label>
            <label className="block">
              <span className="text-on-surface-variant">DSA solved</span>
              <input type="number" min={0} max={500} value={dsaSolvedCount} onChange={(e) => setDsaSolvedCount(Number(e.target.value))} className={`${inputCls} mt-1 w-full`} />
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Focus (1-5)</span>
              <select value={focusScore} onChange={(e) => setFocusScore(Number(e.target.value))} className={`${inputCls} mt-1 w-full`}>
                <option value={1}>1 - Distracted</option>
                <option value={2}>2 - Low</option>
                <option value={3}>3 - Moderate</option>
                <option value={4}>4 - High</option>
                <option value={5}>5 - Deep flow</option>
              </select>
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Mood</span>
              <select value={mood} onChange={(e) => setMood(e.target.value as DailyCheckInInput['mood'])} className={`${inputCls} mt-1 w-full`}>
                <option value="focused">Focused</option>
                <option value="steady">Steady</option>
                <option value="energized">Energized</option>
                <option value="tired">Tired</option>
              </select>
            </label>
          </div>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000}
            placeholder="e.g. Finished arrays basics and revised OS scheduling" className={`${inputCls} w-full`} />
          <div className="flex items-center justify-between gap-3">
            <button type="submit" disabled={isBusy || !summary} className={btnCls}>
              <Save className="h-3.5 w-3.5" /> Save check-in
            </button>
            {summary && summary.recentLogs.length > 0 && (
              <span className="truncate text-[11px] text-outline">
                Last: {summary.recentLogs[0].logDate} · {summary.recentLogs[0].studyMinutes} min
              </span>
            )}
          </div>
        </form>
      </div>

      {/* What you will study */}
      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-on-surface">What you&apos;ll study</h2>
            <p className="text-xs text-on-surface-variant">Core subjects and placement skills, with your progress in each.</p>
          </div>
          <button type="button" className={ghostBtnCls} onClick={() => onNavigateModule('subject-tracker')}>All subjects</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <button type="button" onClick={() => onNavigateModule('dsa-practice')} className="rounded-xl border border-outline-variant bg-surface-low p-4 text-left transition hover:border-indigo-400/50">
            <div className="flex items-center justify-between text-sm font-semibold text-on-surface"><span>DSA Practice</span><span className="text-xs font-normal text-on-surface-variant">{dsaPct}%</span></div>
            <div className="mt-0.5 text-[11px] text-outline">Arrays to DP · {dsa?.solved ?? 0}/{dsa?.total ?? 0} solved</div>
            <div className="mt-3"><Bar pct={dsaPct} tone="success" /></div>
          </button>
          {subjects.map((s) => {
            const pct = s.topicCount ? Math.round((s.completedTopicCount / s.topicCount) * 100) : 0;
            return (
              <button key={s.id} type="button" onClick={() => onNavigateModule('subject-tracker')} className="rounded-xl border border-outline-variant bg-surface-low p-4 text-left transition hover:border-indigo-400/50">
                <div className="flex items-center justify-between text-sm font-semibold text-on-surface"><span className="truncate">{s.name}</span><span className="text-xs font-normal text-on-surface-variant">{pct}%</span></div>
                <div className="mt-0.5 truncate text-[11px] text-outline">{SUBJECT_BLURB[s.name] ?? s.category} · {s.completedTopicCount}/{s.topicCount} topics</div>
                <div className="mt-3"><Bar pct={pct} /></div>
              </button>
            );
          })}
          <button type="button" onClick={() => onNavigateModule('college-work')} className="rounded-xl border border-outline-variant bg-surface-low p-4 text-left transition hover:border-indigo-400/50">
            <div className="flex items-center justify-between text-sm font-semibold text-on-surface"><span>College Work</span><span className="text-xs font-normal text-on-surface-variant">{college?.pending ?? 0} pending</span></div>
            <div className="mt-0.5 text-[11px] text-outline">Assignments, labs and exams for your semester</div>
            <div className="mt-3 text-[11px] text-on-surface-variant">
              {college?.overdue ? <span className="text-error">{college.overdue} overdue · </span> : null}
              {college?.dueThisWeek ?? 0} due in the next 7 days
            </div>
          </button>
          <button type="button" onClick={() => onNavigateModule('companies')} className="rounded-xl border border-outline-variant bg-surface-low p-4 text-left transition hover:border-indigo-400/50">
            <div className="flex items-center justify-between text-sm font-semibold text-on-surface"><span>Companies</span><span className="text-xs font-normal text-on-surface-variant">{companies?.stats.total ?? 0} tracked</span></div>
            <div className="mt-0.5 text-[11px] text-outline">Placement drives, rounds and interview questions</div>
            <div className="mt-3 text-[11px] text-on-surface-variant">
              {(() => {
                const next = companies?.companies.find((x) => x.daysToDeadline !== null && x.daysToDeadline >= 0 && (x.status === 'interested' || x.status === 'applied'));
                return next ? <>Next deadline: <span className="text-primary">{next.name}</span> in {next.daysToDeadline} {next.daysToDeadline === 1 ? 'day' : 'days'}</> : `${companies?.stats.offers ?? 0} offers · ${companies?.stats.inProgress ?? 0} in progress`;
              })()}
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
