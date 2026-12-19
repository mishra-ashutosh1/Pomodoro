import {
  APP_VERSION,
  CURRENT_SCHEMA_VERSION,
  ExportPayload,
  SessionRecord,
} from '../types/pomodoro';
import { formatLocalDate } from './time';

export function getExportDateRange(sessions: SessionRecord[]): { start: string; end: string } {
  if (sessions.length === 0) {
    const today = formatLocalDate(new Date());
    return { start: today, end: today };
  }
  const dates = sessions.map((s) => s.date).filter(Boolean).sort();
  return {
    start: dates[0] ?? formatLocalDate(new Date()),
    end: dates[dates.length - 1] ?? formatLocalDate(new Date()),
  };
}

export function buildExportFilename(sessions: SessionRecord[], ext: 'json' | 'csv', prefix = 'pomodoro-export'): string {
  const { start, end } = getExportDateRange(sessions);
  return `${prefix}-${start}_to_${end}.${ext}`;
}

export function buildExportPayload(sessions: SessionRecord[]): ExportPayload {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const range = sessions.length > 0 ? getExportDateRange(sessions) : { start: null, end: null };
  return {
    metadata: {
      appVersion: APP_VERSION,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      timezone,
      recordCount: sessions.length,
      dateRange: range,
    },
    sessions,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const CSV_HEADERS = [
  'id',
  'date',
  'startTime',
  'endTime',
  'plannedDurationSec',
  'actualFocusedDurationSec',
  'type',
  'status',
  'mode',
  'taskTag',
  'tagColor',
  'energyBefore',
  'energyAfter',
  'distractionCount',
  'distraction_phone',
  'distraction_people',
  'distraction_noise',
  'distraction_thoughts',
  'distraction_other',
  'notes',
  'accomplishment',
  'stopReason',
  'pauseEvents',
  'microEvents',
] as const;

export function sessionsToCsv(sessions: SessionRecord[]): string {
  const headerLine = CSV_HEADERS.join(',');
  const rows = sessions.map((s) => {
    const cats = s.distractionCategories ?? { phone: 0, people: 0, noise: 0, thoughts: 0, other: 0 };
    const cells = [
      s.id,
      s.date,
      s.startTime,
      s.endTime,
      s.plannedDurationSec,
      s.actualFocusedDurationSec,
      s.type,
      s.status,
      s.mode ?? 'pomodoro',
      s.taskTag,
      s.tagColor,
      s.energyBefore ?? '',
      s.energyAfter ?? '',
      s.distractionCount,
      cats.phone ?? 0,
      cats.people ?? 0,
      cats.noise ?? 0,
      cats.thoughts ?? 0,
      cats.other ?? 0,
      s.notes ?? '',
      s.accomplishment ?? '',
      s.stopReason ?? '',
      JSON.stringify(s.pauseEvents ?? []),
      JSON.stringify(s.microEvents ?? []),
    ];
    return cells.map(escapeCsvCell).join(',');
  });
  return [headerLine, ...rows].join('\r\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
