import React from 'react';
import { Trash2 } from 'lucide-react';
import { SessionRecord } from '../types/pomodoro';
import { formatHumanDuration } from '../utils/time';

interface SessionHistoryListProps {
  sessions: SessionRecord[];
  onDelete: (id: string) => void;
}

export const SessionHistoryList: React.FC<SessionHistoryListProps> = ({ sessions, onDelete }) => {
  const recent = sessions.slice(0, 8);

  return (
    <section aria-labelledby="recent-sessions-heading" className="mt-8">
      <h2 id="recent-sessions-heading" className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Recent Sessions ({sessions.length} total)
      </h2>

      {recent.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          No sessions logged yet. Start your first Pomodoro above!
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {recent.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="flex items-center gap-3">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: s.tagColor || '#3b82f6' }}
                  aria-hidden="true"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {s.taskTag || (s.type === 'focus' ? 'Focus Session' : s.type === 'short_break' ? 'Short Break' : 'Long Break')}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        s.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : s.status === 'interrupted'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {s.status}
                    </span>
                    {s.mode === 'stopwatch' && (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        stopwatch
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {s.date} · {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
                    {formatHumanDuration(s.actualFocusedDurationSec)}
                    {s.distractionCount > 0 ? ` · ${s.distractionCount} distractions` : ''}
                    {s.accomplishment ? ` · "${s.accomplishment}"` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDelete(s.id)}
                aria-label={`Delete session ${s.taskTag || s.date}`}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
