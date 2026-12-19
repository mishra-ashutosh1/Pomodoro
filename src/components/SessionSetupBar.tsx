import React from 'react';
import { Battery, StickyNote, Tag } from 'lucide-react';
import { TagMeta } from '../types/pomodoro';
import { DEFAULT_TAG_COLORS } from '../utils/time';

interface SessionSetupBarProps {
  taskTag: string;
  tagColor: string;
  energyBefore: number | null;
  notes: string;
  knownTags: TagMeta[];
  noteInputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (patch: { taskTag?: string; tagColor?: string; energyBefore?: number | null; notes?: string }) => void;
}

export const SessionSetupBar: React.FC<SessionSetupBarProps> = ({
  taskTag,
  tagColor,
  energyBefore,
  notes,
  knownTags,
  noteInputRef,
  onChange,
}) => {
  const handleTagInput = (val: string) => {
    const matched = knownTags.find((t) => t.name.toLowerCase() === val.trim().toLowerCase());
    if (matched) {
      onChange({ taskTag: val, tagColor: matched.color });
    } else {
      onChange({ taskTag: val });
    }
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60 sm:grid-cols-2">
      {/* Task / Project tag with autocomplete */}
      <div>
        <label htmlFor="task-tag-input" className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
          Task / Project Tag
        </label>
        <div className="mt-1.5 flex items-center gap-2">
          <input
            id="task-tag-input"
            list="pomodoro-tag-suggestions"
            type="text"
            placeholder="e.g., Deep Work, API Refactor..."
            value={taskTag}
            onChange={(e) => handleTagInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <datalist id="pomodoro-tag-suggestions">
            {knownTags.map((t) => (
              <option key={t.name} value={t.name} />
            ))}
          </datalist>
        </div>
        <div className="mt-2 flex items-center gap-1.5" role="group" aria-label="Tag color">
          {DEFAULT_TAG_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onChange({ tagColor: color })}
              aria-label={`Select color ${color}`}
              aria-pressed={tagColor === color}
              className={`h-5 w-5 rounded-full transition-transform ${
                tagColor === color ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900' : 'opacity-75 hover:opacity-100'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      {/* Energy Before + Quick Note */}
      <div className="flex flex-col justify-between gap-3">
        <div>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Battery className="h-3.5 w-3.5" aria-hidden="true" />
            Energy Before (1–5)
          </span>
          <div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Energy level before session">
            {[1, 2, 3, 4, 5].map((lvl) => {
              const selected = energyBefore === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChange({ energyBefore: selected ? null : lvl })}
                  aria-pressed={selected}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                    selected
                      ? 'bg-rose-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="session-note-input" className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
            Session Note (Shortcut: N)
          </label>
          <input
            ref={noteInputRef}
            id="session-note-input"
            type="text"
            placeholder="Optional goal or context..."
            value={notes}
            onChange={(e) => onChange({ notes: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>
    </div>
  );
};
