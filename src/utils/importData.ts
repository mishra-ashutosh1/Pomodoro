import {
  CURRENT_SCHEMA_VERSION,
  DuplicateStrategy,
  ImportMode,
  ImportPreview,
  ImportRowValidation,
  MicroEvent,
  PauseEvent,
  SessionRecord,
  SessionStatus,
  SessionType,
} from '../types/pomodoro';
import { DEFAULT_TAG_COLORS, emptyDistractionCategories, formatLocalDate, generateUuid } from './time';

const VALID_TYPES: SessionType[] = ['focus', 'short_break', 'long_break'];
const VALID_STATUSES: SessionStatus[] = ['completed', 'interrupted', 'abandoned'];

function isValidIsoDate(val: unknown): val is string {
  if (typeof val !== 'string' || !val.trim()) return false;
  const ms = Date.parse(val);
  return Number.isFinite(ms);
}

function validateRecord(raw: Record<string, unknown>, rowIndex: number, existingIds: Set<string>): ImportRowValidation {
  const errors: string[] = [];

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
  if (!id) errors.push('Missing required field "id".');

  if (!isValidIsoDate(raw.startTime)) {
    errors.push('Invalid or missing "startTime" (expected ISO 8601 timestamp).');
  }
  if (!isValidIsoDate(raw.endTime)) {
    errors.push('Invalid or missing "endTime" (expected ISO 8601 timestamp).');
  }
  if (isValidIsoDate(raw.startTime) && isValidIsoDate(raw.endTime)) {
    if (Date.parse(raw.endTime) < Date.parse(raw.startTime)) {
      errors.push('"endTime" cannot be earlier than "startTime".');
    }
  }

  const type = raw.type as SessionType;
  if (!VALID_TYPES.includes(type)) {
    errors.push(`Invalid "type" ("${String(raw.type)}"). Expected focus, short_break, or long_break.`);
  }

  const status = raw.status as SessionStatus;
  if (!VALID_STATUSES.includes(status)) {
    errors.push(`Invalid "status" ("${String(raw.status)}"). Expected completed, interrupted, or abandoned.`);
  }

  const plannedDurationSec = Number(raw.plannedDurationSec);
  if (!Number.isFinite(plannedDurationSec) || plannedDurationSec < 0) {
    errors.push('Invalid "plannedDurationSec" (must be a non-negative number).');
  }

  const actualFocusedDurationSec = Number(raw.actualFocusedDurationSec);
  if (!Number.isFinite(actualFocusedDurationSec) || actualFocusedDurationSec < 0) {
    errors.push('Invalid "actualFocusedDurationSec" (must be a non-negative number).');
  }

  let energyBefore: number | null = null;
  if (raw.energyBefore !== undefined && raw.energyBefore !== null && raw.energyBefore !== '') {
    const num = Number(raw.energyBefore);
    if (!Number.isInteger(num) || num < 1 || num > 5) {
      errors.push('"energyBefore" must be an integer between 1 and 5.');
    } else {
      energyBefore = num;
    }
  }

  let energyAfter: number | null = null;
  if (raw.energyAfter !== undefined && raw.energyAfter !== null && raw.energyAfter !== '') {
    const num = Number(raw.energyAfter);
    if (!Number.isInteger(num) || num < 1 || num > 5) {
      errors.push('"energyAfter" must be an integer between 1 and 5.');
    } else {
      energyAfter = num;
    }
  }

  if (errors.length > 0) {
    return {
      rowIndex,
      rawId: id || undefined,
      status: 'invalid',
      errors,
    };
  }

  const startIso = String(raw.startTime);
  const dateStr =
    typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
      ? raw.date
      : formatLocalDate(new Date(startIso));

  const cats = emptyDistractionCategories();
  if (raw.distractionCategories && typeof raw.distractionCategories === 'object') {
    const obj = raw.distractionCategories as Record<string, unknown>;
    cats.phone = Math.max(0, Number(obj.phone ?? 0) || 0);
    cats.people = Math.max(0, Number(obj.people ?? 0) || 0);
    cats.noise = Math.max(0, Number(obj.noise ?? 0) || 0);
    cats.thoughts = Math.max(0, Number(obj.thoughts ?? 0) || 0);
    cats.other = Math.max(0, Number(obj.other ?? 0) || 0);
  } else {
    cats.phone = Math.max(0, Number(raw.distraction_phone ?? 0) || 0);
    cats.people = Math.max(0, Number(raw.distraction_people ?? 0) || 0);
    cats.noise = Math.max(0, Number(raw.distraction_noise ?? 0) || 0);
    cats.thoughts = Math.max(0, Number(raw.distraction_thoughts ?? 0) || 0);
    cats.other = Math.max(0, Number(raw.distraction_other ?? 0) || 0);
  }

  const pauseEvents: PauseEvent[] = Array.isArray(raw.pauseEvents) ? (raw.pauseEvents as PauseEvent[]) : [];
  const microEvents: MicroEvent[] = Array.isArray(raw.microEvents) ? (raw.microEvents as MicroEvent[]) : [];
  const distractionCount = Number.isFinite(Number(raw.distractionCount))
    ? Math.max(0, Number(raw.distractionCount))
    : cats.phone + cats.people + cats.noise + cats.thoughts + cats.other;

  const record: SessionRecord = {
    id,
    date: dateStr,
    startTime: startIso,
    endTime: String(raw.endTime),
    plannedDurationSec,
    actualFocusedDurationSec,
    type,
    status,
    mode: raw.mode === 'stopwatch' ? 'stopwatch' : 'pomodoro',
    taskTag: typeof raw.taskTag === 'string' ? raw.taskTag : '',
    tagColor: typeof raw.tagColor === 'string' && raw.tagColor ? raw.tagColor : DEFAULT_TAG_COLORS[5],
    energyBefore,
    energyAfter,
    distractionCount,
    distractionCategories: cats,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    accomplishment: typeof raw.accomplishment === 'string' && raw.accomplishment ? raw.accomplishment : undefined,
    stopReason: typeof raw.stopReason === 'string' && raw.stopReason ? raw.stopReason : undefined,
    pauseEvents,
    microEvents,
  };

  const isDuplicate = existingIds.has(id);
  return {
    rowIndex,
    rawId: id,
    status: isDuplicate ? 'duplicate' : 'valid',
    errors: [],
    record,
  };
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes, and embedded newlines.
 */
export function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, ''); // strip UTF-8 BOM
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r') {
        if (clean[i + 1] === '\n') i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function parseAndValidateImport(
  content: string,
  filename: string,
  existingSessions: SessionRecord[]
): ImportPreview {
  const existingIds = new Set(existingSessions.map((s) => s.id));
  const isJson = filename.toLowerCase().endsWith('.json') || content.trim().startsWith('{') || content.trim().startsWith('[');

  if (isJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch (err) {
      return {
        sourceFormat: 'json',
        schemaVersion: null,
        totalRows: 0,
        validCount: 0,
        invalidCount: 0,
        duplicateCount: 0,
        rows: [],
        globalErrors: [`Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse file'}`],
      };
    }

    let rawRecords: unknown[] = [];
    let schemaVersion: number | null = null;
    const globalErrors: string[] = [];

    if (Array.isArray(parsed)) {
      rawRecords = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (obj.metadata && typeof obj.metadata === 'object') {
        const meta = obj.metadata as Record<string, unknown>;
        if (typeof meta.schemaVersion === 'number') {
          schemaVersion = meta.schemaVersion;
          if (schemaVersion > CURRENT_SCHEMA_VERSION) {
            globalErrors.push(
              `Unsupported schema version ${schemaVersion}. This app supports up to version ${CURRENT_SCHEMA_VERSION}.`
            );
          }
        }
      }
      if (Array.isArray(obj.sessions)) {
        rawRecords = obj.sessions;
      } else {
        globalErrors.push('JSON object must contain a "sessions" array.');
      }
    } else {
      globalErrors.push('JSON root must be an export object or an array of session records.');
    }

    if (globalErrors.length > 0 && rawRecords.length === 0) {
      return {
        sourceFormat: 'json',
        schemaVersion,
        totalRows: 0,
        validCount: 0,
        invalidCount: 0,
        duplicateCount: 0,
        rows: [],
        globalErrors,
      };
    }

    const rows = rawRecords.map((item, idx) => {
      if (!item || typeof item !== 'object') {
        return {
          rowIndex: idx + 1,
          status: 'invalid' as const,
          errors: ['Row is not a valid JSON object.'],
        };
      }
      return validateRecord(item as Record<string, unknown>, idx + 1, existingIds);
    });

    return summarizePreview('json', schemaVersion, rows, globalErrors);
  }

  // CSV path
  const matrix = parseCsvMatrix(content);
  if (matrix.length < 2) {
    return {
      sourceFormat: 'csv',
      schemaVersion: null,
      totalRows: 0,
      validCount: 0,
      invalidCount: 0,
      duplicateCount: 0,
      rows: [],
      globalErrors: ['CSV file must contain a header row and at least one data row.'],
    };
  }

  const headers = matrix[0].map((h) => h.trim());
  const requiredHeaders = ['id', 'startTime', 'endTime', 'type', 'status'];
  const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    return {
      sourceFormat: 'csv',
      schemaVersion: null,
      totalRows: 0,
      validCount: 0,
      invalidCount: 0,
      duplicateCount: 0,
      rows: [],
      globalErrors: [`Missing required CSV columns: ${missingHeaders.join(', ')}`],
    };
  }

  const rows: ImportRowValidation[] = matrix.slice(1).map((cells, idx) => {
    const obj: Record<string, unknown> = {};
    headers.forEach((h, colIdx) => {
      const val = cells[colIdx] ?? '';
      if (h === 'pauseEvents' || h === 'microEvents') {
        if (val.trim()) {
          try {
            obj[h] = JSON.parse(val);
          } catch {
            obj[h] = [];
          }
        } else {
          obj[h] = [];
        }
      } else {
        obj[h] = val;
      }
    });
    return validateRecord(obj, idx + 2, existingIds);
  });

  return summarizePreview('csv', null, rows, []);
}

