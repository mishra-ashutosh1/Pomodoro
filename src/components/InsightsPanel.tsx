import React from 'react';
import { Lightbulb } from 'lucide-react';

interface InsightsPanelProps {
  insights: string[];
}

export const InsightsPanel: React.FC<InsightsPanelProps> = ({ insights }) => {
  return (
    <section
      aria-labelledby="insights-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center gap-2">
        <Lightbulb className="h-4 w-4 text-amber-500" aria-hidden="true" />
        <h2 id="insights-heading" className="text-sm font-bold text-slate-900 dark:text-white">
          Automated Insights
        </h2>
      </div>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {insights.map((text, idx) => (
          <li
            key={idx}
            className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300"
          >
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
};
