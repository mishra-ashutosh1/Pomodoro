import { useCallback, useEffect, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { Footer } from './components/Footer';
import { ActiveTab, Header } from './components/Header';
import { ImportExportView } from './components/ImportExportView';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsModal } from './components/SettingsModal';
import { TimerView } from './components/TimerView';
import { ThemePreference, useTheme } from './hooks/useTheme';
import { ActiveTimerState, PersistedStore, SessionRecord, TimerSettings } from './types/pomodoro';
import { loadStore, saveStore } from './utils/storage';

export function App() {
  const [store, setStore] = useState<PersistedStore>(() => loadStore());
  const [activeTab, setActiveTab] = useState<ActiveTab>('timer');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(() => !store.onboardingDismissed);

  const { isDark } = useTheme(store.themePreference);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const handleCycleTheme = () => {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(store.themePreference) + 1) % order.length];
    setStore((prev) => ({ ...prev, themePreference: next }));
  };

  const handleActiveTimerChange = useCallback((activeTimer: ActiveTimerState | null) => {
    setStore((prev) => ({ ...prev, activeTimer }));
  }, []);

  const handleSessionLogged = useCallback((session: SessionRecord) => {
    setStore((prev) => {
      const nextSessions = [session, ...prev.sessions];
      const tagName = session.taskTag.trim();
      let nextTags = prev.tags;
      if (tagName) {
        const filtered = prev.tags.filter((t) => t.name.toLowerCase() !== tagName.toLowerCase());
        nextTags = [{ name: tagName, color: session.tagColor, lastUsed: session.endTime }, ...filtered].slice(0, 30);
      }
      return {
        ...prev,
        sessions: nextSessions,
        tags: nextTags,
      };
    });
  }, []);

  const handleDeleteSession = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== id),
    }));
  }, []);

  const handleSaveSettings = (settings: TimerSettings) => {
    setStore((prev) => ({ ...prev, settings }));
  };

  const handleCloseHelp = () => {
    setHelpOpen(false);
    setStore((prev) => ({ ...prev, onboardingDismissed: true }));
  };

  const handleImportComplete = (nextSessions: SessionRecord[]) => {
    setStore((prev) => {
      // Also merge any newly imported tags into tag autocomplete
      const tagMap = new Map(prev.tags.map((t) => [t.name.toLowerCase(), t]));
      for (const s of nextSessions) {
        const name = s.taskTag.trim();
        if (name && !tagMap.has(name.toLowerCase())) {
          tagMap.set(name.toLowerCase(), { name, color: s.tagColor, lastUsed: s.endTime });
        }
      }
      return {
        ...prev,
        sessions: nextSessions,
        tags: Array.from(tagMap.values()).slice(0, 50),
      };
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        themePreference={store.themePreference}
        onCycleTheme={handleCycleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
        sessionCount={store.sessions.length}
      />

      <main className="flex-1">
        {activeTab === 'timer' && (
          <TimerView
            settings={store.settings}
            sessions={store.sessions}
            knownTags={store.tags}
            initialActiveTimer={store.activeTimer}
            onActiveTimerChange={handleActiveTimerChange}
            onSessionLogged={handleSessionLogged}
            onDeleteSession={handleDeleteSession}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            sessions={store.sessions}
            dailyGoalSessions={store.settings.dailyGoalSessions}
            isDark={isDark}
          />
        )}

        {activeTab === 'import_export' && (
          <ImportExportView
            sessions={store.sessions}
            onImportComplete={handleImportComplete}
          />
        )}
      </main>

      <Footer />

      <SettingsModal
        isOpen={settingsOpen}
        settings={store.settings}
        onSave={handleSaveSettings}
        onClose={() => setSettingsOpen(false)}
      />

      <OnboardingModal isOpen={helpOpen} onClose={handleCloseHelp} />
    </div>
  );
}

export default App;
