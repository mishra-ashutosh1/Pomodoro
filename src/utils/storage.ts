import {
  ActiveTimerState,
  CURRENT_SCHEMA_VERSION,
  PersistedStore,
  SessionRecord,
  TagMeta,
  TimerSettings,
} from '../types/pomodoro';
import { DEFAULT_TAG_COLORS, emptyDistractionCategories } from './time';

export const STORAGE_KEY = 'cadence_pomodoro_store_v1';

export const DEFAULT_SETTINGS: TimerSettings = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 20,
  sessionsBeforeLongBreak: 4,
  autoStartNext: false,
  soundEnabled: true,
  soundVolume: 0.7,
  notificationsEnabled: false,
  idleDetectionEnabled: true,
  dailyGoalSessions: 4,
};

export function createDefaultStore(): PersistedStore {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    sessions: [],
    settings: { ...DEFAULT_SETTINGS },
    tags: [
      { name: 'Deep Work', color: DEFAULT_TAG_COLORS[0], lastUsed: new Date().toISOString() },
      { name: 'Coding', color: DEFAULT_TAG_COLORS[5], lastUsed: new Date().toISOString() },
      { name: 'Writing', color: DEFAULT_TAG_COLORS[3], lastUsed: new Date().toISOString() },
    ],
    activeTimer: null,
    onboardingDismissed: false,
    themePreference: 'system',
  };
}

/**
 * Migrates older store shapes up to CURRENT_SCHEMA_VERSION.
 */
export function migrateStore(raw: unknown): PersistedStore {
  const defaults = createDefaultStore();
  if (!raw || typeof raw !== 'object') return defaults;

  const obj = raw as Record<string, unknown>;
  const version = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 0;

  // Example migration path from v0 (unversioned) -> v1
  let sessions: SessionRecord[] = Array.isArray(obj.sessions)
    ? (obj.sessions as SessionRecord[]).map((s) => ({
        ...s,
        distractionCategories: s.distractionCategories ?? emptyDistractionCategories(),
        pauseEvents: Array.isArray(s.pauseEvents) ? s.pauseEvents : [],
        microEvents: Array.isArray(s.microEvents) ? s.microEvents : [],
        notes: typeof s.notes === 'string' ? s.notes : '',
        taskTag: typeof s.taskTag === 'string' ? s.taskTag : '',
        tagColor: typeof s.tagColor === 'string' ? s.tagColor : DEFAULT_TAG_COLORS[5],
      }))
    : [];

  if (version < 1) {
    // Normalize any legacy fields if present
    sessions = sessions.map((s) => ({
      ...s,
      actualFocusedDurationSec: Number.isFinite(s.actualFocusedDurationSec) ? s.actualFocusedDurationSec : 0,
      plannedDurationSec: Number.isFinite(s.plannedDurationSec) ? s.plannedDurationSec : 1500,
    }));
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Partial<TimerSettings>;
  const settings: TimerSettings = {
    ...DEFAULT_SETTINGS,
    ...rawSettings,
    workMinutes: clamp(rawSettings.workMinutes ?? DEFAULT_SETTINGS.workMinutes, 15, 60),
    shortBreakMinutes: clamp(rawSettings.shortBreakMinutes ?? DEFAULT_SETTINGS.shortBreakMinutes, 5, 10),
    longBreakMinutes: clamp(rawSettings.longBreakMinutes ?? DEFAULT_SETTINGS.longBreakMinutes, 15, 30),
    sessionsBeforeLongBreak: clamp(rawSettings.sessionsBeforeLongBreak ?? DEFAULT_SETTINGS.sessionsBeforeLongBreak, 2, 8),
    soundVolume: clamp(rawSettings.soundVolume ?? DEFAULT_SETTINGS.soundVolume, 0, 1),
    dailyGoalSessions: clamp(rawSettings.dailyGoalSessions ?? DEFAULT_SETTINGS.dailyGoalSessions, 1, 20),
  };

  const tags: TagMeta[] = Array.isArray(obj.tags) ? (obj.tags as TagMeta[]) : defaults.tags;
  const activeTimer = (obj.activeTimer as ActiveTimerState | null) ?? null;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    sessions,
    settings,
    tags,
    activeTimer,
    onboardingDismissed: Boolean(obj.onboardingDismissed),
    themePreference:
      obj.themePreference === 'light' || obj.themePreference === 'dark' || obj.themePreference === 'system'
        ? obj.themePreference
        : 'system',
  };
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function loadStore(): PersistedStore {
  if (typeof window === 'undefined') return createDefaultStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultStore();
    return migrateStore(JSON.parse(raw));
  } catch {
    return createDefaultStore();
  }
}

export function saveStore(store: PersistedStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Handle storage quota exceeded gracefully
  }
}
