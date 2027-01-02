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
  SlidersHorizontal,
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

type KpiKey = 'revenue' | 'profit' | 'filings' | 'health';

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
  const [mobileLayout, setMobileLayout] = useState<'grid' | 'swipe'>('grid');
  const [showCustomize, setShowCustomize] = useState(false);
  const [visibleKpis, setVisibleKpis] = useState<Record<KpiKey, boolean>>({
    revenue: true,
    profit: true,
    filings: true,
    health: true,
  });

  const isProfitLoss = (snapshot.latestProfitInr ?? 0) < 0;

  const toggleKpi = (key: KpiKey) => {
    setVisibleKpis((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev; // keep at least 1
      return next;
    });
  };

  const statusMeta =
    snapshot.healthScore >= 85 && criticalCount === 0
      ? {
          label: 'All Good',
          subtext:
            warningCount > 0
              ? `${warningCount} minor ${warningCount === 1 ? 'note' : 'notes'} auto-cleaned.`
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
            } found in filings that need attention.`,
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
            } found that need immediate review.`,
            bannerClass: 'border-rose-200 border-l-rose-600 bg-rose-50/40',
            badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
            barClass: 'bg-rose-600',
            textClass: 'text-rose-700',
            Icon: AlertCircle,
          };

  const StatusIcon = statusMeta.Icon;

  const mobileContainerClass =
    mobileLayout === 'swipe'
      ? 'flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-4 lg:gap-3.5 lg:overflow-visible lg:pb-0'
      : 'grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3.5';

  const cardWidthClass =
    mobileLayout === 'swipe' ? 'min-w-[235px] shrink-0 snap-start lg:min-w-0' : 'min-w-0';

  return (
    <section
      id="overview"
      aria-labelledby="executive-snapshot-heading"
      className="space-y-3 scroll-mt-16"
    >
      {/* Compact Status Banner */}
      <div
        className={`rounded-lg border border-l-4 px-3.5 py-2.5 ${statusMeta.bannerClass}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
            >
              <StatusIcon className="h-3 w-3" strokeWidth={1.75} />
              {statusMeta.label}
            </span>
            <p
              id="executive-snapshot-heading"
              className="text-xs font-medium text-slate-800"
            >
              {statusMeta.subtext}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {criticalCount > 0 && onJumpToAudit && (
              <button
                type="button"
                onClick={onJumpToAudit}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-900 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900/40 print:hidden"
              >
                Review Issues
                <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
              </button>
            )}
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {unitFixApplied ? 'Unit Fix: On' : 'Raw Units'}
            </span>
            <button
              type="button"
              onClick={() => setShowCustomize((v) => !v)}
              aria-label="Customize mobile KPIs"
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 lg:hidden print:hidden"
            >
              <SlidersHorizontal className="h-3 w-3 text-blue-900" strokeWidth={1.75} />
              Customize
            </button>
          </div>
        </div>
      </div>

      {showCustomize && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5 lg:hidden print:hidden">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'revenue', label: 'Revenue' },
                { key: 'profit', label: 'Net Profit' },
                { key: 'filings', label: 'Filings' },
                { key: 'health', label: 'Health Score' },
              ] as const
            ).map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleKpi(key)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  visibleKpis[key]
                    ? 'border-blue-900 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                {visibleKpis[key] ? '✓ ' : '+ '}
                {label}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setMobileLayout('grid')}
              className={`rounded px-2 py-0.5 font-medium ${
                mobileLayout === 'grid' ? 'bg-blue-900 text-white' : 'text-slate-600'
              }`}
            >
              2×2
            </button>
            <button
              type="button"
              onClick={() => setMobileLayout('swipe')}
              className={`rounded px-2 py-0.5 font-medium ${
                mobileLayout === 'swipe' ? 'bg-blue-900 text-white' : 'text-slate-600'
              }`}
            >
              Swipe
            </button>
          </div>
        </div>
      )}

      {/* Multi-Color Institutional KPI Cards */}
      <div className={mobileContainerClass}>
        {/* Card 1: Revenue (Deep Navy Accent) */}
        {visibleKpis.revenue && (
          <div
            className={`${cardWidthClass} rounded-lg border border-slate-200 border-t-2 border-t-blue-900 bg-white p-3 sm:p-3.5 print:break-inside-avoid`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                Money Earned
              </span>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-900">
                <IndianRupee className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
            </div>
            <div className="mt-1.5 text-lg font-bold tracking-tight text-blue-900 tabular-nums sm:text-xl">
              {snapshot.latestRevenueFormatted}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-600 tabular-nums">
              <span>{snapshot.latestFy ? `FY ${snapshot.latestFy}` : '—'}</span>
              {snapshot.revenueTrendPct !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold ${
                    snapshot.revenueTrendPct >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {snapshot.revenueTrendPct >= 0 ? (
                    <TrendingUp className="h-2.5 w-2.5" strokeWidth={2} />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" strokeWidth={2} />
                  )}
                  {formatPct(snapshot.revenueTrendPct)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Card 2: Net Profit / Loss (Emerald / Rose Accent) */}
        {visibleKpis.profit && (
          <div
            className={`${cardWidthClass} rounded-lg border border-slate-200 border-t-2 ${
              isProfitLoss ? 'border-t-rose-600' : 'border-t-emerald-600'
            } bg-white p-3 sm:p-3.5 print:break-inside-avoid`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                {isProfitLoss ? 'Net Loss' : 'Net Profit'}
              </span>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                  isProfitLoss
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {isProfitLoss ? (
                  <TrendingDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </span>
            </div>
            <div
              className={`mt-1.5 text-lg font-bold tracking-tight tabular-nums sm:text-xl ${
                isProfitLoss ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {snapshot.latestProfitFormatted}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-600 tabular-nums">
              {snapshot.latestProfitMarginPct !== null && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                  Margin {snapshot.latestProfitMarginPct.toFixed(1)}%
                </span>
              )}
            </div>
          </div>
        )}

        {/* Card 3: Official Filings Checked (Indigo/Slate Accent) */}
        {visibleKpis.filings && (
          <div
            className={`${cardWidthClass} rounded-lg border border-slate-200 border-t-2 border-t-indigo-600 bg-white p-3 sm:p-3.5 print:break-inside-avoid`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                Filings Checked
              </span>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-700">
                <FileCheck2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1 text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-xl">
              <span>{healthStats.totalRawFilings}</span>
              <span className="text-xs font-normal text-slate-400">→</span>
              <span className="text-indigo-700">{cleanFilingsCount}</span>
              <span className="text-[11px] font-medium text-slate-500">clean</span>
            </div>
            <p className="mt-1 truncate text-[11px] text-slate-600 tabular-nums">
              {snapshot.yearsCoveredLabel}
            </p>
          </div>
        )}

        {/* Card 4: Data Health Score (Amber/Emerald/Rose Accent) */}
        {visibleKpis.health && (
          <div
            className={`${cardWidthClass} relative rounded-lg border border-slate-200 border-t-2 ${
              snapshot.healthScore >= 85
                ? 'border-t-emerald-600'
                : snapshot.healthScore >= 60
                  ? 'border-t-amber-500'
                  : 'border-t-rose-600'
            } bg-white p-3 sm:p-3.5 print:break-inside-avoid`}
          >
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 min-w-0">
                <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                  Health Score
                </span>
                <button
                  type="button"
                  onClick={() => setShowHealthTip((v) => !v)}
                  aria-label="What is Data Health Score?"
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-blue-900 print:hidden"
                >
                  <Info className="h-3 w-3" strokeWidth={1.75} />
                </button>
              </div>
              {onJumpToAudit && (
                <button
                  type="button"
                  onClick={onJumpToAudit}
                  className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-blue-900 hover:underline print:hidden"
                >
                  Fix
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                </button>
              )}
            </div>

            {showHealthTip && (
              <div className="mt-1.5 rounded-md border border-slate-200 bg-slate-900 p-2.5 text-[11px] text-white shadow-sm">
                <div className="font-semibold">
                  Health Score Breakdown (Starts at 100)
                </div>
                {healthStats.healthBreakdown.length === 0 ? (
                  <p className="mt-1 text-emerald-300">
                    No deductions — all filings are clean.
                  </p>
                ) : (
                  <ul className="mt-1 space-y-0.5 tabular-nums">
                    {healthStats.healthBreakdown.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-2 text-slate-200"
                      >
                        <span className="truncate">{item.label}</span>
                        <span className="shrink-0 font-mono font-semibold text-amber-300">
                          {item.points}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="mt-1.5 flex items-center justify-between gap-1">
              <span className={`text-lg font-bold tabular-nums sm:text-xl ${statusMeta.textClass}`}>
                {snapshot.healthScore}
                <span className="text-[11px] font-normal text-slate-400">/100</span>
              </span>
              <span
                className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${statusMeta.badgeClass}`}
              >
                <ShieldCheck className="h-2.5 w-2.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">{statusMeta.label.split(' ')[0]}</span>
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${statusMeta.barClass}`}
                style={{ width: `${snapshot.healthScore}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
