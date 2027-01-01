import { useRef, useState } from 'react';
import { AlertCircle, FileJson, RefreshCw, Upload, X } from 'lucide-react';

interface JsonInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyJson: (rawText: string) => { ok: boolean; errorTitle?: string; errorMessage?: string; details?: string[] };
  onResetDefault: () => void;
}

export function JsonInputModal({
  isOpen,
  onClose,
  onApplyJson,
  onResetDefault,
}: JsonInputModalProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<{
    title: string;
    message: string;
    details?: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSubmit = () => {
    const res = onApplyJson(text);
    if (!res.ok) {
      setError({
        title: res.errorTitle ?? 'Invalid JSON',
        message: res.errorMessage ?? 'Could not parse the provided JSON.',
        details: res.details,
      });
      return;
    }
    setError(null);
    setText('');
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setText(content);
      setError(null);
    };
    reader.onerror = () => {
      setError({
        title: 'File Read Error',
        message: 'Could not read the selected file. Please ensure it is a valid UTF-8 .json file.',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setError(null);
    setText('');
    onResetDefault();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="json-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs print:hidden"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
              <FileJson className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 id="json-modal-title" className="text-base font-semibold text-slate-900">
                Upload or Paste Company Filings JSON
              </h2>
              <p className="text-xs text-slate-500">
                Test custom MCA-style JSON payloads — runs 100% locally in your browser.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Upload className="h-4 w-4" strokeWidth={1.75} />
              Choose .json File
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Reset to Default Dataset
            </button>
          </div>

          {/* Quick Edge-Case Presets for Reviewers */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span className="font-medium text-slate-600">Quick edge-case tests:</span>
            <button
              type="button"
              onClick={() => {
                setText('{ "company": "Broken Corp", "filings": [ ');
                setError(null);
              }}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 hover:bg-slate-100"
            >
              Malformed JSON
            </button>
            <button
              type="button"
              onClick={() => {
                setText(JSON.stringify({ company: 'Empty Holdings Ltd', filings: [] }, null, 2));
                setError(null);
              }}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 hover:bg-slate-100"
            >
              Empty Filings
            </button>
            <button
              type="button"
              onClick={() => {
                const filings = Array.from({ length: 600 }, (_, idx) => {
                  const yr = 2000 + (idx % 25);
                  const fy = `${yr}-${String((yr + 1) % 100).padStart(2, '0')}`;
                  return {
                    id: `STRESS-${idx + 1}`,
                    form: idx % 2 === 0 ? 'Accounts' : 'Annual return',
                    filed: `${yr + 1}-10-28`,
                    financial_year: fy,
                    ...(idx % 2 === 0
                      ? { unit: 'lakhs', revenue: 120 + (idx % 50), profit: 14 + (idx % 10) }
                      : { shareholders: 4 }),
                  };
                });
                setText(
                  JSON.stringify({ company: 'High-Volume Enterprises Ltd', filings }, null, 2)
                );
                setError(null);
              }}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 hover:bg-slate-100"
            >
              600-Filing Stress Test
            </button>
          </div>

          <div>
            <label htmlFor="json-textarea" className="sr-only">
              Company Filings JSON
            </label>
            <textarea
              id="json-textarea"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(null);
              }}
              placeholder='{ "company": "Acme Private Limited", "filings": [ ... ] }'
              rows={11}
              spellCheck={false}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/15"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.75} />
                <div className="space-y-1">
                  <div className="font-semibold text-rose-900">{error.title}</div>
                  <p>{error.message}</p>
                  {error.details && error.details.length > 0 && (
                    <ul className="mt-1 list-disc pl-4 text-rose-700">
                      {error.details.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-900/30"
          >
            Analyze JSON
          </button>
        </div>
      </div>
    </div>
  );
}
