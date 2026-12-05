import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Database,
  FolderOpen,
  HardDrive,
  Lock,
  Save,
} from 'lucide-react';
import type {
  AppInfo,
  DailyCheckInInput,
  DashboardSummary,
} from '../../shared/ipc';
import type { ModuleId } from '../../shared/modules';
import { REGISTERED_MODULES } from '../registry';

interface DashboardPageProps {
  appInfo: AppInfo | null;
  summary: DashboardSummary | null;
  onSaveCheckIn: (input: DailyCheckInInput) => Promise<void>;
  onNavigateModule: (id: ModuleId) => void;
  onOpenUserData: () => Promise<void>;
  isBusy: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DashboardPage({
  appInfo,
  summary,
  onSaveCheckIn,
  onNavigateModule,
  onOpenUserData,
  isBusy,
}: DashboardPageProps) {
  const [studyMinutes, setStudyMinutes] = useState(90);
  const [dsaSolvedCount, setDsaSolvedCount] = useState(2);
  const [focusScore, setFocusScore] = useState(4);
  const [mood, setMood] = useState<DailyCheckInInput['mood']>('focused');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (summary?.todayLog) {
      setStudyMinutes(summary.todayLog.studyMinutes);
      setDsaSolvedCount(summary.todayLog.dsaSolvedCount);
      setFocusScore(summary.todayLog.focusScore);
      setMood(summary.todayLog.mood);
      setNotes(summary.todayLog.notes);
    }
  }, [summary?.todayLog]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!summary) return;
    await onSaveCheckIn({
      logDate: summary.todayDate,
      studyMinutes,
      dsaSolvedCount,
      focusScore,
      mood,
      notes,
    });
  };

  const countForModule = (id: ModuleId): string => {
    if (!summary) return '—';
    switch (id) {
      case 'daily-tracker':
        return `${summary.counts.dailyLogs} logs`;
      case 'dsa-practice':
        return `${summary.counts.dsaProblems} problems`;
      case 'subject-tracker':
        return `${summary.counts.subjects} subjects`;
      case 'revision-tracker':
        return `${summary.counts.revisionItems} items`;
      case 'study-calendar':
        return `${summary.counts.studySessions} sessions`;
      case 'settings':
        return `${summary.counts.backups} backups`;
      default:
        return 'Ready';
    }
  };

  return (
    <div className="space-y-6">
      {/* Architecture & Database Health Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>SQLite Storage</span>
            <Database className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-xl font-semibold text-white">
            Schema v{appInfo?.schemaVersion ?? 1}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Size: {formatBytes(appInfo?.databaseSizeBytes ?? 0)} • WAL Mode Active
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Security Boundary</span>
            <Lock className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-xl font-semibold text-white">Sandboxed IPC</div>
          <div className="mt-1 text-xs text-slate-400">
            Context Isolation ON • Node Integration OFF
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Local Backups</span>
            <HardDrive className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-xl font-semibold text-white">
            {summary?.counts.backups ?? 0} Snapshots
          </div>
          <div className="mt-1 truncate text-xs text-slate-400">
            Last:{' '}
            {summary?.lastBackupAt
              ? new Date(summary.lastBackupAt).toLocaleString()
              : 'Pending'}
          </div>
        </div>
      </div>

      {/* UserData Location Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            App User-Data Database Path (Outside Install Directory)
          </div>
          <div className="mt-1 truncate font-mono text-xs text-indigo-200">
            {appInfo?.databasePath ?? 'Loading...'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void onOpenUserData()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          Open Data Folder
        </button>
      </div>

      {/* Local Persistence Check-In + Recent Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Today&apos;s Offline Check-In ({summary?.todayDate ?? '—'})
              </h2>
              <p className="text-xs text-slate-400">
                Saves directly to local SQLite via IPC to verify offline persistence.
              </p>
            </div>
            {summary?.todayLog && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Saved
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="text-slate-300">Study Minutes</span>
              <input
                type="number"
                min={0}
                max={1440}
                value={studyMinutes}
                onChange={(e) => setStudyMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-slate-300">DSA Solved</span>
              <input
                type="number"
                min={0}
                max={500}
                value={dsaSolvedCount}
                onChange={(e) => setDsaSolvedCount(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-slate-300">Focus Score (1–5)</span>
              <select
                value={focusScore}
                onChange={(e) => setFocusScore(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value={1}>1 — Distracted</option>
                <option value={2}>2 — Low</option>
                <option value={3}>3 — Moderate</option>
                <option value={4}>4 — High</option>
                <option value={5}>5 — Deep Flow</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="text-slate-300">Mood</span>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as DailyCheckInInput['mood'])}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="focused">Focused</option>
                <option value="steady">Steady</option>
                <option value="energized">Energized</option>
                <option value="tired">Tired</option>
              </select>
            </label>
          </div>

          <label className="block text-xs">
            <span className="text-slate-300">Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Completed DP on trees and revised OS paging..."
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={isBusy || !summary}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save Check-In to SQLite
          </button>
        </form>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-sm font-semibold text-white">Recent Persisted Check-Ins</h2>
          <p className="text-xs text-slate-400">
            Stored in <code className="text-slate-300">daily_logs</code> and preserved across
            app restarts and backups.
          </p>

          <div className="mt-4 space-y-2.5">
            {summary && summary.recentLogs.length > 0 ? (
              summary.recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-medium text-slate-200">
                    <span>{log.logDate}</span>
                    <span className="text-indigo-300">
                      {log.studyMinutes} min • {log.dsaSolvedCount} DSA • Focus {log.focusScore}/5
                    </span>
                  </div>
                  {log.notes && (
                    <p className="mt-1 text-slate-400 line-clamp-2">{log.notes}</p>
                  )}
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                No check-ins recorded yet. Save today&apos;s check-in on the left to test local
                SQLite persistence.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 8-Module Architecture Readiness Grid */}
      <div>
        <h2 className="text-sm font-semibold text-white">Module Architecture</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          All 8 placement preparation modules are backed by versioned SQLite tables and typed IPC.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {REGISTERED_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigateModule(mod.id)}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-left transition hover:border-indigo-500/40 hover:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-indigo-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        mod.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {mod.status === 'active' ? 'Active' : 'Foundation Ready'}
                    </span>
                  </div>
                  <div className="mt-3 text-sm font-semibold text-white">{mod.name}</div>
                  <div className="mt-1 text-xs text-slate-400">{mod.shortDescription}</div>
                </div>
                <div className="mt-3 border-t border-slate-800/80 pt-2 text-[11px] text-slate-500">
                  DB: {countForModule(mod.id)}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
