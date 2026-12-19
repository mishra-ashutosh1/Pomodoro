import React from 'react';
import { SessionType, TimerMode } from '../types/pomodoro';
import { formatDurationClock } from '../utils/time';

interface TimerRingProps {
  displaySeconds: number;
  progress: number; // 0..1
  sessionType: SessionType;
  mode: TimerMode;
  status: 'idle' | 'running' | 'paused';
  cycleCount: number;
  sessionsBeforeLongBreak: number;
}

export const TimerRing: React.FC<TimerRingProps> = ({
  displaySeconds,
  progress,
  sessionType,
  mode,
  status,
  cycleCount,
  sessionsBeforeLongBreak,
}) => {
  const size = 280;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, progress)));

  const isFocus = sessionType === 'focus';
  const ringColor = isFocus
    ? 'stroke-rose-600 dark:stroke-rose-500'
    : sessionType === 'short_break'
      ? 'stroke-emerald-500 dark:stroke-emerald-400'
      : 'stroke-sky-500 dark:stroke-sky-400';

  const phaseLabel =
    mode === 'stopwatch' && isFocus
      ? 'Stopwatch Focus'
      : isFocus
        ? 'Focus Session'
        : sessionType === 'short_break'
          ? 'Short Break'
          : 'Long Break';

  const badgeClasses = isFocus
    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
    : sessionType === 'short_break'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
      : 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300';

  const untilLong = Math.max(0, sessionsBeforeLongBreak - cycleCount);

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-56 w-56 items-center justify-center sm:h-[280px] sm:w-[280px]">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full -rotate-90 transform"
          role="img"
          aria-label={`${phaseLabel} timer: ${formatDurationClock(displaySeconds)}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-slate-200 dark:stroke-slate-800"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={`${ringColor} transition-[stroke-dashoffset,stroke] duration-300 ease-out`}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${badgeClasses}`}>
            {phaseLabel}
          </span>
          <div
            className={`font-mono-timer mt-2 text-5xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl ${
              status === 'running' ? 'motion-safe:animate-pulse' : ''
            }`}
            style={{ animationDuration: '4s' }}
          >
            {formatDurationClock(displaySeconds)}
          </div>
          <span className="mt-1.5 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {status === 'idle' ? 'Ready' : status === 'paused' ? 'Paused' : mode === 'stopwatch' ? 'Counting up' : 'In progress'}
          </span>
        </div>
      </div>

      {/* Cycle counter: ●●●○ "3 of 4 until long break" */}
      <div className="mt-4 flex flex-col items-center gap-1.5" aria-label={`Cycle ${cycleCount} of ${sessionsBeforeLongBreak}`}>
        <div className="flex items-center gap-2">
          {Array.from({ length: sessionsBeforeLongBreak }).map((_, idx) => {
            const filled = idx < cycleCount;
            return (
              <span
                key={idx}
                className={`h-3 w-3 rounded-full transition-colors ${
                  filled
                    ? 'bg-rose-600 dark:bg-rose-500'
                    : 'border-2 border-slate-300 bg-transparent dark:border-slate-700'
                }`}
              />
            );
          })}
        </div>
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {cycleCount} of {sessionsBeforeLongBreak} completed · {untilLong === 0 ? 'Long break next' : `${untilLong} until long break`}
        </p>
      </div>
    </div>
  );
};
