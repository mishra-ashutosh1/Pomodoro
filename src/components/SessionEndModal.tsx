import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PendingSessionSummary } from '../hooks/useTimer';
import { formatHumanDuration } from '../utils/time';

interface SessionEndModalProps {
  pending: PendingSessionSummary | null;
  onSubmit: (accomplishment: string, energyAfter: number | null) => void;
  onSkip: () => void;
}

export const SessionEndModal: React.FC<SessionEndModalProps> = ({ pending, onSubmit, onSkip }) => {
  const [accomplishment, setAccomplishment] = useState('');
  const [energyAfter, setEnergyAfter] = useState<number | null>(null);

  if (!pending) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(accomplishment, energyAfter);
    setAccomplishment('');
    setEnergyAfter(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-end-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-6 w-6 text-emerald-500" aria-hidden="true" />
          <div>
            <h2 id="session-end-title" className="text-lg font-bold text-slate-900 dark:text-white">
              {pending.isEarlyStop ? 'Session Stopped Early' : 'Focus Session Complete'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Focused for {formatHumanDuration(pending.record.actualFocusedDurationSec)}
              {pending.record.taskTag ? ` · ${pending.record.taskTag}` : ''}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              What did you accomplish? (optional)
            </span>
            <input
              type="text"
              autoFocus
              placeholder="e.g., Finished API validation & wrote unit tests"
              value={accomplishment}
              onChange={(e) => setAccomplishment(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Energy After (1–5)</span>
            <div className="mt-1.5 flex items-center gap-2" role="group" aria-label="Energy level after session">
              {[1, 2, 3, 4, 5].map((lvl) => {
                const selected = energyAfter === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergyAfter(selected ? null : lvl)}
                    aria-pressed={selected}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold transition-colors ${
                      selected
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setAccomplishment('');
              setEnergyAfter(null);
              onSkip();
            }}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Skip
          </button>
          <button
            type="submit"
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Save & Continue
          </button>
        </div>
      </form>
    </div>
  );
};
