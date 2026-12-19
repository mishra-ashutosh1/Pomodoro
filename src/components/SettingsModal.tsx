import React, { useState } from 'react';
import { Bell, Volume2, X } from 'lucide-react';
import { TimerSettings } from '../types/pomodoro';
import { playCompletionSound, requestNotificationPermission } from '../utils/sound';

interface SettingsModalProps {
  isOpen: boolean;
  settings: TimerSettings;
  onSave: (next: TimerSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, settings, onSave, onClose }) => {
  const [draft, setDraft] = useState<TimerSettings>(settings);
  const [notifStatus, setNotifStatus] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  if (!isOpen) return null;

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifStatus(res);
    setDraft((d) => ({ ...d, notificationsEnabled: res === 'granted' }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      workMinutes: Math.min(60, Math.max(15, draft.workMinutes)),
      shortBreakMinutes: Math.min(10, Math.max(5, draft.shortBreakMinutes)),
      longBreakMinutes: Math.min(30, Math.max(15, draft.longBreakMinutes)),
      sessionsBeforeLongBreak: Math.min(8, Math.max(2, draft.sessionsBeforeLongBreak)),
      dailyGoalSessions: Math.min(20, Math.max(1, draft.dailyGoalSessions)),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 id="settings-title" className="text-lg font-bold text-slate-900 dark:text-white">
            Timer & Alert Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Focus (15–60m)</span>
              <input
                type="number"
                min={15}
                max={60}
                value={draft.workMinutes}
                onChange={(e) => setDraft({ ...draft, workMinutes: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Short Break (5–10m)</span>
              <input
                type="number"
                min={5}
                max={10}
                value={draft.shortBreakMinutes}
                onChange={(e) => setDraft({ ...draft, shortBreakMinutes: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Long Break (15–30m)</span>
              <input
                type="number"
                min={15}
                max={30}
                value={draft.longBreakMinutes}
                onChange={(e) => setDraft({ ...draft, longBreakMinutes: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Sessions before long break</span>
              <input
                type="number"
                min={2}
                max={8}
                value={draft.sessionsBeforeLongBreak}
                onChange={(e) => setDraft({ ...draft, sessionsBeforeLongBreak: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Daily focus goal (sessions)</span>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.dailyGoalSessions}
                onChange={(e) => setDraft({ ...draft, dailyGoalSessions: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Auto-start next session</span>
              <input
                type="checkbox"
                checked={draft.autoStartNext}
                onChange={(e) => setDraft({ ...draft, autoStartNext: e.target.checked })}
                className="h-4 w-4 accent-rose-600"
              />
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Tab-switch / away detection
              </span>
              <input
                type="checkbox"
                checked={draft.idleDetectionEnabled}
                onChange={(e) => setDraft({ ...draft, idleDetectionEnabled: e.target.checked })}
                className="h-4 w-4 accent-rose-600"
              />
            </label>

            <div className="pt-1">
              <label className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  <Volume2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  Completion sound
                </span>
                <input
                  type="checkbox"
                  checked={draft.soundEnabled}
                  onChange={(e) => setDraft({ ...draft, soundEnabled: e.target.checked })}
                  className="h-4 w-4 accent-rose-600"
                />
              </label>
              {draft.soundEnabled && (
                <div className="mt-2 flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    aria-label="Sound volume"
                    value={draft.soundVolume}
                    onChange={(e) => setDraft({ ...draft, soundVolume: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                  <button
                    type="button"
                    onClick={() => playCompletionSound(draft.soundVolume, 'focus_done')}
                    className="shrink-0 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Test
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                <Bell className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Browser notifications ({notifStatus})
              </span>
              {notifStatus === 'granted' ? (
                <input
                  type="checkbox"
                  checked={draft.notificationsEnabled}
                  onChange={(e) => setDraft({ ...draft, notificationsEnabled: e.target.checked })}
                  className="h-4 w-4 accent-rose-600"
                />
              ) : (
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
                >
                  Allow
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};
