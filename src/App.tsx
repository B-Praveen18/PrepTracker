import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { TopNav } from './components/TopNav';
import { DashboardPage } from './modules/dashboard/DashboardPage';
import { AnalyticsPage } from './modules/analytics/AnalyticsPage';
import { CompaniesPage } from './modules/companies/CompaniesPage';
import { CollegeWorkPage } from './modules/college/CollegeWorkPage';
import { StudyCalendarPage } from './modules/calendar/StudyCalendarPage';
import { DailyTrackerPage } from './modules/daily/DailyTrackerPage';
import { DsaPracticePage } from './modules/dsa/DsaPracticePage';
import { RevisionTrackerPage } from './modules/revisions/RevisionTrackerPage';
import { SubjectTrackerPage } from './modules/subjects/SubjectTrackerPage';
import { SettingsPage } from './modules/settings/SettingsPage';
import type {
  AppInfo,
  AppSettings,
  BackupEntry,
  DailyCheckInInput,
  DashboardSummary,
  UpdateSettingsInput,
} from './shared/ipc';
import type { ModuleId } from './shared/modules';

interface BannerMessage {
  kind: 'success' | 'error';
  text: string;
}

export function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [banner, setBanner] = useState<BannerMessage | null>(null);

  const notify = useCallback(
    (kind: 'success' | 'error', text: string) => setBanner({ kind, text }),
    []
  );

  const hasBridge = typeof window !== 'undefined' && Boolean(window.preptrack);

  const loadAll = useCallback(async () => {
    if (!window.preptrack) {
      return;
    }
    setIsBusy(true);
    try {
      const [infoRes, summaryRes, settingsRes, backupsRes] = await Promise.all([
        window.preptrack.app.getInfo(),
        window.preptrack.dashboard.getSummary(),
        window.preptrack.settings.getAll(),
        window.preptrack.backup.list(),
      ]);

      if (!infoRes.ok) {
        setBanner({ kind: 'error', text: infoRes.error.message });
        return;
      }
      setAppInfo(infoRes.data);

      if (summaryRes.ok) setSummary(summaryRes.data);
      if (settingsRes.ok) setSettings(settingsRes.data);
      if (backupsRes.ok) setBackups(backupsRes.data);

      const firstErr = [summaryRes, settingsRes, backupsRes].find((r) => !r.ok);
      if (firstErr && !firstErr.ok) {
        setBanner({ kind: 'error', text: firstErr.error.message });
      }
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to communicate with main process.',
      });
    } finally {
      setIsBusy(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const pageProps = { onNotify: notify, onChanged: () => void loadAll() };

  const handleSaveCheckIn = async (input: DailyCheckInInput) => {
    setIsBusy(true);
    try {
      const res = await window.preptrack.dashboard.saveDailyCheckIn(input);
      if (!res.ok) {
        setBanner({ kind: 'error', text: res.error.message });
        return;
      }
      setBanner({
        kind: 'success',
        text: 'Check-in saved.',
      });
      await loadAll();
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveSettings = async (input: UpdateSettingsInput) => {
    setIsBusy(true);
    try {
      const res = await window.preptrack.settings.update(input);
      if (!res.ok) {
        setBanner({ kind: 'error', text: res.error.message });
        return;
      }
      setSettings(res.data);
      setBanner({ kind: 'success', text: 'Settings saved.' });
      await loadAll();
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateBackup = async (label?: string) => {
    setIsBusy(true);
    try {
      const res = await window.preptrack.backup.create(label);
      if (!res.ok) {
        setBanner({ kind: 'error', text: res.error.message });
        return;
      }
      setBanner({
        kind: 'success',
        text: appInfo?.platform === 'web' ? 'Backup downloaded. Keep the file somewhere safe (Drive, email or a pen drive).' : 'Backup saved.',
      });
      await loadAll();
    } finally {
      setIsBusy(false);
    }
  };

  const handleRestoreBackup = async (fileName: string) => {
    setIsBusy(true);
    try {
      const res = await window.preptrack.backup.restore(fileName);
      if (!res.ok) {
        setBanner({ kind: 'error', text: res.error.message });
        return;
      }
      setBanner({
        kind: 'success',
        text: 'Your data was restored from the backup. A copy of what you had before was saved first, just in case.',
      });
      await loadAll();
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetData = async () => {
    setIsBusy(true);
    try {
      const res = await window.preptrack.web?.resetData();
      if (res && !res.ok) {
        setBanner({ kind: 'error', text: res.error.message });
        return;
      }
      setBanner({ kind: 'success', text: 'Your data was reset. The built-in subjects and problems are back; start a new plan from the Dashboard.' });
      await loadAll();
    } finally {
      setIsBusy(false);
    }
  };

  const handleExportBackup = async () => {
    setIsBusy(true);
    try {
      const res = await window.preptrack.backup.exportToFile();
      if (!res.ok) {
        setBanner({ kind: 'error', text: res.error.message });
        return;
      }
      if (!res.data.canceled && res.data.exportedPath) {
        setBanner({
          kind: 'success',
          text: appInfo?.platform === 'web' ? 'Backup downloaded. Keep the file somewhere safe (Drive, email or a pen drive).' : `Backup saved to ${res.data.exportedPath}`,
        });
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleImportBackup = async () => {
    setIsBusy(true);
    try {
      const res = await window.preptrack.backup.importFromFile();
      if (!res.ok) {
        setBanner({ kind: 'error', text: res.error.message });
        return;
      }
      if (!res.data.canceled && res.data.restore) {
        setBanner({
          kind: 'success',
          text: `Your data was restored from ${res.data.restore.restoredFrom}.`,
        });
        await loadAll();
      }
    } finally {
      setIsBusy(false);
    }
  };

  if (!hasBridge) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 p-6 text-slate-200">
        <div className="max-w-md rounded-xl border border-amber-500/40 bg-slate-900 p-6 text-sm">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <AlertTriangle className="h-5 w-5" />
            Electron Desktop Runtime Required
          </div>
          <p className="mt-2 text-slate-400">
            PrepTrack must be launched as the Windows desktop application. The secure{' '}
            <code className="text-slate-200">window.preptrack</code> IPC bridge is unavailable in
            a standalone browser tab.
          </p>
        </div>
      </div>
    );
  }



  return (
    <div className="flex h-full flex-col bg-surface text-on-surface">
      <TopNav
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        appInfo={appInfo}
        onQuickBackup={() => handleCreateBackup('quick')}
        onRefresh={loadAll}
        isBusy={isBusy}
      />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1400px] px-4 py-6">
          {banner && (
            <div
              className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
                banner.kind === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              <span className="flex items-center gap-2">
                {banner.kind === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                )}
                <span>{banner.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="rounded p-1 hover:bg-white/10"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeModule === 'dashboard' && (
            <DashboardPage
              appInfo={appInfo}
              summary={summary}
              onSaveCheckIn={handleSaveCheckIn}
              onNavigateModule={setActiveModule}
              onNotify={notify}
              onChanged={() => void loadAll()}
              isBusy={isBusy}
            />
          )}

          {activeModule === 'settings' && (
            <SettingsPage
              appInfo={appInfo}
              settings={settings}
              backups={backups}
              onSaveSettings={handleSaveSettings}
              onCreateBackup={handleCreateBackup}
              onRestoreBackup={handleRestoreBackup}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetData={window.preptrack.web ? handleResetData : undefined}
              onOpenBackupsFolder={async () => {
                await window.preptrack.app.openBackupsFolder();
              }}
              isBusy={isBusy}
            />
          )}

          {activeModule === 'subject-tracker' && <SubjectTrackerPage {...pageProps} />}
          {activeModule === 'dsa-practice' && <DsaPracticePage {...pageProps} />}
          {activeModule === 'revision-tracker' && (
            <RevisionTrackerPage {...pageProps} onNavigate={setActiveModule} />
          )}
          {activeModule === 'daily-tracker' && <DailyTrackerPage {...pageProps} />}
          {activeModule === 'study-calendar' && <StudyCalendarPage {...pageProps} />}
          {activeModule === 'college-work' && <CollegeWorkPage {...pageProps} />}
          {activeModule === 'companies' && <CompaniesPage {...pageProps} />}
          {activeModule === 'analytics' && <AnalyticsPage {...pageProps} />}
        </div>
      </main>
    </div>
  );
}

export default App;
