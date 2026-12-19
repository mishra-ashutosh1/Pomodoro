import { ActiveTimerState, DistractionCategory, SessionType, TimerSettings } from '../types/pomodoro';

export const DEFAULT_TAG_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
];

export function emptyDistractionCategories(): Record<DistractionCategory, number> {
  return {
    phone: 0,
    people: 0,
    noise: 0,
    thoughts: 0,
    other: 0,
  };
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Formats a Date object as local YYYY-MM-DD safely across DST & timezone changes.
 */
export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats seconds into MM:SS or HH:MM:SS if >= 1 hour.
 */
export function formatDurationClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatHumanDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return `${clamped}s`;
}

export function getPlannedDurationSec(type: SessionType, settings: TimerSettings): number {
  switch (type) {
    case 'focus':
      return settings.workMinutes * 60;
    case 'short_break':
      return settings.shortBreakMinutes * 60;
    case 'long_break':
      return settings.longBreakMinutes * 60;
  }
}

/**
 * Computes active elapsed milliseconds using Date.now() differences (never setInterval tick counting).
 */
export function computeElapsedMs(state: Pick<ActiveTimerState, 'status' | 'accumulatedActiveMs' | 'lastResumedAtMs'>, nowMs: number = Date.now()): number {
  if (state.status === 'idle') return 0;
  if (state.status === 'paused' || state.lastResumedAtMs === null) {
    return Math.max(0, state.accumulatedActiveMs);
  }
  const delta = Math.max(0, nowMs - state.lastResumedAtMs);
  return state.accumulatedActiveMs + delta;
}

/**
 * Computes remaining seconds for Pomodoro mode, or elapsed seconds for Stopwatch mode.
 */
export function computeDisplaySeconds(
  state: Pick<ActiveTimerState, 'mode' | 'status' | 'accumulatedActiveMs' | 'lastResumedAtMs' | 'plannedDurationSec'>,
  nowMs: number = Date.now()
): { displaySeconds: number; elapsedSeconds: number; isComplete: boolean; progress: number } {
  const elapsedMs = computeElapsedMs(state, nowMs);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  if (state.mode === 'stopwatch') {
    return {
      displaySeconds: elapsedSeconds,
      elapsedSeconds,
      isComplete: false,
      progress: (elapsedSeconds % 60) / 60,
    };
  }

  const planned = Math.max(1, state.plannedDurationSec);
  const remaining = Math.max(0, Math.ceil((planned * 1000 - elapsedMs) / 1000));
  const isComplete = state.status !== 'idle' && elapsedMs >= planned * 1000;
  const progress = Math.min(1, Math.max(0, elapsedMs / (planned * 1000)));

  return {
    displaySeconds: remaining,
    elapsedSeconds: Math.min(planned, elapsedSeconds),
    isComplete,
    progress,
  };
}

/**
 * Splits a session's duration across local calendar days if it crosses midnight.
 * Handles DST transitions by stepping through local midnight timestamps.
 */
export function splitSessionByLocalDate(startIso: string, endIso: string, activeSeconds: number): Array<{ date: string; seconds: number }> {
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs || activeSeconds <= 0) {
    const fallbackDate = Number.isFinite(startMs) ? formatLocalDate(new Date(startMs)) : formatLocalDate(new Date());
    return [{ date: fallbackDate, seconds: Math.max(0, activeSeconds) }];
  }

  const totalWallMs = endMs - startMs;
  const segments: Array<{ date: string; seconds: number }> = [];
  let cursorMs = startMs;

  while (cursorMs < endMs) {
    const cursorDate = new Date(cursorMs);
    const nextMidnight = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() + 1, 0, 0, 0, 0).getTime();
    const segmentEndMs = Math.min(endMs, nextMidnight);
    const ratio = (segmentEndMs - cursorMs) / totalWallMs;
    segments.push({
      date: formatLocalDate(cursorDate),
      seconds: Math.round(activeSeconds * ratio),
    });
    cursorMs = segmentEndMs;
  }

  // Ensure rounding sums exactly to activeSeconds
  if (segments.length > 0) {
    const sum = segments.reduce((acc, s) => acc + s.seconds, 0);
    segments[segments.length - 1].seconds += activeSeconds - sum;
  }

  return segments;
}
