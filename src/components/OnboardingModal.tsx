import React, { useState } from 'react';
import { BarChart3, CheckCircle2, Clock, FileUp, X } from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: '1. Focus with Precision',
    description:
      'Pick a task tag, set your starting energy (1–5), and start a 25-minute Pomodoro or open-ended Stopwatch. Use Space to start/pause, S to skip breaks, R to reset, and N to add a note.',
    icon: <Clock className="h-6 w-6 text-rose-500" aria-hidden="true" />,
  },
  {
    title: '2. Capture Micro-Activities',
    description:
      'Log distractions, context switches, interruptions, or breakthroughs with one tap while you work. If you switch tabs, Cadence quietly asks on return whether it was a break or a distraction.',
    icon: <CheckCircle2 className="h-6 w-6 text-emerald-500" aria-hidden="true" />,
  },
  {
    title: '3. Export, Re-import & Analyze',
    description:
      'Everything stays local in your browser. Export full-fidelity JSON or flattened CSV anytime, re-import into the Analytics tab with duplicate protection, and explore charts, streaks, and plain-English insights.',
    icon: <BarChart3 className="h-6 w-6 text-sky-500" aria-hidden="true" />,
  },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const current = STEPS[step];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
              {current.icon}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Quick Start Guide ({step + 1} of {STEPS.length})
              </p>
              <h2 id="onboarding-title" className="text-lg font-bold text-slate-900 dark:text-white">
                {current.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{current.description}</p>

        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-1.5" aria-hidden="true">
            {STEPS.map((_, idx) => (
              <span
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === step ? 'w-6 bg-rose-600' : 'w-2 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <FileUp className="hidden h-4 w-4" aria-hidden="true" />
                Get Started
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