function summarizePreview(
  sourceFormat: 'json' | 'csv',
  schemaVersion: number | null,
  rows: ImportRowValidation[],
  globalErrors: string[]
): ImportPreview {
  let validCount = 0;
  let invalidCount = 0;
  let duplicateCount = 0;
  for (const r of rows) {
    if (r.status === 'valid') validCount++;
    else if (r.status === 'duplicate') duplicateCount++;
    else invalidCount++;
  }
  return {
    sourceFormat,
    schemaVersion,
    totalRows: rows.length,
    validCount,
    invalidCount,
    duplicateCount,
    rows,
    globalErrors,
  };
}

export function applyImport(
  existingSessions: SessionRecord[],
  preview: ImportPreview,
  duplicateStrategy: DuplicateStrategy,
  mode: ImportMode
): { sessions: SessionRecord[]; added: number; overwritten: number; skipped: number } {
  const base = mode === 'replace' ? [] : [...existingSessions];
  const byId = new Map<string, SessionRecord>();
  for (const s of base) {
    byId.set(s.id, s);
  }

  let added = 0;
  let overwritten = 0;
  let skipped = 0;

  for (const row of preview.rows) {
    if (row.status === 'invalid' || !row.record) {
      skipped++;
      continue;
    }

    const exists = byId.has(row.record.id);
    if (exists) {
      if (duplicateStrategy === 'skip') {
        skipped++;
      } else if (duplicateStrategy === 'overwrite') {
        byId.set(row.record.id, row.record);
        overwritten++;
      } else {
        // keep_both: assign a new UUID
        const clone: SessionRecord = { ...row.record, id: generateUuid() };
        byId.set(clone.id, clone);
        added++;
      }
    } else {
      byId.set(row.record.id, row.record);
      added++;
    }
  }

  const merged = Array.from(byId.values()).sort(
    (a, b) => Date.parse(b.startTime) - Date.parse(a.startTime)
  );

  return { sessions: merged, added, overwritten, skipped };
}
