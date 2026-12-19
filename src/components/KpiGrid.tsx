import React from 'react';
import { KpiMetrics } from '../utils/analytics';
import { formatHumanDuration } from '../utils/time';

interface KpiGridProps {
  kpis: KpiMetrics;
}

export const KpiGrid: React.FC<KpiGridProps> = ({ kpis }) => {
  const cards = [
    { label: 'Total Focus Time', value: formatHumanDuration(kpis.totalFocusSec), sub: `${kpis.totalFocusSessions} focus sessions` },
    { label: 'Sessions Completed', value: String(kpis.sessionsCompleted), sub: `of ${kpis.totalFocusSessions} started` },
    { label: 'Completion Rate', value: `${kpis.completionRate}%`, sub: 'Completed vs. stopped' },
    { label: 'Current Streak', value: `${kpis.currentStreak}d`, sub: 'Consecutive focus days' },
    { label: 'Longest Streak', value: `${kpis.longestStreak}d`, sub: 'Personal best' },
    { label: 'Avg Session Length', value: formatHumanDuration(kpis.avgSessionLengthSec), sub: 'Active focused time' },
    { label: 'Avg Interruptions', value: String(kpis.avgInterruptionsPerSession), sub: 'Per focus session' },
  ];

  return (
    <section aria-label="Key performance indicators" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {cards.map((c) => (
        <div
          key={c.label}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{c.label}</p>
          <p className="font-mono-timer mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{c.value}</p>
          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{c.sub}</p>
        </div>
      ))}
    </section>
  );
};
