import { useEffect, useState, type ReactNode } from 'react';
import type { IpcResult } from '../shared/ipc';

export type Notify = (kind: 'success' | 'error', text: string) => void;

export interface PageProps {
  onNotify: Notify;
  onChanged: () => void;
}

/** Unwraps an IPC result; reports errors via notify and returns null on failure. */
export async function unwrap<T>(p: Promise<IpcResult<T>>, notify: Notify): Promise<T | null> {
  try {
    const res = await p;
    if (!res.ok) {
      notify('error', res.error.message);
      return null;
    }
    return res.data;
  } catch (e) {
    notify('error', e instanceof Error ? e.message : 'Request failed.');
    return null;
  }
}

export const inputCls =
  'rounded-lg border border-transparent bg-surface-container px-2.5 py-1.5 text-xs text-on-surface outline-none placeholder:text-outline transition hover:bg-surface-high focus:border-slate-600 focus:bg-surface-high';
export const btnCls =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-40';
export const ghostBtnCls =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1.5 text-xs font-medium text-on-surface transition hover:bg-surface-high disabled:opacity-40';

/** LeetCode-style difficulty colours. */
export const DIFFICULTY_TEXT: Record<string, string> = {
  Easy: 'text-easy',
  Medium: 'text-medium',
  Hard: 'text-hard',
};

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle: string; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold leading-8 text-on-surface">{title}</h1>
        <p className="mt-0.5 text-sm text-on-surface-variant">{subtitle}</p>
      </div>
      {actions}
    </header>
  );
}

export function Kpi({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: 'error' | 'success' | 'warn' }) {
  const color = tone === 'error' ? 'text-error' : tone === 'success' ? 'text-success' : tone === 'warn' ? 'text-tertiary' : 'text-on-surface';
  return (
    <article className="rounded-xl bg-surface-low p-4">
      <div className="text-xs font-medium text-on-surface-variant">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold leading-8 ${color}`}>{value}</div>
      {hint && <div className="text-[11px] text-outline">{hint}</div>}
    </article>
  );
}

export function KpiGrid({ children, cols = 4 }: { children: ReactNode; cols?: 3 | 4 | 6 }) {
  const c = cols === 6 ? 'xl:grid-cols-6' : cols === 3 ? 'xl:grid-cols-3' : 'xl:grid-cols-4';
  return <section className={`grid grid-cols-2 gap-4 ${c}`}>{children}</section>;
}

export function Panel({ title, right, children, className = '' }: { title?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl bg-surface-low p-4 ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-on-surface">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

const PILL: Record<string, string> = {
  success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
  warn: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
  error: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
  info: 'border-indigo-400/40 bg-indigo-500/10 text-indigo-200',
  muted: 'border-transparent bg-surface-high text-on-surface-variant',
};

export function Pill({ tone = 'muted', children }: { tone?: keyof typeof PILL; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${PILL[tone]}`}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-on-surface-variant">{children}</p>;
}

export function Bar({ pct, tone = 'primary' }: { pct: number; tone?: 'primary' | 'success' | 'warn' }) {
  const c = tone === 'success' ? 'bg-emerald-400' : tone === 'warn' ? 'bg-amber-400' : 'bg-indigo-400';
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-surface-high">
      <div className={`h-full ${c}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

/**
 * Two-step confirm button. Native window.confirm() is avoided on purpose: on Windows it can leave
 * Electron's text inputs and dropdowns unresponsive until the window is refocused.
 */
export function ConfirmButton({
  onConfirm,
  className,
  confirmText = 'Click again to confirm',
  title,
  ariaLabel,
  children,
}: {
  onConfirm: () => void;
  className: string;
  confirmText?: string;
  title?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      title={title}
      aria-label={ariaLabel}
      className={
        armed
          ? 'inline-flex items-center gap-1.5 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-300'
          : className
      }
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {armed ? confirmText : children}
    </button>
  );
}
