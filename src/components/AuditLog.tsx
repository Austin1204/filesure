import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  ShieldCheck,
} from 'lucide-react';
import type { AuditLogEntry, AuditSeverity, DataHealthStats } from '../lib/auditor';

interface AuditLogProps {
  auditLog: AuditLogEntry[];
  healthStats: DataHealthStats;
  resolvedIds: Set<string>;
  onToggleResolved: (id: string) => void;
  focusedIssueId?: string | null;
  unitFixApplied?: boolean;
  disablePagination?: boolean;
}

type AuditUrgencyFilter = 'all' | 'immediate' | 'warnings' | 'clear';

const PAGE_SIZE = 6;

const SEVERITY_META: Record<
  AuditSeverity,
  {
    label: 'Critical' | 'Warning' | 'Info';
    rank: number;
    badgeClass: string;
    Icon: typeof AlertCircle;
  }
> = {
  error: {
    label: 'Critical',
    rank: 0,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: AlertCircle,
  },
  warning: {
    label: 'Warning',
    rank: 1,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  duplicate: {
    label: 'Warning',
    rank: 1,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  info: {
    label: 'Info',
    rank: 2,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Info,
  },
};

export function AuditLog({
  auditLog,
  healthStats,
  resolvedIds,
  onToggleResolved,
  focusedIssueId = null,
  unitFixApplied = true,
  disablePagination = false,
}: AuditLogProps) {
  const [filter, setFilter] = useState<AuditUrgencyFilter>('all');
  const [showLegend, setShowLegend] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const firstCritical = auditLog.find((l) => l.severity === 'error');
    return firstCritical ? new Set([firstCritical.id]) : new Set();
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (focusedIssueId) {
      setFilter('all');
      setExpandedIds((prev) => new Set(prev).add(focusedIssueId));
    }
  }, [focusedIssueId]);

  const getIssueState = (
    entry: AuditLogEntry
  ): 'Open' | 'Auto-Fixed' | 'Resolved' => {
    if (resolvedIds.has(entry.id)) return 'Resolved';
    if (entry.verificationStatus === 'Auto-Standardized' || entry.severity === 'info') {
      return 'Auto-Fixed';
    }
    if (entry.isUnitFixable && unitFixApplied) return 'Auto-Fixed';
    return 'Open';
  };

  const matchesFilter = (entry: AuditLogEntry, f: AuditUrgencyFilter) => {
    const state = getIssueState(entry);
    if (f === 'all') return true;
    if (f === 'immediate') return entry.severity === 'error' && state === 'Open';
    if (f === 'warnings')
      return (
        (entry.severity === 'warning' || entry.severity === 'duplicate') &&
        state === 'Open'
      );
    return state !== 'Open';
  };

  // Default sort: Open items first, then Critical -> Warning -> Info
  const sorted = [...auditLog].sort((a, b) => {
    const stateA = getIssueState(a) === 'Open' ? 0 : 1;
    const stateB = getIssueState(b) === 'Open' ? 0 : 1;
    if (stateA !== stateB) return stateA - stateB;
    return SEVERITY_META[a.severity].rank - SEVERITY_META[b.severity].rank;
  });

  const filtered = sorted.filter((item) => matchesFilter(item, filter));
  const totalPages = disablePagination
    ? 1
    : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = disablePagination
    ? filtered
    : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Separate open/detailed cards (2-col grid) from compact Auto-Fixed/Info rows
  const openOrDetailed = visibleRows.filter(
    (r) => getIssueState(r) === 'Open' || r.severity === 'error' || r.id === focusedIssueId
  );
  const compactItems = visibleRows.filter(
    (r) => !openOrDetailed.includes(r)
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const totalAnalyzed =
    healthStats.verifiedCount + healthStats.flaggedCount + healthStats.invalidCount;
  const verifiedPct =
    totalAnalyzed > 0 ? (healthStats.verifiedCount / totalAnalyzed) * 100 : 0;
  const flaggedPct =
    totalAnalyzed > 0 ? (healthStats.flaggedCount / totalAnalyzed) * 100 : 0;
  const invalidPct =
    totalAnalyzed > 0 ? (healthStats.invalidCount / totalAnalyzed) * 100 : 0;

  const filterButtons: { id: AuditUrgencyFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All Issues', count: auditLog.length },
    {
      id: 'immediate',
      label: 'Needs Immediate Fix',
      count: auditLog.filter((l) => matchesFilter(l, 'immediate')).length,
    },
    {
      id: 'warnings',
      label: 'Warning Flags',
      count: auditLog.filter((l) => matchesFilter(l, 'warnings')).length,
    },
    {
      id: 'clear',
      label: 'Fixed / Clear',
      count: auditLog.filter((l) => matchesFilter(l, 'clear')).length,
    },
  ];

  const renderStatePill = (state: 'Open' | 'Auto-Fixed' | 'Resolved') => {
    if (state === 'Resolved') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
          <Check className="h-3 w-3" strokeWidth={2} />
          Resolved
        </span>
      );
    }
    if (state === 'Auto-Fixed') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-900">
          Auto-Fixed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
        Open
      </span>
    );
  };

  return (
    <section
      id="audit-log"
      aria-labelledby="audit-log-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 scroll-mt-20 print:break-inside-avoid"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-900" strokeWidth={1.75} />
            <h2
              id="audit-log-heading"
              className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg"
            >
              Audit Issues &amp; Required Fixes
            </h2>
            <button
              type="button"
              onClick={() => setShowLegend((v) => !v)}
              aria-expanded={showLegend}
              aria-label="Explain audit severity and state badges"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-900 print:hidden"
            >
              <Info className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Sorted by severity (Critical first). Unit Fix is controlled in the sidebar (currently{' '}
            <span className="font-mono font-medium text-slate-800">
              {unitFixApplied ? 'Unit Fix: On' : 'Raw Units'}
            </span>
            ).
          </p>
        </div>

        {/* Urgency Filter Chips */}
        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0 print:hidden">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                setFilter(btn.id);
                setPage(1);
              }}
              className={`min-h-[40px] shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors tabular-nums lg:min-h-0 ${
                filter === btn.id
                  ? 'border-blue-900 bg-blue-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {btn.label} ({btn.count})
            </button>
          ))}
        </div>
      </div>

      {/* Badge Legend */}
      {showLegend && (
        <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 print:hidden">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <span className="font-semibold text-slate-900">Severity:</span>{' '}
              <span className="text-rose-700 font-medium">Critical</span> (data gap, chronology, or unit error) ·{' '}
              <span className="text-amber-800 font-medium">Warning</span> (revision, duplicate, date format) ·{' '}
              <span className="text-slate-700 font-medium">Info</span> (ordering/note).
            </div>
            <div>
              <span className="font-semibold text-slate-900">State:</span>{' '}
              <span className="font-medium">Open</span> (needs CA/user review) ·{' '}
              <span className="font-medium text-blue-900">Auto-Fixed</span> (standardized automatically) ·{' '}
              <span className="font-medium text-emerald-700">Resolved</span> (marked reviewed by you).
            </div>
          </div>
        </div>
      )}

      {/* Integrity Breakdown Bar */}
      <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-700 tabular-nums">
            Filing Quality Breakdown ({healthStats.totalRawFilings} total filings)
          </span>
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Clean: {healthStats.verifiedCount}
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-800">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Auto-Fixed: {healthStats.flaggedCount}
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-700">
              <span className="h-2 w-2 rounded-full bg-rose-600" />
              Needs Review: {healthStats.invalidCount}
            </span>
          </div>
        </div>
        <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
          {verifiedPct > 0 && (
            <div className="bg-emerald-600" style={{ width: `${verifiedPct}%` }} />
          )}
          {flaggedPct > 0 && (
            <div className="bg-amber-500" style={{ width: `${flaggedPct}%` }} />
          )}
          {invalidPct > 0 && (
            <div className="bg-rose-600" style={{ width: `${invalidPct}%` }} />
          )}
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
          <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          No issues match this filter. Switch to &ldquo;All Issues&rdquo; to view all findings.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {/* Open / Critical Cards (2-col grid, natural height) */}
          {openOrDetailed.length > 0 && (
            <div
              className={`grid items-start gap-3 ${
                disablePagination ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {openOrDetailed.map((entry) => {
                const meta = SEVERITY_META[entry.severity];
                const Icon = meta.Icon;
                const state = getIssueState(entry);
                const isOpen = disablePagination || expandedIds.has(entry.id);
                const isFocused = focusedIssueId === entry.id;
                const titleText = entry.plainTitle ?? entry.issue;

                return (
                  <article
                    key={entry.id}
                    id={`audit-issue-${entry.id}`}
                    className={`flex flex-col rounded-lg border transition-colors ${
                      isFocused
                        ? 'border-blue-900 ring-1 ring-blue-900/20 bg-white'
                        : state === 'Resolved'
                          ? 'border-emerald-200 bg-emerald-50/25'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-col gap-2.5 p-4">
                      {/* 1. Independent Severity + State Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                          >
                            <Icon className="h-3 w-3" strokeWidth={1.75} />
                            {meta.label}
                          </span>
                          {renderStatePill(state)}
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {entry.id} · {entry.affectedRecord}
                          {entry.financialYear ? ` · FY ${entry.financialYear}` : ''}
                        </span>
                      </div>

                      {/* 2. Issue title */}
                      <h3 className="text-sm font-semibold leading-snug text-slate-900">
                        {titleText}
                      </h3>

                      {/* 3. Short explanation */}
                      <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                        {entry.detail}
                      </p>

                      {/* 4. Actions */}
                      {!disablePagination && (
                        <div className="mt-1 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 print:hidden">
                          <button
                            type="button"
                            onClick={() => toggleExpand(entry.id)}
                            aria-expanded={isOpen}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-md bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900/40 lg:min-h-0"
                          >
                            {isOpen ? 'Hide Details' : 'Review Discrepancy'}
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleResolved(entry.id)}
                            className={`inline-flex min-h-[40px] items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900/40 lg:min-h-0 ${
                              state === 'Resolved'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {state === 'Resolved' ? 'Resolved ✓' : 'Mark Resolved'}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 5. Structured Expanded Evidence */}
                    {isOpen && (
                      <div className="space-y-2.5 border-t border-slate-200 bg-slate-50/80 p-4 text-xs">
                        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Original Filing Value
                            </dt>
                            <dd className="mt-0.5 font-mono text-xs text-slate-900">
                              {entry.rawDiff ?? 'See details below'}
                            </dd>
                          </div>
                          <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Proposed / Cleaned Value
                            </dt>
                            <dd className="mt-0.5 font-mono text-xs text-blue-900">
                              {entry.normalizedDiff ?? 'Flagged for manual review'}
                            </dd>
                          </div>
                        </dl>

                        <div className="rounded-md border border-slate-200 bg-white px-3 py-2 space-y-1.5">
                          <div>
                            <span className="font-semibold text-slate-700">Reason: </span>
                            <span className="text-slate-600">{entry.detail}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 tabular-nums">
                            <span>
                              <strong className="text-slate-700">ID:</strong>{' '}
                              <span className="font-mono">{entry.id}</span>
                            </span>
                            <span>
                              <strong className="text-slate-700">Filing:</strong>{' '}
                              <span className="font-mono">{entry.affectedRecord}</span>
                            </span>
                            {entry.relatedDate && (
                              <span>
                                <strong className="text-slate-700">Date(s):</strong>{' '}
                                <span className="font-mono">{entry.relatedDate}</span>
                              </span>
                            )}
                            <span>
                              <strong className="text-slate-700">Review Status:</strong>{' '}
                              {state === 'Resolved'
                                ? 'Resolved by user'
                                : entry.verificationStatus ?? state}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* Compact Single-Line Summary Rows for Auto-Fixed / Info / Resolved Items */}
          {compactItems.length > 0 && (
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/50">
              {compactItems.map((entry) => {
                const meta = SEVERITY_META[entry.severity];
                const Icon = meta.Icon;
                const state = getIssueState(entry);
                const isOpen = disablePagination || expandedIds.has(entry.id);
                const titleText = entry.plainTitle ?? entry.issue;

                return (
                  <div key={entry.id} id={`audit-issue-${entry.id}`} className="p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                        >
                          <Icon className="h-3 w-3" strokeWidth={1.75} />
                          {meta.label}
                        </span>
                        {renderStatePill(state)}
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {entry.id}
                        </span>
                        <span className="text-xs font-medium text-slate-900">
                          {titleText}
                        </span>
                      </div>

                      {!disablePagination && (
                        <div className="flex items-center gap-2 print:hidden">
                          <button
                            type="button"
                            onClick={() => toggleExpand(entry.id)}
                            aria-expanded={isOpen}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {isOpen ? 'Hide' : 'Details'}
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                              strokeWidth={1.75}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleResolved(entry.id)}
                            className={`rounded border px-2.5 py-1 text-xs font-medium ${
                              state === 'Resolved'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {state === 'Resolved' ? 'Resolved ✓' : 'Mark Resolved'}
                          </button>
                        </div>
                      )}
                    </div>

                    {isOpen && (
                      <div className="mt-2.5 rounded-md border border-slate-200 bg-white p-3 text-xs text-slate-600">
                        <p>{entry.detail}</p>
                        {(entry.rawDiff || entry.normalizedDiff) && (
                          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 font-mono text-[11px]">
                            <div>
                              <span className="font-sans font-semibold text-slate-500">
                                Original:{' '}
                              </span>
                              {entry.rawDiff ?? '—'}
                            </div>
                            <div className="text-blue-900">
                              <span className="font-sans font-semibold text-slate-500">
                                Cleaned:{' '}
                              </span>
                              {entry.normalizedDiff ?? '—'}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!disablePagination && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-slate-600 tabular-nums print:hidden">
          <span>
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="inline-flex min-h-[40px] items-center gap-1 rounded border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-40 lg:min-h-0"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Prev
            </button>
            <span>
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="inline-flex min-h-[40px] items-center gap-1 rounded border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-40 lg:min-h-0"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
