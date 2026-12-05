import { useState } from 'react';
import { HardDriveDownload, Menu, RefreshCw, X } from 'lucide-react';
import type { AppInfo } from '../shared/ipc';
import type { ModuleId } from '../shared/modules';
import { REGISTERED_MODULES } from '../modules/registry';

/** Short labels for the top bar (the full module name is kept as the tooltip). */
const SHORT_LABEL: Record<ModuleId, string> = {
  dashboard: 'Dashboard',
  'daily-tracker': 'Daily',
  'dsa-practice': 'Problems',
  'subject-tracker': 'Subjects',
  'revision-tracker': 'Revisions',
  'study-calendar': 'Calendar',
  'college-work': 'College',
  companies: 'Companies',
  analytics: 'Analytics',
  settings: 'Settings',
};

interface TopNavProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  appInfo: AppInfo | null;
  onQuickBackup: () => Promise<void>;
  onRefresh: () => Promise<void>;
  isBusy: boolean;
}

/** LeetCode-style top navigation: logo, module links, and a couple of icon actions. */
export function TopNav({ activeModule, onSelectModule, appInfo, onQuickBackup, onRefresh, isBusy }: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isWeb = appInfo?.platform === 'web';
  const select = (id: ModuleId) => {
    onSelectModule(id);
    setMenuOpen(false);
  };
  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition hover:bg-surface-high hover:text-on-surface disabled:opacity-40';

  return (
    <header className="relative z-30 shrink-0 border-b border-outline-variant bg-surface-low">
      <div className="mx-auto flex h-[52px] max-w-[1200px] items-center gap-3 px-4">
        <button type="button" onClick={() => select('dashboard')} className="flex shrink-0 items-center gap-2" aria-label="PrepTrack home">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-sm font-black text-surface">P</span>
          <span className="text-[15px] font-semibold text-on-surface">PrepTrack</span>
        </button>

        <nav className="ml-3 hidden h-full items-stretch gap-0.5 xl:flex" aria-label="Primary">
          {REGISTERED_MODULES.map((mod) => {
            const active = mod.id === activeModule;
            return (
              <button
                key={mod.id}
                type="button"
                title={mod.name}
                data-nav={mod.id}
                onClick={() => select(mod.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative px-2 text-[14px] transition ${
                  active ? 'font-medium text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {SHORT_LABEL[mod.id]}
                {active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <span className="mr-2 hidden text-[11px] text-outline 2xl:inline">{isWeb ? 'Saved in this browser' : 'Works offline'}</span>
          <button type="button" className={iconBtn} onClick={() => void onRefresh()} disabled={isBusy} title="Refresh" aria-label="Refresh">
            <RefreshCw className={`h-4 w-4 ${isBusy ? 'animate-spin' : ''}`} />
          </button>
          <button type="button" className={iconBtn} onClick={() => void onQuickBackup()} disabled={isBusy} title={isWeb ? 'Download a backup' : 'Back up now'} aria-label="Backup now">
            <HardDriveDownload className="h-4 w-4" />
          </button>
          <button type="button" className={`${iconBtn} xl:hidden`} onClick={() => setMenuOpen((v) => !v)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="absolute inset-x-0 top-full border-b border-outline-variant bg-surface-low p-2 shadow-xl xl:hidden" aria-label="Menu">
          {REGISTERED_MODULES.map((mod) => {
            const Icon = mod.icon;
            const active = mod.id === activeModule;
            return (
              <button
                key={mod.id}
                type="button"
                title={mod.name}
                data-nav={mod.id}
                onClick={() => select(mod.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm ${
                  active ? 'bg-surface-high font-medium text-on-surface' : 'text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-primary' : ''}`} />
                {mod.name}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
