import React, { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileJson, FileSpreadsheet, Upload } from 'lucide-react';
import { DuplicateStrategy, ImportMode, ImportPreview, SessionRecord } from '../types/pomodoro';
import {
  buildExportFilename,
  buildExportPayload,
  sessionsToCsv,
  triggerFileDownload,
} from '../utils/exportData';
import { applyImport, parseAndValidateImport } from '../utils/importData';

interface ImportExportViewProps {
  sessions: SessionRecord[];
  onImportComplete: (nextSessions: SessionRecord[], summary: string) => void;
}

export const ImportExportView: React.FC<ImportExportViewProps> = ({ sessions, onImportComplete }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [duplicateStrategy, setDuplicateStrategy] = useState<DuplicateStrategy>('skip');
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleExportJson = () => {
    const payload = buildExportPayload(sessions);
    const name = buildExportFilename(sessions, 'json');
    triggerFileDownload(JSON.stringify(payload, null, 2), name, 'application/json');
  };

  const handleExportCsv = () => {
    const csv = sessionsToCsv(sessions);
    const name = buildExportFilename(sessions, 'csv');
    triggerFileDownload(csv, name, 'text/csv;charset=utf-8');
  };

  const processFile = async (file: File) => {
    const text = await file.text();
    const result = parseAndValidateImport(text, file.name, sessions);
    setFileName(file.name);
    setPreview(result);
    setConfirmReplace(false);
    setStatusMessage(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleApplyImport = () => {
    if (!preview) return;
    if (importMode === 'replace' && !confirmReplace) return;

    const { sessions: nextSessions, added, overwritten, skipped } = applyImport(
      sessions,
      preview,
      duplicateStrategy,
      importMode
    );
    const summary = `Imported ${added} new, ${overwritten} overwritten, ${skipped} skipped.`;
    onImportComplete(nextSessions, summary);
    setStatusMessage(summary);
    setPreview(null);
    setConfirmReplace(false);
  };

  const invalidRows = preview?.rows.filter((r) => r.status === 'invalid') ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      {/* Export Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Export Session Data</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Download all {sessions.length} locally stored sessions with full metadata, pause logs, and micro-activities.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={sessions.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <FileJson className="h-4 w-4" aria-hidden="true" />
            Export JSON (Full Fidelity)
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={sessions.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Export CSV (Flattened)
          </button>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Next filename: <code className="font-mono">{buildExportFilename(sessions, 'json')}</code>
        </p>
      </section>

      {/* Import Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Import Data into Analytics</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Re-import a previously exported JSON or CSV file. Every record is validated before any changes are applied.
        </p>

        {statusMessage && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
            isDragging
              ? 'border-rose-500 bg-rose-50/60 dark:bg-rose-950/20'
              : 'border-slate-300 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/40'
          }`}
        >
          <Upload className="h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            Drag and drop a <code className="font-mono">.json</code> or <code className="font-mono">.csv</code> file here
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">or</p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Choose File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
              e.target.value = '';
            }}
          />
        </div>

        {/* Validation Preview */}
        {preview && (
          <div className="mt-6 space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Preview: {fileName}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Format: {preview.sourceFormat.toUpperCase()}
                  {preview.schemaVersion !== null ? ` · Schema v${preview.schemaVersion}` : ''} · {preview.totalRows} rows
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {preview.validCount} valid
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  {preview.duplicateCount} duplicate
                </span>
                <span className="rounded-full bg-rose-100 px-2.5 py-1 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {preview.invalidCount} invalid
                </span>
              </div>
            </div>

            {preview.globalErrors.length > 0 && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                {preview.globalErrors.map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}

            {invalidRows.length > 0 && (
              <div className="max-h-44 overflow-y-auto rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs dark:border-rose-900/60 dark:bg-rose-950/30">
                <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-rose-800 dark:text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Row Validation Errors (invalid rows will not be silently imported):
                </p>
                <ul className="space-y-1 text-rose-700 dark:text-rose-300">
                  {invalidRows.slice(0, 25).map((r) => (
                    <li key={r.rowIndex}>
                      Row {r.rowIndex}
                      {r.rawId ? ` (${r.rawId})` : ''}: {r.errors.join(' ')}
                    </li>
                  ))}
                  {invalidRows.length > 25 && <li>...and {invalidRows.length - 25} more invalid rows.</li>}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="dup-strategy" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Duplicate Handling
                </label>
                <select
                  id="dup-strategy"
                  value={duplicateStrategy}
                  onChange={(e) => setDuplicateStrategy(e.target.value as DuplicateStrategy)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="skip">Skip duplicates</option>
                  <option value="overwrite">Overwrite existing</option>
                  <option value="keep_both">Keep both (assign new ID)</option>
                </select>
              </div>

              <div>
                <label htmlFor="import-mode" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Import Mode
                </label>
                <select
                  id="import-mode"
                  value={importMode}
                  onChange={(e) => {
                    setImportMode(e.target.value as ImportMode);
                    setConfirmReplace(false);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="merge">Merge with existing data</option>
                  <option value="replace">Replace all existing data</option>
                </select>
              </div>
            </div>

            {importMode === 'replace' && (
              <label className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <input
                  type="checkbox"
                  checked={confirmReplace}
                  onChange={(e) => setConfirmReplace(e.target.checked)}
                  className="h-4 w-4 accent-rose-600"
                />
                I understand this will permanently replace all {sessions.length} existing sessions.
              </label>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  (preview.validCount === 0 && preview.duplicateCount === 0) ||
                  (importMode === 'replace' && !confirmReplace)
                }
                onClick={handleApplyImport}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Apply Import
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
