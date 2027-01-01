import {
  CalendarRange,
  IndianRupee,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { ExecutiveSnapshotModel } from '../lib/story';
import { formatPct } from '../lib/story';

interface ExecutiveSnapshotProps {
  snapshot: ExecutiveSnapshotModel;
}

export function ExecutiveSnapshot({ snapshot }: ExecutiveSnapshotProps) {
  const isProfitLoss = (snapshot.latestProfitInr ?? 0) < 0;

  const healthStyles =
    snapshot.healthLabel === 'Healthy'
      ? {
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          bar: 'bg-emerald-600',
          text: 'text-emerald-700',
        }
      : snapshot.healthLabel === 'Needs Review'
        ? {
            badge: 'bg-amber-50 text-amber-800 border-amber-200',
            bar: 'bg-amber-500',
            text: 'text-amber-800',
          }
        : {
            badge: 'bg-rose-50 text-rose-700 border-rose-200',
            bar: 'bg-rose-600',
            text: 'text-rose-700',
          };

  return (
    <section aria-labelledby="executive-snapshot-heading" className="space-y-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div className="shrink-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-900">
            1-Minute Executive Brief
          </p>
          <h2
            id="executive-snapshot-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
          >
            Executive Snapshot
          </h2>
        </div>
        {snapshot.oneMinuteNarrative && (
          <p className="max-w-2xl text-sm text-slate-600 leading-relaxed">
            {snapshot.oneMinuteNarrative}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Card 1: Financial Years Covered */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              FYs Covered
            </span>
            <CalendarRange className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
          </div>
          <div className="mt-2.5 text-lg font-semibold text-slate-900 tabular-nums whitespace-nowrap">
            {snapshot.yearsCoveredLabel}
          </div>
          <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {snapshot.yearsCount} fiscal {snapshot.yearsCount === 1 ? 'year' : 'years'}
            {snapshot.missingYearsCount > 0 && (
              <span className="ml-1.5 inline-flex items-center rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">
                {snapshot.missingYearsCount} missing
              </span>
            )}
          </p>
        </div>

        {/* Card 2: Latest Revenue & Trend */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              Latest Revenue
            </span>
            <IndianRupee className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
          </div>
          <div className="mt-2.5 text-2xl font-semibold text-blue-900 tabular-nums">
            {snapshot.latestRevenueFormatted}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
            {snapshot.latestFy ? <span>FY {snapshot.latestFy}</span> : <span>—</span>}
            {snapshot.revenueTrendPct !== null && (
              <span
                className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-medium ${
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
                {formatPct(snapshot.revenueTrendPct)} YoY
              </span>
            )}
          </div>
        </div>

        {/* Card 3: Latest Net Profit / Loss & Trend */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              {isProfitLoss ? 'Latest Net Loss' : 'Latest Net Profit'}
            </span>
            {isProfitLoss ? (
              <TrendingDown className="h-4 w-4 text-rose-600" strokeWidth={1.75} />
            ) : (
              <TrendingUp className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
            )}
          </div>
          <div
            className={`mt-2.5 text-2xl font-semibold tabular-nums ${
              isProfitLoss ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {snapshot.latestProfitFormatted}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 tabular-nums">
            {snapshot.latestProfitMarginPct !== null && (
              <span>Margin {snapshot.latestProfitMarginPct.toFixed(1)}%</span>
            )}
            {snapshot.profitTrendPct !== null && (
              <span
                className={`inline-flex items-center rounded px-1.5 py-0.5 font-medium ${
                  snapshot.profitTrendPct >= 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {formatPct(snapshot.profitTrendPct)} YoY
              </span>
            )}
          </div>
        </div>

        {/* Card 4: Director Count */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              Board Directors
            </span>
            <Users className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums">
              {snapshot.activeDirectorCount}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              active ({snapshot.totalDirectorCount} total)
            </span>
          </div>
          <p
            className="mt-1.5 truncate text-xs text-slate-600"
            title={snapshot.activeDirectors.join(', ')}
          >
            {snapshot.activeDirectors.length > 0
              ? snapshot.activeDirectors.join(', ')
              : 'No active directors recorded'}
          </p>
        </div>

        {/* Card 5: Data Health Score */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:col-span-2 lg:col-span-1 print:break-inside-avoid">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase tracking-wide">
              Data Health
            </span>
            <ShieldCheck className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className={`text-2xl font-semibold tabular-nums ${healthStyles.text}`}>
              {snapshot.healthScore}
              <span className="text-sm font-normal text-slate-400">/100</span>
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${healthStyles.badge}`}
            >
              {snapshot.healthLabel}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${healthStyles.bar}`}
              style={{ width: `${snapshot.healthScore}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
