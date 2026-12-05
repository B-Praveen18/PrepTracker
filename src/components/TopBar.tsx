import { HardDriveDownload, Menu, RefreshCw, WifiOff } from 'lucide-react';
import type { RegisteredModule } from '../modules/registry';

interface TopBarProps {
  module: RegisteredModule;
  onQuickBackup: () => Promise<void>;
  onRefresh: () => Promise<void>;
  isBusy: boolean;
  isWeb?: boolean;
  onMenu?: () => void;
}

export function TopBar({ module, onQuickBackup, onRefresh, isBusy, isWeb = false, onMenu }: TopBarProps) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/80 px-4 py-3 sm:px-6 sm:py-4">
      {onMenu && (
        <button type="button" onClick={onMenu} aria-label="Open menu" className="rounded-lg border border-slate-700 p-2 text-slate-200 lg:hidden">
          <Menu className="h-4 w-4" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-lg font-semibold text-white">{module.name}</h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/25">
            <WifiOff className="h-3 w-3" />
            {isWeb ? 'Saved in this browser' : 'Offline Local DB'}
          </span>
        </div>
        <p className="mt-0.5 hidden text-xs text-slate-400 sm:block">{module.shortDescription}</p>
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
