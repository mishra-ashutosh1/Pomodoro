import React from 'react';
import { Target } from 'lucide-react';
import { SessionRecord } from '../types/pomodoro';
import { formatHumanDuration, formatLocalDate } from '../utils/time';

interface GoalProgressCardProps {
  sessions: SessionRecord[];
  dailyGoalSessions: number;
}

export const GoalProgressCard: React.FC<GoalProgressCardProps> = ({ sessions, dailyGoalSessions }) => {
  const todayStr = formatLocalDate(new Date());
  const todayCompleted = sessions.filter(
    (s) => s.type === 'focus' && s.status === 'completed' && s.date === todayStr
  ).length;

  const pct = Math.min(100, Math.round((todayCompleted / Math.max(1, dailyGoalSessions)) * 100));

  // Weekly summary (last 7 days)
  const now = new Date();
  const weekDates = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12, 0, 0);
    weekDates.add(formatLocalDate(dt));
  }
  const weekSessions = sessions.filter((s) => s.type === 'focus' && weekDates.has(s.date));
  const weekCompleted = weekSessions.filter((s) => s.status === 'completed').length;
  const weekFocusSec = weekSessions.reduce((acc, s) => acc + s.actualFocusedDurationSec, 0);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <Target className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Daily Focus Goal</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {todayCompleted} of {dailyGoalSessions} completed today ({pct}%)
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">7-Day Summary</p>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {weekCompleted} sessions · {formatHumanDuration(weekFocusSec)}
          </p>
        </div>
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="h-full rounded-full bg-rose-600 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </section>
  );
};
