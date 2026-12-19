import { describe, expect, it } from 'vitest';
import {
  computeDisplaySeconds,
  computeElapsedMs,
  formatDurationClock,
  splitSessionByLocalDate,
} from './time';

describe('timer math (timestamp-based)', () => {
  it('computes elapsed ms accurately across pauses and tab sleep', () => {
    const base = 1_700_000_000_000;
    expect(computeElapsedMs({ status: 'idle', accumulatedActiveMs: 0, lastResumedAtMs: null }, base)).toBe(0);

    // Running for 12.5 seconds (simulating background tab sleep)
    expect(
      computeElapsedMs(
        { status: 'running', accumulatedActiveMs: 5000, lastResumedAtMs: base },
        base + 12500
      )
    ).toBe(17500);

    // Paused ignores nowMs
    expect(
      computeElapsedMs(
        { status: 'paused', accumulatedActiveMs: 17500, lastResumedAtMs: null },
        base + 99999
      )
    ).toBe(17500);
  });

  it('computes pomodoro countdown and completion accurately', () => {
    const base = 1_700_000_000_000;
    const res = computeDisplaySeconds(
      {
        mode: 'pomodoro',
        status: 'running',
        accumulatedActiveMs: 0,
        lastResumedAtMs: base,
        plannedDurationSec: 1500,
      },
      base + 60_000
    );
    expect(res.displaySeconds).toBe(1440);
    expect(res.elapsedSeconds).toBe(60);
    expect(res.isComplete).toBe(false);

    const done = computeDisplaySeconds(
      {
        mode: 'pomodoro',
        status: 'running',
        accumulatedActiveMs: 0,
        lastResumedAtMs: base,
        plannedDurationSec: 1500,
      },
      base + 1_505_000
    );
    expect(done.displaySeconds).toBe(0);
    expect(done.isComplete).toBe(true);
    expect(done.progress).toBe(1);
  });

  it('computes stopwatch count-up without fixed limit', () => {
    const base = 1_700_000_000_000;
    const res = computeDisplaySeconds(
      {
        mode: 'stopwatch',
        status: 'running',
        accumulatedActiveMs: 0,
        lastResumedAtMs: base,
        plannedDurationSec: 0,
      },
      base + 3725_000
    );
    expect(res.displaySeconds).toBe(3725);
    expect(res.isComplete).toBe(false);
    expect(formatDurationClock(res.displaySeconds)).toBe('01:02:05');
  });

  it('splits midnight-crossing sessions proportionally across local dates', () => {
    const start = new Date(2026, 0, 15, 23, 50, 0, 0).toISOString(); // 23:50 local
    const end = new Date(2026, 0, 16, 0, 10, 0, 0).toISOString(); // 00:10 local (20m total)
    const segments = splitSessionByLocalDate(start, end, 1200);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toEqual({ date: '2026-01-15', seconds: 600 });
    expect(segments[1]).toEqual({ date: '2026-01-16', seconds: 600 });
  });
});
