import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarClock,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { AuditLog } from './components/AuditLog';
import { FinancialLedger } from './components/FinancialLedger';
import { GovernanceStrip } from './components/GovernanceStrip';
import { JsonInputModal } from './components/JsonInputModal';
import {
  OverviewSummary,
  type WorkspacePage,
} from './components/OverviewSummary';
import { QuickTourModal } from './components/QuickTourModal';
import { RevenueProfitChart } from './components/RevenueProfitChart';
import { Timeline } from './components/Timeline';
import defaultFilingsJson from './data/filings.json';
import { auditCompanyFilings } from './lib/auditor';
import { validateAndParseJson } from './lib/schema';
import { buildCompanyStory } from './lib/story';

const PrintReport = lazy(() =>
  import('./components/PrintReport').then((m) => ({ default: m.PrintReport }))
);

type ViewMode = 'workspace' | 'print';

export function App() {
  const [rawSource, setRawSource] = useState<unknown>(defaultFilingsJson);
  const [isCustomData, setIsCustomData] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('workspace');
  const [unitFixApplied, setUnitFixApplied] = useState(true);
  const [selectedFy, setSelectedFy] = useState<string | null>(null);
  const [focusedIssueId, setFocusedIssueId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<WorkspacePage>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);

  const pipeline = useMemo(() => {
    const validation = validateAndParseJson(rawSource);
    if (!validation.ok) {
      return { ok: false as const, error: validation };
    }
    const audit = auditCompanyFilings(validation.data, {
      applySuspectedUnitFix: unitFixApplied,
    });
    const story = buildCompanyStory(audit.cleanedData, audit.auditLog);
    return {
      ok: true as const,
      cleanedData: audit.cleanedData,
      auditLog: audit.auditLog,
      story,
    };
  }, [rawSource, unitFixApplied]);

  const storageKey = pipeline.ok
    ? `filesure-resolved:${pipeline.cleanedData.companyName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}`
    : 'filesure-resolved:default';

  const [resolvedIds, setResolvedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? new Set(JSON.parse(saved) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setResolvedIds(saved ? new Set(JSON.parse(saved) as string[]) : new Set());
    } catch {
      setResolvedIds(new Set());
    }
  }, [storageKey]);

  const handleToggleResolved = (id: string) => {
    setResolvedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleInspectIssue = (issueId: string) => {
    setFocusedIssueId(issueId);
    setActivePage('audit-log');
    setIsDrawerOpen(false);
    setTimeout(() => {
      const el = document.getElementById(`audit-issue-${issueId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const criticalCount = pipeline.ok
    ? pipeline.auditLog.filter((l) => l.severity === 'error').length
    : 0;
  const warningCount = pipeline.ok
    ? pipeline.auditLog.filter(
        (l) => l.severity === 'warning' || l.severity === 'duplicate'
      ).length
    : 0;

  const navigateTo = (page: WorkspacePage) => {
    setActivePage(page);
    setIsDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectFy = (fy: string) => {
    setSelectedFy(fy);
    setActivePage('timeline');
    setTimeout(() => {
      const el = document.getElementById(`timeline-fy-${fy}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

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
    setSelectedFy(null);
    setActivePage('overview');
    return { ok: true };
  };

  const handleReset = () => {
    setRawSource(defaultFilingsJson);
    setIsCustomData(false);
    setSelectedFy(null);
    setActivePage('overview');
    setViewMode('workspace');
    setIsDrawerOpen(false);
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
    setIsExportOpen(false);
    setIsDrawerOpen(false);
  };

  const handleDownloadCsv = () => {
    if (!pipeline.ok) return;
    const headers = [
      'Financial Year',
      'Filing ID',
      'Revenue (INR)',
      'Net Profit (INR)',
      'Profit Margin (%)',
      'YoY Revenue (%)',
      'Status',
    ];
    const rows = pipeline.story.chartSeries.map((pt) => {
      const fyRec = pipeline.cleanedData.financialYears.find((f) => f.fy === pt.fy);
      return [
        pt.fy,
        fyRec?.accountsFilingId ?? '',
        pt.revenueInr ?? '',
        pt.profitInr ?? '',
        pt.marginPct !== null ? pt.marginPct.toFixed(1) : '',
        pt.yoyRevenuePct !== null ? pt.yoyRevenuePct.toFixed(1) : '',
        fyRec?.status ?? '',
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = pipeline.cleanedData.companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${slug}-financials.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setIsExportOpen(false);
    setIsDrawerOpen(false);
  };

  if (viewMode === 'print' && pipeline.ok) {
    return (
      <div className="min-h-screen bg-slate-100 py-6 print:bg-white print:py-0">
        <Suspense
          fallback={
            <div className="mx-auto max-w-5xl p-8 text-center text-sm text-slate-500">
              Preparing PDF summary…
            </div>
          }
        >
          <PrintReport
            cleanedData={pipeline.cleanedData}
            auditLog={pipeline.auditLog}
            story={pipeline.story}
            unitFixApplied={unitFixApplied}
            onExitPrintView={() => setViewMode('workspace')}
          />
        </Suspense>
      </div>
    );
  }

  const navItems: {
    id: WorkspacePage;
    label: string;
    Icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'financials', label: 'Financials', Icon: BarChart3 },
    {
      id: 'audit-log',
      label: 'Audit Issues',
      Icon: ShieldCheck,
      badge: pipeline.ok ? pipeline.auditLog.length : undefined,
    },
    { id: 'timeline', label: 'Company Story', Icon: CalendarClock },
    { id: 'governance', label: 'Board & Capital', Icon: Landmark },
  ];

  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex h-full flex-col overflow-y-auto bg-white">
      {/* Top Brand Area */}
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-900 text-white">
            <Building2 className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold tracking-tight text-slate-900">
              FileSure
            </div>
            <div className="text-[11px] text-slate-500">Company Story</div>
          </div>
        </div>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Primary Navigation Links */}
      <nav aria-label="Primary sidebar navigation" className="flex-1 space-y-0.5 py-3">
        <div className="px-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Sections
        </div>
        {navItems.map(({ id, label, Icon, badge }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigateTo(id)}
              className={`flex min-h-[48px] w-full items-center justify-between px-4 py-2 text-left text-xs transition-colors lg:min-h-0 ${
                isActive
                  ? 'border-r-2 border-blue-900 bg-blue-50 font-medium text-blue-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{label}</span>
              </span>
              {badge !== undefined && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 tabular-nums">
                  {badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => {
              setIsDrawerOpen(false);
              setIsTourOpen(true);
            }}
            className="flex min-h-[44px] w-full items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 lg:min-h-0"
          >
            <HelpCircle className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
            <span>Quick Tour / Need Help?</span>
          </button>
        </div>
      </nav>

      {/* Bottom: Global Data Mode Toggle & Quick Actions */}
      <div className="space-y-3 border-t border-slate-200 p-3.5">
        <div>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Data Unit Mode
          </div>
          <div
            role="group"
            aria-label="Unit reconciliation mode"
            className="grid grid-cols-2 rounded-md border border-slate-200 bg-slate-50 p-0.5"
          >
            <button
              type="button"
              onClick={() => setUnitFixApplied(false)}
              className={`min-h-[40px] rounded px-2 py-1 text-[11px] font-medium transition-colors lg:min-h-0 ${
                !unitFixApplied
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Raw Units
            </button>
            <button
              type="button"
              onClick={() => setUnitFixApplied(true)}
              className={`min-h-[40px] rounded px-2 py-1 text-[11px] font-medium transition-colors lg:min-h-0 ${
                unitFixApplied
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Unit Fix
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div>
            <button
              type="button"
              onClick={() => {
                setIsDrawerOpen(false);
                setIsModalOpen(true);
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-blue-900 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 lg:min-h-0"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>+ Upload Company File</span>
            </button>
            <p className="mt-1 text-center text-[10px] text-slate-400">
              Supports .json files
            </p>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsExportOpen((o) => !o)}
              className="flex min-h-[48px] w-full items-center justify-between rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:min-h-0"
            >
              <span className="inline-flex items-center gap-2">
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Export Report</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  isExportOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.75}
              />
            </button>

            {isExportOpen && (
              <div className="mt-1 space-y-0.5 rounded-md border border-slate-200 bg-white p-1 shadow-md">
                <button
                  type="button"
                  onClick={() => {
                    setIsExportOpen(false);
                    setIsDrawerOpen(false);
                    setViewMode('print');
                  }}
                  disabled={!pipeline.ok}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Printer className="h-3.5 w-3.5 text-blue-900" strokeWidth={1.75} />
                  <span>PDF Summary</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  disabled={!pipeline.ok}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <FileSpreadsheet
                    className="h-3.5 w-3.5 text-emerald-600"
                    strokeWidth={1.75}
                  />
                  <span>CSV / Excel Table</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-50"
                >
                  <FileText className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.75} />
                  <span>Raw JSON</span>
                </button>
              </div>
            )}
          </div>

          {isCustomData && (
            <button
              type="button"
              onClick={handleReset}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 lg:min-h-0"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reset to Default</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Desktop Fixed Left Sidebar (lg+) */}
      <aside
        className={`hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0 transition-all duration-200 print:hidden ${
          isSidebarOpen
            ? 'lg:w-64 lg:border-r lg:border-slate-200'
            : 'lg:w-0 lg:overflow-hidden lg:border-r-0'
        }`}
      >
        <div className="h-full w-64">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer (< lg) */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setIsDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-14 border-b border-slate-200 bg-white/95 backdrop-blur-xs print:hidden">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
                title={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
                className="hidden items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:inline-flex"
              >
                {isSidebarOpen ? (
                  <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>

              <div className="flex min-w-0 items-center gap-2 text-xs sm:text-sm">
                <span className="hidden font-semibold text-slate-500 sm:inline">
                  Companies
                </span>
                <span className="hidden text-slate-300 sm:inline">/</span>
                <h1 className="truncate font-semibold tracking-tight text-slate-900">
                  {pipeline.ok ? pipeline.cleanedData.companyName : 'Invalid Dataset'}
                </h1>
              </div>

              {pipeline.ok && (
                <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 md:inline-flex tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  Active
                  {pipeline.cleanedData.incorporationDate &&
                    ` · Inc. ${pipeline.cleanedData.incorporationDate}`}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setIsTourOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <HelpCircle className="h-3.5 w-3.5 text-blue-900" strokeWidth={1.75} />
                <span className="hidden sm:inline">Need Help?</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('print')}
                disabled={!pipeline.ok}
                aria-label="Export PDF Summary"
                className="hidden items-center gap-1.5 rounded-md bg-blue-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40 lg:inline-flex"
              >
                <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>PDF Summary</span>
              </button>
            </div>
          </div>
        </header>

        {/* Single-Page View Content (Subsections hidden until selected) */}
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-4 px-4 py-4 pb-20 sm:px-6 lg:px-8 lg:py-4 lg:pb-6">
          {!pipeline.ok ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-rose-900">
              <h2 className="text-base font-semibold">{pipeline.error.errorTitle}</h2>
              <p className="mt-1 text-sm text-rose-800">{pipeline.error.errorMessage}</p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 inline-flex min-h-[48px] items-center gap-1.5 rounded-md bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 lg:min-h-0"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                Restore Default Dataset
              </button>
            </div>
          ) : (
            <>
              {activePage === 'overview' && (
                <OverviewSummary
                  cleanedData={pipeline.cleanedData}
                  auditLog={pipeline.auditLog}
                  story={pipeline.story}
                  resolvedIds={resolvedIds}
                  criticalCount={criticalCount}
                  warningCount={warningCount}
                  unitFixApplied={unitFixApplied}
                  onNavigate={navigateTo}
                  onInspectIssue={handleInspectIssue}
                />
              )}

              {activePage === 'financials' && (
                <section
                  id="financials"
                  aria-label="Financial Performance Workspace"
                  className="grid grid-cols-1 gap-4 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7">
                    <RevenueProfitChart
                      series={pipeline.story.chartSeries}
                      unitFixApplied={unitFixApplied}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <FinancialLedger
                      cleanedData={pipeline.cleanedData}
                      chartSeries={pipeline.story.chartSeries}
                      selectedFy={selectedFy}
                      onSelectFy={handleSelectFy}
                    />
                  </div>
                </section>
              )}

              {activePage === 'audit-log' && (
                <AuditLog
                  auditLog={pipeline.auditLog}
                  healthStats={pipeline.cleanedData.healthStats}
                  resolvedIds={resolvedIds}
                  onToggleResolved={handleToggleResolved}
                  focusedIssueId={focusedIssueId}
                  unitFixApplied={unitFixApplied}
                />
              )}

              {activePage === 'timeline' && (
                <Timeline
                  groups={pipeline.story.timelineGroups}
                  highlightedFy={selectedFy}
                />
              )}

              {activePage === 'governance' && (
                <GovernanceStrip
                  cleanedData={pipeline.cleanedData}
                  auditLog={pipeline.auditLog}
                  resolvedIds={resolvedIds}
                  onInspectIssue={handleInspectIssue}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500 print:hidden">
          FileSure · Plain-Language Filing Intelligence · 100% Client-Side
        </footer>
      </div>

      {/* Sticky Mobile Bottom Action Bar (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-xs lg:hidden print:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          {activePage === 'overview' ? (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-blue-900 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Upload className="h-4 w-4" strokeWidth={1.75} />
              <span>+ Upload File</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
            >
              <LayoutDashboard className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
              <span>Overview</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigateTo('audit-log')}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              activePage === 'audit-log'
                ? 'border-blue-900 bg-blue-900 text-white'
                : 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50'
            }`}
          >
            <ShieldCheck
              className={`h-4 w-4 ${
                activePage === 'audit-log' ? 'text-white' : 'text-amber-600'
              }`}
              strokeWidth={1.75}
            />
            <span>View Issues</span>
            {pipeline.ok && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  activePage === 'audit-log'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {pipeline.auditLog.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <JsonInputModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onApplyJson={handleApplyJson}
        onResetDefault={handleReset}
      />

      <QuickTourModal
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
      />
    </div>
  );
}

export default App;
