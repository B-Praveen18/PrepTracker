import { ArrowLeft, CheckCircle2, Database, Layers } from 'lucide-react';
import type { RegisteredModule } from '../registry';

interface ModuleBlueprintPageProps {
  module: RegisteredModule;
  onBackToDashboard: () => void;
}

export function ModuleBlueprintPage({
  module,
  onBackToDashboard,
}: ModuleBlueprintPageProps) {
  const Icon = module.icon;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                Foundation Ready • UI Scheduled Next
              </span>
              <h2 className="mt-1 text-lg font-semibold text-white">{module.name}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-300">{module.shortDescription}</p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Database className="h-3.5 w-3.5 text-emerald-400" />
              Prepared SQLite Tables
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-200">
              {module.tables.map((table) => (
                <li key={table} className="flex items-center gap-2 font-mono">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{table}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Layers className="h-3.5 w-3.5 text-indigo-400" />
              Planned Offline Capabilities
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              {module.plannedCapabilities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
