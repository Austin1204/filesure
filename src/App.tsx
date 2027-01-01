import { Suspense, lazy, useMemo, useState } from 'react';
import {
  Building2,
  Download,
  Printer,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { AuditLog } from './components/AuditLog';
import { ExecutiveSnapshot } from './components/ExecutiveSnapshot';
import { JsonInputModal } from './components/JsonInputModal';
import { RevenueProfitChart } from './components/RevenueProfitChart';
import { Timeline } from './components/Timeline';
import defaultFilingsJson from './data/filings.json';
import { auditCompanyFilings } from './lib/auditor';
import { validateAndParseJson } from './lib/schema';
import { buildCompanyStory } from './lib/story';

const PrintReport = lazy(() =>
  import('./components/PrintReport').then((m) => ({ default: m.PrintReport }))
);

type ViewMode = 'story' | 'print';

export function App() {
  const [rawSource, setRawSource] = useState<unknown>(defaultFilingsJson);
  const [isCustomData, setIsCustomData] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('story');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const pipeline = useMemo(() => {
    const validation = validateAndParseJson(rawSource);
    if (!validation.ok) {
      return { ok: false as const, error: validation };
    }
    const audit = auditCompanyFilings(validation.data);
    const story = buildCompanyStory(audit.cleanedData, audit.auditLog);
    return {
      ok: true as const,
      cleanedData: audit.cleanedData,
      auditLog: audit.auditLog,
      story,
    };
  }, [rawSource]);

  const handleApplyJson = (rawText: string) => {
    const validation = validateAndParseJson(rawText);
    if (!validation.ok) {
      return {
        ok: false,
        errorTitle: validation.errorTitle,
        errorMessage: validation.errorMessage,
        details: validation.details,
      };
    }
    try {
      setRawSource(JSON.parse(rawText));
    } catch {
      setRawSource(rawText);
    }
    setIsCustomData(true);
    return { ok: true };
  };

  const handleReset = () => {
    setRawSource(defaultFilingsJson);
    setIsCustomData(false);
    setViewMode('story');
  };

  const handleDownloadJson = () => {
    const jsonString = JSON.stringify(rawSource, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = pipeline.ok
      ? pipeline.cleanedData.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      : 'company-filings';
    a.href = url;
    a.download = `${slug}-filings.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (viewMode === 'print' && pipeline.ok) {
    return (
      <div className="min-h-screen bg-slate-100 py-6 print:bg-white print:py-0">
        <Suspense
          fallback={
            <div className="mx-auto max-w-5xl p-8 text-center text-sm text-slate-500">
              Preparing print report…
            </div>
          }
        >
          <PrintReport
            cleanedData={pipeline.cleanedData}
            auditLog={pipeline.auditLog}
            story={pipeline.story}
            onExitPrintView={() => setViewMode('story')}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sm:sticky sm:top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs print:hidden">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-900 text-white shadow-xs">
              <Building2 className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-900">
                  FileSure
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-xs text-slate-500">
                  A Company&apos;s Story
                </span>
                {isCustomData && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
                    Custom JSON
                  </span>
                )}
              </div>
              <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {pipeline.ok ? pipeline.cleanedData.companyName : 'Invalid Dataset'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              <span>Download JSON</span>
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-900/30"
            >
              <Upload className="h-4 w-4" strokeWidth={1.75} />
              <span>Upload / Test JSON</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('print')}
              disabled={!pipeline.ok}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
            >
              <Printer className="h-4 w-4" strokeWidth={1.75} />
              <span>Print / Save PDF</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={!isCustomData}
              title="Reset to default sample dataset"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {!pipeline.ok ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
            <h2 className="text-base font-semibold">{pipeline.error.errorTitle}</h2>
            <p className="mt-1 text-sm text-rose-800">{pipeline.error.errorMessage}</p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
              Restore Default Dataset
            </button>
          </div>
        ) : (
          <>
            {pipeline.cleanedData.note && (
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">Dataset Note:</span>{' '}
                {pipeline.cleanedData.note}
              </div>
            )}

            <ExecutiveSnapshot snapshot={pipeline.story.snapshot} />

            <RevenueProfitChart series={pipeline.story.chartSeries} />

            <AuditLog
              auditLog={pipeline.auditLog}
              healthStats={pipeline.cleanedData.healthStats}
            />

            <Timeline groups={pipeline.story.timelineGroups} />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 print:hidden">
        FileSure · Client-side MCA Filing Storyteller &amp; Data Reconciliation Engine
      </footer>

      <JsonInputModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onApplyJson={handleApplyJson}
        onResetDefault={handleReset}
      />
    </div>
  );
}

export default App;
