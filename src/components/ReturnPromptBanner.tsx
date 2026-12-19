import React, { useState } from 'react';
import { EyeOff } from 'lucide-react';
import { DistractionCategory, MicroEvent } from '../types/pomodoro';
import { formatHumanDuration } from '../utils/time';

interface ReturnPromptBannerProps {
  awayEvents: MicroEvent[];
  onResolve: (eventId: string, resolution: 'break' | 'distraction', category?: DistractionCategory) => void;
}

export const ReturnPromptBanner: React.FC<ReturnPromptBannerProps> = ({ awayEvents, onResolve }) => {
  const [category, setCategory] = useState<DistractionCategory>('other');

  if (awayEvents.length === 0) return null;
  const ev = awayEvents[0];

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <div className="flex items-center gap-2.5">
        <EyeOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <span>
          Welcome back! You were away for <strong>{formatHumanDuration(ev.durationSec ?? 0)}</strong>. Was that a break or a distraction?
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Distraction category for away time"
          value={category}
          onChange={(e) => setCategory(e.target.value as DistractionCategory)}
          className="rounded-md border border-amber-300 bg-white px-2 py-1 text-xs text-slate-800 dark:border-amber-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="other">Other</option>
          <option value="phone">Phone</option>
          <option value="people">People</option>
          <option value="noise">Noise</option>
          <option value="thoughts">Thoughts</option>
        </select>
        <button
          type="button"
          onClick={() => onResolve(ev.id, 'break')}
          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          Break
        </button>
        <button
          type="button"
          onClick={() => onResolve(ev.id, 'distraction', category)}
          className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700"
        >
          Distraction
        </button>
      </div>
    </div>
  );
};
