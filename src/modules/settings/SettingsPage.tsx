import { useEffect, useState, type FormEvent } from 'react';
import { ConfirmButton } from '../../components/ui';
import {
  ArchiveRestore,
  Download,
  FolderOpen,
  HardDriveDownload,
  Save,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import type {
  AppInfo,
  AppSettings,
  BackupEntry,
  UpdateSettingsInput,
} from '../../shared/ipc';

interface SettingsPageProps {
  appInfo: AppInfo | null;
  settings: AppSettings | null;
  backups: BackupEntry[];
  onSaveSettings: (input: UpdateSettingsInput) => Promise<void>;
  onCreateBackup: (label?: string) => Promise<void>;
  onRestoreBackup: (fileName: string) => Promise<void>;
  onExportBackup: () => Promise<void>;
  onImportBackup: () => Promise<void>;
  onOpenBackupsFolder: () => Promise<void>;
  /** Browser build only. */
  onResetData?: () => Promise<void>;
  isBusy: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsPage({
  appInfo,
  settings,
  backups,
  onSaveSettings,
  onCreateBackup,
  onRestoreBackup,
  onExportBackup,
  onImportBackup,
  onOpenBackupsFolder,
  onResetData,
  isBusy,
}: SettingsPageProps) {
  const isWeb = appInfo?.platform === 'web';
  const [profileName, setProfileName] = useState('Candidate');
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [targetDate, setTargetDate] = useState('');
  const [dailyStudyGoalMinutes, setDailyStudyGoalMinutes] = useState(180);
  const [dailyDsaGoal, setDailyDsaGoal] = useState(3);
  const [interviewLanguage, setInterviewLanguage] = useState<'java' | 'cpp'>('java');
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(true);
  const [autoBackupRetention, setAutoBackupRetention] = useState(10);
  const [backupLabel, setBackupLabel] = useState('');
  const [confirmRestoreFile, setConfirmRestoreFile] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setProfileName(settings.profileName);
      setTargetRole(settings.targetRole);
      setTargetDate(settings.targetDate);
      setDailyStudyGoalMinutes(settings.dailyStudyGoalMinutes);
      setDailyDsaGoal(settings.dailyDsaGoal);
      setInterviewLanguage(settings.interviewLanguage);
      setAutoBackupEnabled(settings.autoBackupEnabled);
      setAutoBackupRetention(settings.autoBackupRetention);
    }
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSaveSettings({
      profileName,
      targetRole,
      targetDate,
      dailyStudyGoalMinutes,
      dailyDsaGoal,
      interviewLanguage,
      autoBackupEnabled,
      autoBackupRetention,
    });
  };

  return (
    <div className="space-y-6">
      {/* Placement & Backup Settings Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/70 p-6"
      >
        <div>
          <h2 className="text-base font-semibold text-white">Profile &amp; goals</h2>
          <p className="text-xs text-slate-400">
            Saved {isWeb ? 'in this browser' : 'on this computer'}. Your daily goals drive the progress bars and the Dashboard.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs">
            <span className="text-slate-300">Profile Name</span>
            <input
              type="text"
              required
              maxLength={80}
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="text-slate-300">Target Role</span>
            <input
              type="text"
              required
              maxLength={100}
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="text-slate-300">Target Placement Date</span>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="text-slate-300">Daily Study Goal (minutes)</span>
            <input
              type="number"
              min={15}
              max={960}
              value={dailyStudyGoalMinutes}
              onChange={(e) => setDailyStudyGoalMinutes(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="text-slate-300">Daily DSA Goal (problems)</span>
            <input
              type="number"
              min={1}
              max={50}
              value={dailyDsaGoal}
              onChange={(e) => setDailyDsaGoal(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="text-slate-300">Interview language</span>
            <select
              value={interviewLanguage}
              onChange={(e) => setInterviewLanguage(e.target.value === 'cpp' ? 'cpp' : 'java')}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="java">Java</option>
              <option value="cpp">C++</option>
            </select>
            <span className="mt-1 block text-[11px] text-slate-500">The plan schedules this language&apos;s fundamentals. Reload your plan after changing it.</span>
          </label>

          {!isWeb && (
          <label className="block text-xs">
            <span className="text-slate-300">Automatic backups to keep</span>
            <input
              type="number"
              min={1}
              max={60}
              value={autoBackupRetention}
              onChange={(e) => setAutoBackupRetention(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </label>
          )}
        </div>

        {!isWeb && (
        <label className="flex items-center gap-2.5 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={autoBackupEnabled}
            onChange={(e) => setAutoBackupEnabled(e.target.checked)}
            className="shrink-0"
          />
          <span>Back up automatically once a day when the app starts</span>
        </label>
        )}

        <div>
          <button
            type="submit"
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save Settings
          </button>
        </div>
      </form>

      {/* Local Backup & Restore Manager */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-white">
              Backup &amp; restore
            </h2>
            {isWeb ? (
              <p className="text-xs text-slate-400">
                Your data lives <strong className="text-slate-200">only in this browser</strong>. Clearing site data erases
                it, and it does not sync to other devices. Download a backup file now and then, and use Import to restore
                it here or on another device.
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Backups are saved in{' '}
                <code className="text-slate-300">{appInfo?.backupsDir ?? 'userData/backups'}</code>.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {!isWeb && (
            <button
              type="button"
              onClick={() => void onOpenBackupsFolder()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Open Folder
            </button>
            )}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onExportBackup()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {isWeb ? 'Download backup' : 'Export backup file'}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onImportBackup()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Restore from file
            </button>
          </div>
        </div>

        {!isWeb && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            maxLength={64}
            value={backupLabel}
            onChange={(e) => setBackupLabel(e.target.value)}
            placeholder="Optional backup label (e.g., before-mock-week)"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={isBusy}
            onClick={async () => {
              await onCreateBackup(backupLabel || undefined);
              setBackupLabel('');
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <HardDriveDownload className="h-4 w-4" />
            Create backup now
          </button>
        </div>
        )}

        {onResetData && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-slate-300">
            <span>Start over: erase everything you entered in this browser and restore the starter content.</span>
            <ConfirmButton
              className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/10"
              confirmText="Click again to erase my data"
              onConfirm={() => void onResetData()}
            >
              Reset my data
            </ConfirmButton>
          </div>
        )}

        {!isWeb && (
        <div className="overflow-hidden rounded-lg border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400">
              <tr>
                <th className="px-4 py-2.5 font-medium">Snapshot File</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Size</th>
                <th className="px-4 py-2.5 font-medium">Created</th>
                <th className="px-4 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 bg-slate-900/40">
              {backups.length > 0 ? (
                backups.map((b) => (
                  <tr key={b.fileName} className="hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono text-slate-200">{b.fileName}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                        {b.backupType}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">{formatBytes(b.sizeBytes)}</td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {new Date(b.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {!b.existsOnDisk ? (
                        <span className="text-slate-500">Missing on disk</span>
                      ) : confirmRestoreFile === b.fileName ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setConfirmRestoreFile(null);
                              await onRestoreBackup(b.fileName);
                            }}
                            className="inline-flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-600"
                          >
                            <ShieldAlert className="h-3 w-3" />
                            Confirm Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRestoreFile(null)}
                            className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmRestoreFile(b.fileName)}
                          className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                        >
                          <ArchiveRestore className="h-3 w-3" />
                          Restore
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No backups created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        )}
      </div>
    </div>
  );
}
