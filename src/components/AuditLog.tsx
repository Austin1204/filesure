import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Info,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { AuditLogEntry, AuditSeverity, DataHealthStats } from '../lib/auditor';

interface AuditLogProps {
  auditLog: AuditLogEntry[];
  healthStats: DataHealthStats;
  companyName?: string;
  unitFixApplied?: boolean;
  onToggleUnitFix?: () => void;
  disablePagination?: boolean;
}

type AuditUrgencyFilter = 'all' | 'immediate' | 'warnings' | 'clear';

const PAGE_SIZE = 4;

const SEVERITY_META: Record<
  AuditSeverity,
  {
    label: string;
    badgeClass: string;
    Icon: typeof ShieldCheck;
  }
> = {
  error: {
    label: 'Needs Fix',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: AlertCircle,
  },
  warning: {
    label: 'Warning',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  duplicate: {
    label: 'Merged Copy',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: Copy,
  },
  info: {
    label: 'Auto-Cleaned',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Info,
  },
};

export function AuditLog({
  auditLog,
  healthStats,
  companyName = 'default',
  unitFixApplied = true,
  onToggleUnitFix,
  disablePagination = false,
}: AuditLogProps) {
  const storageKey = `filesure-resolved:${companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const [filter, setFilter] = useState<AuditUrgencyFilter>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const firstCritical = auditLog.find((l) => l.severity === 'error');
    return firstCritical ? new Set([firstCritical.id]) : new Set();
  });
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? new Set(JSON.parse(saved) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setResolvedIds(saved ? new Set(JSON.parse(saved) as string[]) : new Set());
    } catch {
      setResolvedIds(new Set());
    }
  }, [storageKey]);

  const isResolved = (entry: AuditLogEntry) =>
    resolvedIds.has(entry.id) || (entry.isUnitFixable && unitFixApplied);

  const matchesFilter = (entry: AuditLogEntry, f: AuditUrgencyFilter) => {
    if (f === 'all') return true;
    if (f === 'immediate') return entry.severity === 'error' && !isResolved(entry);
    if (f === 'warnings')
      return (
        (entry.severity === 'warning' || entry.severity === 'duplicate') &&
        !isResolved(entry)
      );
    return entry.severity === 'info' || isResolved(entry);
  };

  const filtered = auditLog.filter((item) => matchesFilter(item, filter));
  const totalPages = disablePagination
    ? 1
    : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = disablePagination
    ? filtered
    : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleResolved = (id: string) => {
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
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Actionable checklist of gaps, typos, and discrepancies found in your filings.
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
          No issues in this category.
        </div>
      ) : (
        <div
          className={`mt-4 grid gap-3 ${
            disablePagination ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {visibleRows.map((entry) => {
            const meta = SEVERITY_META[entry.severity];
            const Icon = meta.Icon;
            const isOpen = disablePagination || expandedIds.has(entry.id);
            const resolved = isResolved(entry);
            const titleText = entry.plainTitle ?? entry.issue;

            return (
              <div
                key={entry.id}
                className={`rounded-lg border transition-colors ${
                  resolved
                    ? 'border-emerald-200 bg-emerald-50/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          resolved
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : meta.badgeClass
                        }`}
                      >
                        {resolved ? (
                          <Check className="h-3 w-3" strokeWidth={2} />
                        ) : (
                          <Icon className="h-3 w-3" strokeWidth={1.75} />
                        )}
                        {resolved ? 'Resolved' : meta.label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {entry.affectedRecord}
                        {entry.financialYear ? ` · FY ${entry.financialYear}` : ''}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-900 sm:text-sm">
                      {titleText}
                    </div>
                  </div>

                  {/* Action-Oriented Controls */}
                  {!disablePagination && (
                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                      {entry.isUnitFixable && onToggleUnitFix && (
                        <button
                          type="button"
                          onClick={onToggleUnitFix}
                          className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors lg:min-h-0 lg:py-1.5 ${
                            unitFixApplied
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-blue-900 text-white hover:bg-blue-800'
                          }`}
                        >
                          <Wrench className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {unitFixApplied ? 'Unit Fix Applied ✓' : 'Fix Now'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleExpand(entry.id)}
                        className="inline-flex min-h-[48px] items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 lg:min-h-0 lg:py-1.5"
                      >
                        {isOpen ? 'Hide Details' : 'Review Discrepancy'}
                      </button>

                      {!entry.isUnitFixable && (
                        <button
                          type="button"
                          onClick={() => toggleResolved(entry.id)}
                          className={`inline-flex min-h-[48px] items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors lg:min-h-0 lg:py-1.5 ${
                            resolved
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {resolved ? 'Resolved ✓' : 'Mark Resolved'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-3.5 py-3">
                    <p className="text-xs leading-relaxed text-slate-700">
                      {entry.detail}
                    </p>
                    {(entry.rawDiff || entry.normalizedDiff) && (
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="rounded border border-rose-200 bg-rose-50/60 px-3 py-2">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
                            Original Filing Value
                          </div>
                          <code className="mt-0.5 block font-mono text-[11px] text-rose-900">
                            {entry.rawDiff ?? '—'}
                          </code>
                        </div>
                        <div className="rounded border border-emerald-200 bg-emerald-50/60 px-3 py-2">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                            Cleaned / Recommended Value
                          </div>
                          <code className="mt-0.5 block font-mono text-[11px] text-emerald-900">
                            {entry.normalizedDiff ?? '—'}
                          </code>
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
              className="inline-flex min-h-[44px] items-center gap-1 rounded border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-40 lg:min-h-0"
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
              className="inline-flex min-h-[44px] items-center gap-1 rounded border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-40 lg:min-h-0"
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
