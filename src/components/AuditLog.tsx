import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Info,
  ShieldCheck,
} from 'lucide-react';
import type { AuditLogEntry, AuditSeverity, DataHealthStats } from '../lib/auditor';

interface AuditLogProps {
  auditLog: AuditLogEntry[];
  healthStats: DataHealthStats;
  disablePagination?: boolean;
}

const PAGE_SIZE = 10;

const SEVERITY_META: Record<
  AuditSeverity,
  {
    label: string;
    badgeClass: string;
    Icon: typeof ShieldCheck;
  }
> = {
  error: {
    label: 'Critical / Anomaly',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: AlertCircle,
  },
  warning: {
    label: 'Reconciled',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  duplicate: {
    label: 'Duplicate',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: Copy,
  },
  info: {
    label: 'Verified Note',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Info,
  },
};

export function AuditLog({
  auditLog,
  healthStats,
  disablePagination = false,
}: AuditLogProps) {
  const [filter, setFilter] = useState<'all' | AuditSeverity>('all');
  const [page, setPage] = useState(1);

  const filtered =
    filter === 'all' ? auditLog : auditLog.filter((item) => item.severity === filter);

  const totalPages = disablePagination
    ? 1
    : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = disablePagination
    ? filtered
    : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totalAnalyzed =
    healthStats.verifiedCount + healthStats.flaggedCount + healthStats.invalidCount;
  const verifiedPct =
    totalAnalyzed > 0 ? (healthStats.verifiedCount / totalAnalyzed) * 100 : 0;
  const flaggedPct =
    totalAnalyzed > 0 ? (healthStats.flaggedCount / totalAnalyzed) * 100 : 0;
  const invalidPct =
    totalAnalyzed > 0 ? (healthStats.invalidCount / totalAnalyzed) * 100 : 0;

  return (
    <section
      aria-labelledby="audit-log-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs print:break-inside-avoid"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-900" strokeWidth={1.75} />
            <h2
              id="audit-log-heading"
              className="text-base font-semibold text-slate-900 sm:text-lg"
            >
              Data Health &amp; Reconciliation Log
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Deterministic audit of raw filings — no anomalous record is silently dropped.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 print:hidden">
          {(['all', 'error', 'warning', 'duplicate', 'info'] as const).map((sev) => {
            const count =
              sev === 'all'
                ? auditLog.length
                : auditLog.filter((l) => l.severity === sev).length;
            if (sev !== 'all' && count === 0) return null;
            return (
              <button
                key={sev}
                type="button"
                onClick={() => {
                  setFilter(sev);
                  setPage(1);
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors tabular-nums ${
                  filter === sev
                    ? 'border-blue-900 bg-blue-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {sev === 'all' ? 'All' : SEVERITY_META[sev].label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Data Health Bar */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-700">
            Record Integrity Breakdown ({healthStats.totalRawFilings} raw filings)
          </span>
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Verified: {healthStats.verifiedCount}
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-800">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Reconciled: {healthStats.flaggedCount}
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-700">
              <span className="h-2 w-2 rounded-full bg-rose-600" />
              Flagged / Dupes: {healthStats.invalidCount}
            </span>
            {healthStats.missingFyCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded bg-rose-50 px-1.5 py-0.5 font-medium text-rose-700">
                Missing FYs: {healthStats.missingFyCount}
              </span>
            )}
          </div>
        </div>
        <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          {verifiedPct > 0 && (
            <div
              className="bg-emerald-600 transition-all"
              style={{ width: `${verifiedPct}%` }}
              title={`Verified: ${healthStats.verifiedCount}`}
            />
          )}
          {flaggedPct > 0 && (
            <div
              className="bg-amber-500 transition-all"
              style={{ width: `${flaggedPct}%` }}
              title={`Reconciled: ${healthStats.flaggedCount}`}
            />
          )}
          {invalidPct > 0 && (
            <div
              className="bg-rose-600 transition-all"
              style={{ width: `${invalidPct}%` }}
              title={`Flagged / Gaps / Duplicates: ${healthStats.invalidCount}`}
            />
          )}
        </div>
      </div>

      {/* Audit Table */}
      {visibleRows.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          No anomalies detected for the selected filter.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3.5 py-2.5">Severity</th>
                <th className="px-3.5 py-2.5">Record / FY</th>
                <th className="px-3.5 py-2.5">Issue &amp; Handling</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {visibleRows.map((entry) => {
                const meta = SEVERITY_META[entry.severity];
                const Icon = meta.Icon;
                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-3.5 py-3 align-top">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        {meta.label}
                      </span>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {entry.category}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3 align-top tabular-nums">
                      <div className="font-medium text-slate-900">
                        {entry.affectedRecord}
                      </div>
                      {entry.financialYear && (
                        <div className="text-xs text-slate-500">
                          FY {entry.financialYear}
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-3 align-top">
                      <div className="font-medium text-slate-900">{entry.issue}</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        {entry.detail}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination for large datasets */}
      {!disablePagination && totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between text-xs text-slate-600 tabular-nums print:hidden">
          <span>
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} entries
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Prev
            </button>
            <span>
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 hover:bg-slate-50 disabled:opacity-40"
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
