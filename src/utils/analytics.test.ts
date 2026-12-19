import { describe, expect, it } from 'vitest';
import { SessionRecord } from '../types/pomodoro';
import { computeAnalytics, computeStreaks, computeUnionFocusSeconds } from './analytics';
import { emptyDistractionCategories } from './time';

const makeSession = (id: string, date: string, startIso: string, endIso: string, overrides: Partial<SessionRecord> = {}): SessionRecord => ({
  id,
  date,
  startTime: startIso,
  endTime: endIso,
  plannedDurationSec: 1500,
  actualFocusedDurationSec: 1500,
  type: 'focus',
  status: 'completed',
  taskTag: 'Coding',
  tagColor: '#3b82f6',
  energyBefore: 3,
  energyAfter: 4,
  distractionCount: 0,
  distractionCategories: emptyDistractionCategories(),
  notes: '',
  pauseEvents: [],
  microEvents: [],
  ...overrides,
});

describe('analytics calculations', () => {
  it('computes KPIs, completion rate, and insights', () => {
    const sessions = [
      makeSession('1', '2026-01-10', '2026-01-10T09:00:00', '2026-01-10T09:25:00', { distractionCount: 2, distractionCategories: { ...emptyDistractionCategories(), phone: 2 } }),
      makeSession('2', '2026-01-10', '2026-01-10T10:00:00', '2026-01-10T10:15:00', { status: 'interrupted', actualFocusedDurationSec: 900, distractionCount: 0 }),
    ];

    const summary = computeAnalytics(
      sessions,
      { startDate: '', endDate: '', taskTag: '', sessionType: 'all' },
      '2026-01-10'
    );

    expect(summary.kpis.totalFocusSessions).toBe(2);
    expect(summary.kpis.sessionsCompleted).toBe(1);
    expect(summary.kpis.completionRate).toBe(50);
    expect(summary.kpis.totalFocusSec).toBe(2400);
    expect(summary.kpis.avgInterruptionsPerSession).toBe(1);
    expect(summary.insights.length).toBeGreaterThan(0);
  });

  it('computes current and longest streaks accurately', () => {
    const sessions = [
      makeSession('1', '2026-01-01', '2026-01-01T09:00:00Z', '2026-01-01T09:25:00Z'),
      makeSession('2', '2026-01-02', '2026-01-02T09:00:00Z', '2026-01-02T09:25:00Z'),
      makeSession('3', '2026-01-03', '2026-01-03T09:00:00Z', '2026-01-03T09:25:00Z'),
      makeSession('4', '2026-01-09', '2026-01-09T09:00:00Z', '2026-01-09T09:25:00Z'),
      makeSession('5', '2026-01-10', '2026-01-10T09:00:00Z', '2026-01-10T09:25:00Z'),
    ];
    const streaks = computeStreaks(sessions, '2026-01-10');
    expect(streaks.currentStreak).toBe(2);
    expect(streaks.longestStreak).toBe(3);
  });

  it('deduplicates overlapping focus intervals in union calculation', () => {
    const s1 = makeSession('1', '2026-01-10', '2026-01-10T09:00:00Z', '2026-01-10T09:30:00Z', { actualFocusedDurationSec: 1800 });
    const s2 = makeSession('2', '2026-01-10', '2026-01-10T09:15:00Z', '2026-01-10T09:45:00Z', { actualFocusedDurationSec: 1800 });
    expect(computeUnionFocusSeconds([s1, s2])).toBe(2700); // 45 mins union, not 60
  });
});
