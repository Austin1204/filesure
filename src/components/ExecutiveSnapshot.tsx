import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  IndianRupee,
  Info,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { DataHealthStats } from '../lib/auditor';
import type { ExecutiveSnapshotModel } from '../lib/story';
import { formatPct } from '../lib/story';

interface ExecutiveSnapshotProps {
  snapshot: ExecutiveSnapshotModel;
  healthStats: DataHealthStats;
  cleanFilingsCount: number;
  criticalCount?: number;
  warningCount?: number;
  unitFixApplied: boolean;
  onJumpToAudit?: () => void;
}

export function ExecutiveSnapshot({
  snapshot,
  healthStats,
  cleanFilingsCount,
  criticalCount = 0,
  warningCount = 0,
  unitFixApplied,
  onJumpToAudit,
}: ExecutiveSnapshotProps) {
  const [showHealthTip, setShowHealthTip] = useState(false);
  const isProfitLoss = (snapshot.latestProfitInr ?? 0) < 0;

  const statusMeta =
    snapshot.healthScore >= 85 && criticalCount === 0
      ? {
          label: 'All Good',
          subtext:
            warningCount > 0
              ? `${warningCount} minor ${warningCount === 1 ? 'note' : 'notes'} auto-cleaned in your filings.`
              : 'All official filings are complete and consistent.',
          bannerClass: 'border-emerald-200 border-l-emerald-600 bg-emerald-50/40',
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          barClass: 'bg-emerald-600',
          textClass: 'text-emerald-700',
          Icon: CheckCircle2,
        }
      : snapshot.healthScore >= 60
        ? {
            label: 'Fair (Requires Action)',
            subtext: `${criticalCount} critical ${
              criticalCount === 1 ? 'issue' : 'issues'
            } found in filings that need your attention.`,
            bannerClass: 'border-amber-200 border-l-amber-500 bg-amber-50/40',
            badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
            barClass: 'bg-amber-500',
            textClass: 'text-amber-800',
            Icon: AlertTriangle,
          }
        : {
            label: 'Critical Fix Required',
            subtext: `${criticalCount} critical ${
              criticalCount === 1 ? 'issue' : 'issues'
            } found in filings that need immediate review.`,
            bannerClass: 'border-rose-200 border-l-rose-600 bg-rose-50/40',
            badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
            barClass: 'bg-rose-600',
            textClass: 'text-rose-700',
            Icon: AlertCircle,
          };

  const StatusIcon = statusMeta.Icon;

  const revDirection =
    snapshot.revenueTrendPct === null
      ? ''
      : snapshot.revenueTrendPct >= 0
        ? ' • Up from last year'
        : ' • Down from last year';

  const profitDirection =
    snapshot.profitTrendPct === null
      ? ''
      : snapshot.profitTrendPct >= 0
        ? ' • Up from last year'
        : ' • Down from last year';

  return (
    <section
      id="overview"
      aria-labelledby="executive-snapshot-heading"
      className="space-y-4 scroll-mt-20"
    >
      {/* Simplified Health Status Banner */}
      <div
        className={`rounded-lg border border-l-4 px-4 py-3 ${statusMeta.bannerClass}`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
            >
              <StatusIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              {statusMeta.label}
            </span>
            <p
              id="executive-snapshot-heading"
              className="text-xs font-medium text-slate-800 sm:text-sm"
            >
              {statusMeta.subtext}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
            {unitFixApplied ? 'Unit Fix: On' : 'Raw Units'}
          </span>
        </div>
      </div>

      {/* Group Labels (Desktop) */}
      <div className="hidden grid-cols-4 gap-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 lg:grid">
        <div className="col-span-2 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-900" />
          Financial Health
        </div>
        <div className="col-span-2 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          Compliance &amp; Audit Health
        </div>
      </div>

      {/* Swipeable on Mobile, 4-Column Grid on Desktop */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:pb-0">
        {/* Card 1: Revenue (Financial Health) */}
        <div className="min-w-[265px] shrink-0 snap-start rounded-lg border border-slate-200 bg-white p-4 lg:min-w-0 print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Money Earned (Revenue)
            </span>
            <IndianRupee className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-blue-900 tabular-nums">
            {snapshot.latestRevenueFormatted}
          </div>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {snapshot.latestFy
              ? `Revenue (FY ${snapshot.latestFy}): ${snapshot.latestRevenueFormatted}${revDirection}`
              : 'No revenue recorded'}
          </p>
          {snapshot.revenueTrendPct !== null && (
            <span
              className={`mt-2 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                snapshot.revenueTrendPct >= 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {snapshot.revenueTrendPct >= 0 ? (
                <TrendingUp className="h-3 w-3" strokeWidth={1.75} />
              ) : (
                <TrendingDown className="h-3 w-3" strokeWidth={1.75} />
              )}
              {formatPct(snapshot.revenueTrendPct)} vs prior year
            </span>
          )}
        </div>

        {/* Card 2: Net Profit (Financial Health) */}
        <div className="min-w-[265px] shrink-0 snap-start rounded-lg border border-slate-200 bg-white p-4 lg:min-w-0 print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              {isProfitLoss ? 'Net Loss' : 'Net Profit'}
            </span>
            {isProfitLoss ? (
              <TrendingDown className="h-4 w-4 text-rose-600" strokeWidth={1.75} />
            ) : (
              <TrendingUp className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
            )}
          </div>
          <div
            className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${
              isProfitLoss ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {snapshot.latestProfitFormatted}
          </div>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {snapshot.latestFy
              ? `Profit (FY ${snapshot.latestFy}): ${snapshot.latestProfitFormatted}${profitDirection}`
              : 'No profit recorded'}
          </p>
          {snapshot.latestProfitMarginPct !== null && (
            <span className="mt-2 inline-flex rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 tabular-nums">
              Profit Margin: {snapshot.latestProfitMarginPct.toFixed(1)}%
            </span>
          )}
        </div>

        {/* Card 3: Filings Analyzed (Compliance & Audit Health) */}
        <div className="min-w-[265px] shrink-0 snap-start rounded-lg border border-slate-200 bg-white p-4 lg:min-w-0 print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Official Filings Checked
            </span>
            <FileCheck2 className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            <span>{healthStats.totalRawFilings}</span>
            <span className="text-sm font-normal text-slate-400">→</span>
            <span className="text-blue-900">{cleanFilingsCount}</span>
            <span className="text-xs font-medium text-slate-500">clean records</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            Covers {snapshot.yearsCoveredLabel}
            {snapshot.missingYearsCount > 0 && (
              <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                {snapshot.missingYearsCount} missing year
              </span>
            )}
          </p>
        </div>

        {/* Card 4: Data Health Score (Compliance & Audit Health) */}
        <div className="relative min-w-[265px] shrink-0 snap-start rounded-lg border border-slate-200 bg-white p-4 lg:min-w-0 print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                Data Health Score
              </span>
              <button
                type="button"
                onClick={() => setShowHealthTip((v) => !v)}
                onMouseEnter={() => setShowHealthTip(true)}
                onMouseLeave={() => setShowHealthTip(false)}
                aria-label="What is Data Health Score?"
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-blue-900 print:hidden"
              >
                <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
            {onJumpToAudit && (
              <button
                type="button"
                onClick={onJumpToAudit}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-900 hover:underline print:hidden"
              >
                Fix Issues
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {showHealthTip && (
            <div className="mt-1.5 rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-[11px] text-white shadow-sm">
              This score measures how complete and accurate your official filings are.
              100 is perfect.
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className={`text-2xl font-semibold tabular-nums ${statusMeta.textClass}`}>
              {snapshot.healthScore}
              <span className="text-xs font-normal text-slate-400">/100</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
            >
              <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
              {statusMeta.label}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${statusMeta.barClass}`}
              style={{ width: `${snapshot.healthScore}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
