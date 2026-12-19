import React, { useState } from 'react';
import { AlertCircle, ArrowLeftRight, HelpCircle, PhoneOff, Sparkles } from 'lucide-react';
import { DistractionCategory, MicroActivityKind, MicroEvent } from '../types/pomodoro';

interface MicroActivityBarProps {
  disabled: boolean;
  microEvents: MicroEvent[];
  onLog: (kind: MicroActivityKind, category?: DistractionCategory) => void;
}

const CATEGORIES: Array<{ id: DistractionCategory; label: string }> = [
  { id: 'phone', label: 'Phone' },
  { id: 'people', label: 'People' },
  { id: 'noise', label: 'Noise' },
  { id: 'thoughts', label: 'Thoughts' },
  { id: 'other', label: 'Other' },
];

export const MicroActivityBar: React.FC<MicroActivityBarProps> = ({ disabled, microEvents, onLog }) => {
  const [selectedCat, setSelectedCat] = useState<DistractionCategory>('phone');

  const buttons: Array<{
    kind: MicroActivityKind;
    label: string;
    needsCategory: boolean;
    icon: React.ReactNode;
    tone: string;
  }> = [
    {
      kind: 'distracted',
      label: 'Distracted',
      needsCategory: true,
      icon: <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />,
      tone: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
    },
    {
      kind: 'context_switch',
      label: 'Context switch',
      needsCategory: false,
      icon: <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />,
      tone: 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
    },
    {
      kind: 'interruption',
      label: 'Interruption',
      needsCategory: true,
      icon: <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      tone: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300',
    },
    {
      kind: 'got_stuck',
      label: 'Got stuck',
      needsCategory: false,
      icon: <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      tone: 'border-purple-200 bg-purple-50 text-purple-800 hover:bg-purple-100 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-300',
    },
    {
      kind: 'breakthrough',
      label: 'Breakthrough',
      needsCategory: false,
      icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />,
      tone: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    },
  ];

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/80">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          One-Tap Micro-Activity Log ({microEvents.length})
        </span>
        <div className="flex items-center gap-1.5">
          <label htmlFor="distraction-cat-select" className="text-xs text-slate-500 dark:text-slate-400">
            Category:
          </label>
          <select
            id="distraction-cat-select"
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value as DistractionCategory)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {buttons.map((b) => (
          <button
            key={b.kind}
            type="button"
            disabled={disabled}
            onClick={() => onLog(b.kind, b.needsCategory ? selectedCat : undefined)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${b.tone}`}
          >
            {b.icon}
            <span>{b.label}</span>
          </button>
        ))}
      </div>

      {microEvents.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
          {microEvents.slice(-5).map((ev) => (
            <span
              key={ev.id}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              {ev.kind.replace('_', ' ')}
              {ev.category ? ` (${ev.category})` : ''} ·{' '}
              {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
