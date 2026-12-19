import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveTimerState,
  AwayResolution,
  DistractionCategory,
  MicroActivityKind,
  MicroEvent,
  SessionRecord,
  SessionStatus,
  SessionType,
  TimerMode,
  TimerSettings,
} from '../types/pomodoro';
import { playCompletionSound, sendBrowserNotification } from '../utils/sound';
import {
  computeDisplaySeconds,
  computeElapsedMs,
  DEFAULT_TAG_COLORS,
  emptyDistractionCategories,
  formatLocalDate,
  generateUuid,
  getPlannedDurationSec,
} from '../utils/time';

export interface AlertBanner {
  id: string;
  message: string;
  tone: 'focus' | 'break';
}

export interface PendingSessionSummary {
  record: SessionRecord;
  isEarlyStop: boolean;
}

function createFreshTimerState(
  type: SessionType,
  mode: TimerMode,
  settings: TimerSettings,
  cycleCount: number,
  taskTag: string,
  tagColor: string
): ActiveTimerState {
  return {
    id: generateUuid(),
    type,
    mode,
    status: 'idle',
    startedAtMs: null,
    lastResumedAtMs: null,
    accumulatedActiveMs: 0,
    plannedDurationSec: mode === 'stopwatch' ? 0 : getPlannedDurationSec(type, settings),
    taskTag,
    tagColor,
    energyBefore: null,
    notes: '',
    pauseEvents: [],
    microEvents: [],
    distractionCount: 0,
    distractionCategories: emptyDistractionCategories(),
    awayStartedAtMs: null,
    cycleCount,
  };
}

interface UseTimerParams {
  settings: TimerSettings;
  initialActiveTimer: ActiveTimerState | null;
  onActiveTimerChange: (state: ActiveTimerState | null) => void;
  onSessionLogged: (session: SessionRecord) => void;
}

