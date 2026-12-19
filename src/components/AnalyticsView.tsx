import React, { useMemo, useState } from 'react';
import { Download, FilterX } from 'lucide-react';
import { SessionRecord, SessionType } from '../types/pomodoro';
import { AnalyticsFilter, computeAnalytics, filterSessions } from '../utils/analytics';
import { buildExportFilename, sessionsToCsv, triggerFileDownload } from '../utils/exportData';
import { ChartsGrid } from './ChartsGrid';
import { GoalProgressCard } from './GoalProgressCard';
import { InsightsPanel } from './InsightsPanel';
import { KpiGrid } from './KpiGrid';

interface AnalyticsViewProps {
  sessions: SessionRecord[];
  dailyGoalSessions: number;
  isDark: boolean;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ sessions, dailyGoalSessions, isDark }) => {
  const [filter, setFilter] = useState<AnalyticsFilter>({
    startDate: '',
    endDate: '',
    taskTag: '',
    sessionType: 'all',
  });

  const uniqueTags = useMemo(() => {
    const set = new Set<string>();
    for (const s of sessions) {
      set.add(s.taskTag.trim() || 'Untagged');
    }
    return Array.from(set).sort();
  }, [sessions]);

  const filteredSessions = useMemo(() => filterSessions(sessions, filter), [sessions, filter]);
  const summary = useMemo(() => computeAnalytics(sessions, filter), [sessions, filter]);

  const handleExportFilteredCsv = () => {
    const csv = sessionsToCsv(filteredSessions);
    const filename = buildExportFilename(filteredSessions, 'csv', 'pomodoro-filtered');
    triggerFileDownload(csv, filename, 'text/csv;charset=utf-8');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Filter Bar */}
      <section
        aria-label="Analytics filters"
        className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">From</span>
            <input
              type="date"
              value={filter.startDate}
              onChange={(e) => setFilter({ ...filter, startDate: e.target.value })}
              className="mt-1 block rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">To</span>
            <input
              type="date"
              value={filter.endDate}
              onChange={(e) => setFilter({ ...filter, endDate: e.target.value })}
              className="mt-1 block rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Task / Project</span>
            <select
              value={filter.taskTag}
              onChange={(e) => setFilter({ ...filter, taskTag: e.target.value })}
              className="mt-1 block rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Tags</option>
              {uniqueTags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Session Type</span>
            <select
              value={filter.sessionType}
              onChange={(e) => setFilter({ ...filter, sessionType: e.target.value as SessionType | 'all' })}
              className="mt-1 block rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">All Types</option>
              <option value="focus">Focus</option>
              <option value="short_break">Short Break</option>
              <option value="long_break">Long Break</option>
            </select>
          </label>

          {(filter.startDate || filter.endDate || filter.taskTag || filter.sessionType !== 'all') && (
            <button
              type="button"
              onClick={() => setFilter({ startDate: '', endDate: '', taskTag: '', sessionType: 'all' })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleExportFilteredCsv}
          disabled={filteredSessions.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Filtered CSV ({filteredSessions.length})
        </button>
      </section>

      <KpiGrid kpis={summary.kpis} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <GoalProgressCard sessions={sessions} dailyGoalSessions={dailyGoalSessions} />
        <InsightsPanel insights={summary.insights} />
      </div>

      <ChartsGrid summary={summary} isDark={isDark} />
    </div>
  );
};
