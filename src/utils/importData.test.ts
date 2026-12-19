import { describe, expect, it } from 'vitest';
import { SessionRecord } from '../types/pomodoro';
import { buildExportPayload, sessionsToCsv } from './exportData';
import { applyImport, parseAndValidateImport } from './importData';
import { emptyDistractionCategories } from './time';

const sampleSession = (id: string, overrides: Partial<SessionRecord> = {}): SessionRecord => ({
  id,
  date: '2026-01-15',
  startTime: '2026-01-15T09:00:00.000Z',
  endTime: '2026-01-15T09:25:00.000Z',
  plannedDurationSec: 1500,
  actualFocusedDurationSec: 1500,
  type: 'focus',
  status: 'completed',
  mode: 'pomodoro',
  taskTag: 'Deep Work',
  tagColor: '#ef4444',
  energyBefore: 4,
  energyAfter: 4,
  distractionCount: 1,
  distractionCategories: { ...emptyDistractionCategories(), phone: 1 },
  notes: 'Focus block',
  pauseEvents: [],
  microEvents: [],
  ...overrides,
});

describe('import validation and duplicate handling', () => {
  it('validates a full-fidelity JSON export and detects duplicates', () => {
    const existing = [sampleSession('id-1')];
    const payload = buildExportPayload([sampleSession('id-1'), sampleSession('id-2')]);
    const preview = parseAndValidateImport(JSON.stringify(payload), 'export.json', existing);

    expect(preview.sourceFormat).toBe('json');
    expect(preview.schemaVersion).toBe(1);
    expect(preview.validCount).toBe(1);
    expect(preview.duplicateCount).toBe(1);
    expect(preview.invalidCount).toBe(0);
  });

  it('rejects future schema versions and reports bad row errors clearly', () => {
    const badJson = JSON.stringify({
      metadata: { schemaVersion: 99 },
      sessions: [
        { id: '', startTime: 'not-a-date', endTime: '2026-01-15T09:00:00Z', type: 'invalid', status: 'completed', plannedDurationSec: 100, actualFocusedDurationSec: 100, energyBefore: 9 },
      ],
    });
    const preview = parseAndValidateImport(badJson, 'bad.json', []);
    expect(preview.globalErrors[0]).toContain('Unsupported schema version 99');
    expect(preview.invalidCount).toBe(1);
    expect(preview.rows[0].errors.length).toBeGreaterThanOrEqual(3);
  });

  it('round-trips CSV export and import with quoted fields', () => {
    const s1 = sampleSession('csv-1', { notes: 'Worked on "parser, edge" cases' });
    const csv = sessionsToCsv([s1]);
    const preview = parseAndValidateImport(csv, 'sessions.csv', []);
    expect(preview.sourceFormat).toBe('csv');
    expect(preview.validCount).toBe(1);
    expect(preview.rows[0].record?.notes).toBe('Worked on "parser, edge" cases');
  });

  it('applies skip, overwrite, keep_both, and replace modes', () => {
    const existing = [sampleSession('id-1', { taskTag: 'Old' })];
    const incoming = buildExportPayload([sampleSession('id-1', { taskTag: 'New' }), sampleSession('id-2')]);
    const preview = parseAndValidateImport(JSON.stringify(incoming), 'in.json', existing);

    const skipped = applyImport(existing, preview, 'skip', 'merge');
    expect(skipped.added).toBe(1);
    expect(skipped.skipped).toBe(1);
    expect(skipped.sessions.find((s) => s.id === 'id-1')?.taskTag).toBe('Old');

    const overwritten = applyImport(existing, preview, 'overwrite', 'merge');
    expect(overwritten.overwritten).toBe(1);
    expect(overwritten.sessions.find((s) => s.id === 'id-1')?.taskTag).toBe('New');

    const keptBoth = applyImport(existing, preview, 'keep_both', 'merge');
    expect(keptBoth.sessions).toHaveLength(3);

    const replaced = applyImport(existing, preview, 'skip', 'replace');
    expect(replaced.sessions).toHaveLength(2);
  });
});