export function useTimer({
  settings,
  initialActiveTimer,
  onActiveTimerChange,
  onSessionLogged,
}: UseTimerParams) {
  const [timer, setTimer] = useState<ActiveTimerState>(() => {
    if (initialActiveTimer) return initialActiveTimer;
    return createFreshTimerState('focus', 'pomodoro', settings, 0, '', DEFAULT_TAG_COLORS[0]);
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [banner, setBanner] = useState<AlertBanner | null>(null);
  const [pendingEndModal, setPendingEndModal] = useState<PendingSessionSummary | null>(null);
  const [pendingAwayEvents, setPendingAwayEvents] = useState<MicroEvent[]>([]);
  const [announcement, setAnnouncement] = useState<string>('');

  const completionHandledRef = useRef<string | null>(null);

  // Sync activeTimer to persistent storage whenever it changes
  useEffect(() => {
    onActiveTimerChange(timer);
  }, [timer, onActiveTimerChange]);

  // Update planned duration when idle & settings change
  useEffect(() => {
    setTimer((prev) => {
      if (prev.status !== 'idle' || prev.mode === 'stopwatch') return prev;
      const nextPlanned = getPlannedDurationSec(prev.type, settings);
      if (prev.plannedDurationSec === nextPlanned) return prev;
      return { ...prev, plannedDurationSec: nextPlanned };
    });
  }, [settings]);

  // High-accuracy tick using Date.now()
  useEffect(() => {
    if (timer.status !== 'running') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, [timer.status]);

  // Tab visibility / idle detection (non-blocking)
  useEffect(() => {
    const handleVisibility = () => {
      if (!settings.idleDetectionEnabled) return;
      if (document.hidden) {
        setTimer((prev) => {
          if (prev.status !== 'running' || prev.awayStartedAtMs !== null) return prev;
          return { ...prev, awayStartedAtMs: Date.now() };
        });
      } else {
        setTimer((prev) => {
          if (prev.awayStartedAtMs === null) return prev;
          const now = Date.now();
          const awaySec = Math.round((now - prev.awayStartedAtMs) / 1000);
          if (awaySec < 5) {
            return { ...prev, awayStartedAtMs: null };
          }
          const awayEvent: MicroEvent = {
            id: generateUuid(),
            kind: 'away',
            timestamp: new Date(prev.awayStartedAtMs).toISOString(),
            durationSec: awaySec,
            awayResolution: 'pending',
          };
          setPendingAwayEvents((list) => [...list, awayEvent]);
          return {
            ...prev,
            awayStartedAtMs: null,
            microEvents: [...prev.microEvents, awayEvent],
          };
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [settings.idleDetectionEnabled]);

  const buildSessionRecord = useCallback(
    (state: ActiveTimerState, status: SessionStatus, endMs: number, stopReason?: string): SessionRecord => {
      const startMs = state.startedAtMs ?? endMs;
      const elapsedMs = computeElapsedMs(state, endMs);
      const actualSec =
        state.mode === 'pomodoro' && status === 'completed'
          ? state.plannedDurationSec
          : Math.max(1, Math.round(elapsedMs / 1000));

      // Close any open pause event
      const pauseEvents = state.pauseEvents.map((p, idx) =>
        idx === state.pauseEvents.length - 1 && p.resumedAt === null
          ? { ...p, resumedAt: new Date(endMs).toISOString() }
          : p
      );

      return {
        id: state.id,
        date: formatLocalDate(new Date(startMs)),
        startTime: new Date(startMs).toISOString(),
        endTime: new Date(endMs).toISOString(),
        plannedDurationSec: state.mode === 'stopwatch' ? 0 : state.plannedDurationSec,
        actualFocusedDurationSec: actualSec,
        type: state.type,
        status,
        mode: state.mode,
        taskTag: state.taskTag.trim(),
        tagColor: state.tagColor,
        energyBefore: state.energyBefore,
        energyAfter: null,
        distractionCount: state.distractionCount,
        distractionCategories: { ...state.distractionCategories },
        notes: state.notes,
        stopReason,
        pauseEvents,
        microEvents: [...state.microEvents],
      };
    },
    []
  );

  const advanceToNextPhase = useCallback(
    (completedType: SessionType, currentCycle: number, mode: TimerMode, taskTag: string, tagColor: string, autoStart: boolean) => {
      let nextType: SessionType = 'focus';
      let nextCycle = currentCycle;

      if (completedType === 'focus') {
        nextCycle = currentCycle + 1;
        if (nextCycle >= settings.sessionsBeforeLongBreak) {
          nextType = 'long_break';
          nextCycle = 0;
        } else {
          nextType = 'short_break';
        }
      } else {
        nextType = 'focus';
      }

      const fresh = createFreshTimerState(nextType, mode, settings, nextCycle, taskTag, tagColor);
      if (autoStart) {
        const now = Date.now();
        fresh.status = 'running';
        fresh.startedAtMs = now;
        fresh.lastResumedAtMs = now;
      }
      setTimer(fresh);
      setNowMs(Date.now());

      const label =
        nextType === 'focus' ? 'Focus session' : nextType === 'short_break' ? 'Short break' : 'Long break';
      setAnnouncement(`${label} ${autoStart ? 'started' : 'ready'}.`);
    },
    [settings]
  );

  const display = computeDisplaySeconds(timer, nowMs);

  // Detect natural Pomodoro completion (including after tab sleep or browser reopen)
  useEffect(() => {
    if (
      timer.mode === 'pomodoro' &&
      timer.status === 'running' &&
      display.isComplete &&
      completionHandledRef.current !== timer.id
    ) {
      completionHandledRef.current = timer.id;
      const endMs =
        timer.lastResumedAtMs !== null
          ? timer.lastResumedAtMs + Math.max(0, timer.plannedDurationSec * 1000 - timer.accumulatedActiveMs)
          : Date.now();
      const record = buildSessionRecord(timer, 'completed', endMs);

      if (settings.soundEnabled) {
        playCompletionSound(settings.soundVolume, timer.type === 'focus' ? 'focus_done' : 'break_done');
      }
      const msg =
        timer.type === 'focus'
          ? 'Focus session complete! Time for a well-earned break.'
          : 'Break complete! Ready to focus again.';
      setBanner({
        id: generateUuid(),
        message: msg,
        tone: timer.type === 'focus' ? 'break' : 'focus',
      });
      if (settings.notificationsEnabled) {
        sendBrowserNotification('Cadence Pomodoro', msg);
      }

      if (timer.type === 'focus') {
        setPendingEndModal({ record, isEarlyStop: false });
      } else {
        onSessionLogged(record);
      }

      advanceToNextPhase(
        timer.type,
        timer.cycleCount,
        timer.mode,
        timer.taskTag,
        timer.tagColor,
        settings.autoStartNext
      );
    }
  }, [
    display.isComplete,
    timer,
    settings,
    buildSessionRecord,
    advanceToNextPhase,
    onSessionLogged,
  ]);

  const start = useCallback(() => {
    const now = Date.now();
    setTimer((prev) => {
      if (prev.status === 'running') return prev;
      if (prev.status === 'paused') {
        const updatedPauses = prev.pauseEvents.map((p, idx) =>
          idx === prev.pauseEvents.length - 1 && p.resumedAt === null
            ? { ...p, resumedAt: new Date(now).toISOString() }
            : p
        );
        return {
          ...prev,
          status: 'running',
          lastResumedAtMs: now,
          pauseEvents: updatedPauses,
        };
      }
      return {
        ...prev,
        status: 'running',
        startedAtMs: now,
        lastResumedAtMs: now,
        accumulatedActiveMs: 0,
      };
    });
    setNowMs(now);
    setAnnouncement('Timer started.');
  }, []);

  const pause = useCallback(() => {
    const now = Date.now();
    setTimer((prev) => {
      if (prev.status !== 'running') return prev;
      const elapsed = computeElapsedMs(prev, now);
      return {
        ...prev,
        status: 'paused',
        accumulatedActiveMs: elapsed,
        lastResumedAtMs: null,
        pauseEvents: [...prev.pauseEvents, { pausedAt: new Date(now).toISOString(), resumedAt: null }],
      };
    });
    setNowMs(now);
    setAnnouncement('Timer paused.');
  }, []);

  const toggleStartPause = useCallback(() => {
    if (timer.status === 'running') pause();
    else start();
  }, [timer.status, pause, start]);

  const reset = useCallback(() => {
    setTimer((prev) =>
      createFreshTimerState(prev.type, prev.mode, settings, prev.cycleCount, prev.taskTag, prev.tagColor)
    );
    setPendingAwayEvents([]);
    setAnnouncement('Timer reset.');
  }, [settings]);

  const skipBreak = useCallback(() => {
    if (timer.type === 'focus') return;
    setPendingAwayEvents([]);
    advanceToNextPhase(timer.type, timer.cycleCount, timer.mode, timer.taskTag, timer.tagColor, false);
  }, [timer.type, timer.cycleCount, timer.mode, timer.taskTag, timer.tagColor, advanceToNextPhase]);

  const finishStopwatchOrStopEarly = useCallback(
    (status: SessionStatus, stopReason?: string) => {
      const now = Date.now();
      const record = buildSessionRecord(timer, status, now, stopReason);
      setPendingAwayEvents([]);
      if (timer.type === 'focus') {
        setPendingEndModal({ record, isEarlyStop: status !== 'completed' });
      } else {
        onSessionLogged(record);
      }
      if (status === 'completed' && timer.mode === 'stopwatch') {
        advanceToNextPhase(timer.type, timer.cycleCount, timer.mode, timer.taskTag, timer.tagColor, false);
      } else {
        setTimer(
          createFreshTimerState(timer.type, timer.mode, settings, timer.cycleCount, timer.taskTag, timer.tagColor)
        );
      }
      setAnnouncement(status === 'completed' ? 'Session logged.' : 'Session stopped.');
    },
    [timer, settings, buildSessionRecord, onSessionLogged, advanceToNextPhase]
  );

  const logMicroActivity = useCallback(
    (kind: MicroActivityKind, category?: DistractionCategory, note?: string) => {
      const ev: MicroEvent = {
        id: generateUuid(),
        kind,
        timestamp: new Date().toISOString(),
        category,
        note,
      };
      setTimer((prev) => {
        const nextCats = { ...prev.distractionCategories };
        let nextCount = prev.distractionCount;
        if (kind === 'distracted' || kind === 'interruption') {
          nextCount += 1;
          const cat = category ?? 'other';
          nextCats[cat] = (nextCats[cat] || 0) + 1;
        }
        return {
          ...prev,
          distractionCount: nextCount,
          distractionCategories: nextCats,
          microEvents: [...prev.microEvents, ev],
        };
      });
    },
    []
  );

  const resolveAwayEvent = useCallback(
    (eventId: string, resolution: Exclude<AwayResolution, 'pending'>, category?: DistractionCategory) => {
      setPendingAwayEvents((list) => list.filter((e) => e.id !== eventId));
      setTimer((prev) => {
        const nextCats = { ...prev.distractionCategories };
        let nextCount = prev.distractionCount;
        if (resolution === 'distraction') {
          nextCount += 1;
          const cat = category ?? 'other';
          nextCats[cat] = (nextCats[cat] || 0) + 1;
        }
        return {
          ...prev,
          distractionCount: nextCount,
          distractionCategories: nextCats,
          microEvents: prev.microEvents.map((e) =>
            e.id === eventId ? { ...e, awayResolution: resolution, category } : e
          ),
        };
      });
    },
    []
  );

  const updateMeta = useCallback(
    (patch: Partial<Pick<ActiveTimerState, 'taskTag' | 'tagColor' | 'energyBefore' | 'notes'>>) => {
      setTimer((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const switchMode = useCallback(
    (mode: TimerMode) => {
      setTimer((prev) => {
        if (prev.status !== 'idle') return prev;
        return createFreshTimerState(prev.type, mode, settings, prev.cycleCount, prev.taskTag, prev.tagColor);
      });
    },
    [settings]
  );

  const switchSessionType = useCallback(
    (type: SessionType) => {
      setTimer((prev) => {
        if (prev.status !== 'idle') return prev;
        return createFreshTimerState(type, prev.mode, settings, prev.cycleCount, prev.taskTag, prev.tagColor);
      });
    },
    [settings]
  );

  const submitEndModal = useCallback(
    (accomplishment: string, energyAfter: number | null) => {
      if (!pendingEndModal) return;
      const finalized: SessionRecord = {
        ...pendingEndModal.record,
        accomplishment: accomplishment.trim() || undefined,
        energyAfter,
      };
      onSessionLogged(finalized);
      setPendingEndModal(null);
    },
    [pendingEndModal, onSessionLogged]
  );

  const dismissEndModal = useCallback(() => {
    if (!pendingEndModal) return;
    onSessionLogged(pendingEndModal.record);
    setPendingEndModal(null);
  }, [pendingEndModal, onSessionLogged]);

  return {
    timer,
    display,
    banner,
    dismissBanner: () => setBanner(null),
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
  };
}
