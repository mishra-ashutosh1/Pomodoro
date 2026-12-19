import React, { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw, SkipForward, Square, X } from 'lucide-react';
import { useTimer } from '../hooks/useTimer';
import { ActiveTimerState, SessionRecord, SessionType, TagMeta, TimerSettings } from '../types/pomodoro';
import { MicroActivityBar } from './MicroActivityBar';
import { ReturnPromptBanner } from './ReturnPromptBanner';
import { SessionEndModal } from './SessionEndModal';
import { SessionHistoryList } from './SessionHistoryList';
import { SessionSetupBar } from './SessionSetupBar';
import { TimerRing } from './TimerRing';

interface TimerViewProps {
  settings: TimerSettings;
  sessions: SessionRecord[];
  knownTags: TagMeta[];
  initialActiveTimer: ActiveTimerState | null;
  onActiveTimerChange: (state: ActiveTimerState | null) => void;
  onSessionLogged: (session: SessionRecord) => void;
  onDeleteSession: (id: string) => void;
}

export const TimerView: React.FC<TimerViewProps> = ({
  settings,
  sessions,
  knownTags,
  initialActiveTimer,
  onActiveTimerChange,
  onSessionLogged,
  onDeleteSession,
}) => {
  const {
    timer,
    display,
    banner,
    dismissBanner,
    pendingEndModal,
    submitEndModal,
    dismissEndModal,
    pendingAwayEvents,
    resolveAwayEvent,
    announcement,
    start,
    pause,
    toggleStartPause,
    reset,
    skipBreak,
    finishStopwatchOrStopEarly,
    logMicroActivity,
    updateMeta,
    switchMode,
    switchSessionType,
  } = useTimer({
    settings,
    initialActiveTimer,
    onActiveTimerChange,
    onSessionLogged,
  });

  const [showStopPrompt, setShowStopPrompt] = useState(false);
  const [stopReason, setStopReason] = useState('');
  const noteInputRef = useRef<HTMLInputElement | null>(null);

  // Keyboard shortcuts: Space = start/pause, S = skip, R = reset, N = add note
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping || pendingEndModal || showStopPrompt) return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleStartPause();
      } else if (e.key === 's' || e.key === 'S') {
        if (timer.type !== 'focus') {
          e.preventDefault();
          skipBreak();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        reset();
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        noteInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleStartPause, skipBreak, reset, timer.type, pendingEndModal, showStopPrompt]);

  const handleConfirmStop = (e: React.FormEvent) => {
    e.preventDefault();
    finishStopwatchOrStopEarly('interrupted', stopReason.trim() || undefined);
    setStopReason('');
    setShowStopPrompt(false);
  };

  const sessionTypes: Array<{ id: SessionType; label: string }> = [
    { id: 'focus', label: 'Focus' },
    { id: 'short_break', label: 'Short Break' },
    { id: 'long_break', label: 'Long Break' },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      {/* Screen reader live region for phase transitions */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Visible on-screen alert banner */}
      {banner && (
        <div
          role="alert"
          className={`mb-4 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.tone === 'break'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
          }`}
        >
          <span>{banner.message}</span>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss alert"
            className="rounded-md p-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Non-blocking return prompt for tab-switch/idle detection */}
      <ReturnPromptBanner awayEvents={pendingAwayEvents} onResolve={resolveAwayEvent} />

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-8">
        {/* Top bar: phase selector + Pomodoro/Stopwatch mode toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80" role="group" aria-label="Session phase">
            {sessionTypes.map((st) => (
              <button
                key={st.id}
                type="button"
                disabled={timer.status !== 'idle'}
                onClick={() => switchSessionType(st.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                  timer.type === st.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80" role="group" aria-label="Timer mode">
            <button
              type="button"
              disabled={timer.status !== 'idle'}
              onClick={() => switchMode('pomodoro')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                timer.mode === 'pomodoro'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Pomodoro
            </button>
            <button
              type="button"
              disabled={timer.status !== 'idle'}
              onClick={() => switchMode('stopwatch')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                timer.mode === 'stopwatch'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Stopwatch
            </button>
          </div>
        </div>

        {/* Circular Timer */}
        <div className="mt-6">
          <TimerRing
            displaySeconds={display.displaySeconds}
            progress={display.progress}
            sessionType={timer.type}
            mode={timer.mode}
            status={timer.status}
            cycleCount={timer.cycleCount}
            sessionsBeforeLongBreak={settings.sessionsBeforeLongBreak}
          />
        </div>

        {/* Primary Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {timer.status === 'running' ? (
            <button
              type="button"
              onClick={pause}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-amber-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={start}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {timer.status === 'paused' ? 'Resume' : 'Start'}
            </button>
          )}

          {timer.mode === 'stopwatch' && timer.status !== 'idle' && (
            <button
              type="button"
              onClick={() => finishStopwatchOrStopEarly('completed')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Log Session
            </button>
          )}

          {timer.status !== 'idle' && (
            <button
              type="button"
              onClick={() => setShowStopPrompt(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              End Early
            </button>
          )}

          {timer.type !== 'focus' && (
            <button
              type="button"
              onClick={skipBreak}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              Skip Break
            </button>
          )}

          <button
            type="button"
            onClick={reset}
            aria-label="Reset timer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        </div>

        {/* Keyboard shortcuts hint */}
        <p className="mt-4 text-center text-xs text-slate-400 dark:text-slate-500">
          Shortcuts: <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-300">Space</kbd> Start/Pause ·{' '}
          <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-300">S</kbd> Skip Break ·{' '}
          <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-300">R</kbd> Reset ·{' '}
          <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-300">N</kbd> Note
        </p>

        {/* Task Tag, Energy Before, Note */}
        <SessionSetupBar
          taskTag={timer.taskTag}
          tagColor={timer.tagColor}
          energyBefore={timer.energyBefore}
          notes={timer.notes}
          knownTags={knownTags}
          noteInputRef={noteInputRef}
          onChange={updateMeta}
        />

        {/* One-tap micro-activity capture */}
        <MicroActivityBar
          disabled={timer.status === 'idle'}
          microEvents={timer.microEvents}
          onLog={logMicroActivity}
        />
      </div>

      {/* Stop early reason modal */}
      {showStopPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="stop-early-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleConfirmStop}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 id="stop-early-title" className="text-lg font-bold text-slate-900 dark:text-white">
              End Session Early
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Record why you stopped early so your analytics capture the context.
            </p>
            <input
              type="text"
              autoFocus
              placeholder="e.g., Urgent meeting, finished task early, fatigue..."
              value={stopReason}
              onChange={(e) => setStopReason(e.target.value)}
              className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowStopPrompt(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Stop & Log
              </button>
            </div>
          </form>
        </div>
      )}

      <SessionEndModal pending={pendingEndModal} onSubmit={submitEndModal} onSkip={dismissEndModal} />

      <SessionHistoryList sessions={sessions} onDelete={onDeleteSession} />
    </div>
  );
};
