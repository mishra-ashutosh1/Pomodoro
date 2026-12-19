import React from 'react';
import { BarChart3, Clock, FileUp, HelpCircle, Moon, Settings, Sun, Monitor } from 'lucide-react';
import { ThemePreference } from '../hooks/useTheme';

export type ActiveTab = 'timer' | 'analytics' | 'import_export';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  themePreference: ThemePreference;
  onCycleTheme: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  sessionCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  themePreference,
  onCycleTheme,
  onOpenSettings,
  onOpenHelp,
  sessionCount,
}) => {
  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    { id: 'timer', label: 'Timer', icon: <Clock className="h-4 w-4" aria-hidden="true" /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" aria-hidden="true" /> },
    { id: 'import_export', label: 'Import / Export', icon: <FileUp className="h-4 w-4" aria-hidden="true" /> },
  ];

  const themeIcon =
    themePreference === 'dark' ? (
      <Moon className="h-4 w-4" aria-hidden="true" />
    ) : themePreference === 'light' ? (
      <Sun className="h-4 w-4" aria-hidden="true" />
    ) : (
      <Monitor className="h-4 w-4" aria-hidden="true" />
    );

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">Cadence</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sessionCount} {sessionCount === 1 ? 'session' : 'sessions'} logged locally
            </p>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="order-3 flex w-full items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900 sm:order-none sm:w-auto"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 sm:flex-initial sm:px-3 sm:py-1.5 sm:text-sm ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCycleTheme}
            title={`Theme: ${themePreference} (click to switch)`}
            aria-label={`Switch theme, current: ${themePreference}`}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {themeIcon}
            <span className="hidden capitalize sm:inline">{themePreference}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Timer settings"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="How to use Cadence"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};
