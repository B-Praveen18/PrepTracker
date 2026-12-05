import { Database, ShieldCheck } from 'lucide-react';
import type { AppInfo } from '../shared/ipc';
import type { ModuleId } from '../shared/modules';
import { REGISTERED_MODULES } from '../modules/registry';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  appInfo: AppInfo | null;
}

export function Sidebar({ activeModule, onSelectModule, appInfo }: SidebarProps) {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900/80">
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
          <span className="text-base font-bold tracking-tight">P✓</span>
        </div>
        <div>
          <div className="text-sm font-semibold tracking-tight text-white">PrepTrack</div>
          <div className="text-xs text-slate-400">Offline Desktop v{appInfo?.appVersion ?? '0.1.0'}</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary modules">
        {REGISTERED_MODULES.map((mod) => {
          const Icon = mod.icon;
          const isActive = mod.id === activeModule;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onSelectModule(mod.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                isActive
                  ? 'bg-indigo-500/15 font-medium text-indigo-200 ring-1 ring-indigo-400/30'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-indigo-300' : 'text-slate-400'}`}
                />
                <span>{mod.name}</span>
              </span>
              {mod.status === 'foundation-ready' && (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  Schema
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-slate-800 p-4 text-xs">
        <div className="flex items-center gap-2 text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>100% Offline • Context Isolated</span>
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <Database className="h-4 w-4 shrink-0 text-slate-400" />
          <span>
            SQLite{' '}
            {appInfo?.databaseStatus === 'connected'
              ? `v${appInfo.schemaVersion} Ready`
              : 'Connecting...'}
          </span>
        </div>
      </div>
    </aside>
  );
}
