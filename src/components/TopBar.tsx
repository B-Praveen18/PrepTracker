import { HardDriveDownload, RefreshCw, WifiOff } from 'lucide-react';
import type { RegisteredModule } from '../modules/registry';

interface TopBarProps {
  module: RegisteredModule;
  onQuickBackup: () => Promise<void>;
  onRefresh: () => Promise<void>;
  isBusy: boolean;
}

export function TopBar({ module, onQuickBackup, onRefresh, isBusy }: TopBarProps) {
  return (
    <header className="flex shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950/80 px-6 py-4">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-lg font-semibold text-white">{module.name}</h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/25">
            <WifiOff className="h-3 w-3" />
            Offline Local DB
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-400">{module.shortDescription}</p>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
          Refresh
        </button>
        <button
          type="button"
          onClick={() => void onQuickBackup()}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          <HardDriveDownload className="h-3.5 w-3.5" />
          Backup Now
        </button>
      </div>
    </header>
  );
}
