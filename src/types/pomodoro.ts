export const APP_VERSION = '1.0.0';
export const CURRENT_SCHEMA_VERSION = 1;

export type SessionType = 'focus' | 'short_break' | 'long_break';
export type SessionStatus = 'completed' | 'interrupted' | 'abandoned';
export type TimerMode = 'pomodoro' | 'stopwatch';

export type DistractionCategory = 'phone' | 'people' | 'noise' | 'thoughts' | 'other';

export type MicroActivityKind =
  | 'distracted'
  | 'context_switch'
  | 'interruption'
  | 'got_stuck'
  | 'breakthrough'
  | 'away';

export type AwayResolution = 'break' | 'distraction' | 'pending';

export interface PauseEvent {
  pausedAt: string; // ISO 8601 timestamp
  resumedAt: string | null; // ISO 8601 timestamp or null if still paused / ended while paused
}

export interface MicroEvent {
  id: string;
  kind: MicroActivityKind;
  timestamp: string; // ISO 8601 timestamp
  category?: DistractionCategory;
  note?: string;
  durationSec?: number; // For 'away' events
  awayResolution?: AwayResolution;
}

export interface SessionRecord {
  id: string; // UUID
  date: string; // YYYY-MM-DD in local timezone at session start
  startTime: string; // ISO 8601 timestamp
  endTime: string; // ISO 8601 timestamp
  plannedDurationSec: number; // 0 for stopwatch mode
  actualFocusedDurationSec: number; // Active elapsed seconds excluding pauses
  type: SessionType;
  status: SessionStatus;
  mode?: TimerMode;
  taskTag: string;
  tagColor: string;
  energyBefore: number | null; // 1–5
  energyAfter: number | null; // 1–5
  distractionCount: number;
  distractionCategories: Record<DistractionCategory, number>;
  notes: string;
  accomplishment?: string;
  stopReason?: string;
  pauseEvents: PauseEvent[];
  microEvents: MicroEvent[];
}

export interface TimerSettings {
  workMinutes: number; // 15–60, default 25
  shortBreakMinutes: number; // 5–10, default 5
  longBreakMinutes: number; // 15–30, default 20
  sessionsBeforeLongBreak: number; // default 4
  autoStartNext: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0–1
  notificationsEnabled: boolean;
  idleDetectionEnabled: boolean;
  dailyGoalSessions: number; // default 4
}

export interface TagMeta {
  name: string;
  color: string;
  lastUsed: string;
}

export interface ActiveTimerState {
  id: string;
  type: SessionType;
  mode: TimerMode;
  status: 'idle' | 'running' | 'paused';
  startedAtMs: number | null;
  lastResumedAtMs: number | null;
  accumulatedActiveMs: number;
  plannedDurationSec: number;
  taskTag: string;
  tagColor: string;
  energyBefore: number | null;
  notes: string;
  pauseEvents: PauseEvent[];
  microEvents: MicroEvent[];
  distractionCount: number;
  distractionCategories: Record<DistractionCategory, number>;
  awayStartedAtMs: number | null;
  cycleCount: number; // 0..3 completed work sessions in current cycle
}

export interface PersistedStore {
  schemaVersion: number;
  sessions: SessionRecord[];
  settings: TimerSettings;
  tags: TagMeta[];
  activeTimer: ActiveTimerState | null;
  onboardingDismissed: boolean;
  themePreference: 'system' | 'light' | 'dark';
}

export interface ExportMetadata {
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  timezone: string;
  recordCount: number;
  dateRange: {
    start: string | null;
    end: string | null;
  };
}

export interface ExportPayload {
  metadata: ExportMetadata;
  sessions: SessionRecord[];
}

export type DuplicateStrategy = 'skip' | 'overwrite' | 'keep_both';
export type ImportMode = 'merge' | 'replace';

export interface ImportRowValidation {
  rowIndex: number;
  rawId?: string;
  status: 'valid' | 'invalid' | 'duplicate';
  errors: string[];
  record?: SessionRecord;
}

export interface ImportPreview {
  sourceFormat: 'json' | 'csv';
  schemaVersion: number | null;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  rows: ImportRowValidation[];
  globalErrors: string[];
}
