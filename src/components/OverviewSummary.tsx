import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Copy,
  Info,
  Landmark,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { AuditLogEntry, AuditSeverity, CleanedCompanyData } from '../lib/auditor';
import type { CompanyStoryModel } from '../lib/story';
import { formatInr } from '../lib/story';
import { ExecutiveSnapshot } from './ExecutiveSnapshot';
import { RevenueProfitChart } from './RevenueProfitChart';

export type WorkspacePage =
  | 'overview'
  | 'financials'
  | 'audit-log'
  | 'timeline'
  | 'governance';

interface OverviewSummaryProps {
  cleanedData: CleanedCompanyData;
  auditLog: AuditLogEntry[];
  story: CompanyStoryModel;
  criticalCount: number;
  warningCount: number;
  unitFixApplied: boolean;
  onNavigate: (page: WorkspacePage) => void;
}

const SEVERITY_BADGE: Record<
  AuditSeverity,
  { badge: string; Icon: typeof AlertCircle; label: string }
> = {
  error: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: AlertCircle,
    label: 'Needs Fix',
  },
  warning: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
    label: 'Warning',
  },
  duplicate: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: Copy,
    label: 'Merged',
  },
  info: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Info,
    label: 'Cleaned',
  },
};

export function OverviewSummary({
  cleanedData,
  auditLog,
  story,
  criticalCount,
  warningCount,
  unitFixApplied,
  onNavigate,
}: OverviewSummaryProps) {
  // Top 3 most urgent issues for the overview preview
  const topIssues = [...auditLog]
    .sort((a, b) => {
      const rank = { error: 0, warning: 1, duplicate: 2, info: 3 };
      return rank[a.severity] - rank[b.severity];
    })
    .slice(0, 3);

  // Latest 3 fiscal periods for the overview preview
  const recentPeriods = [...story.timelineGroups].slice(-3).reverse();

  return (
    <div className="space-y-5">
      {/* 1. Executive Status Banner + 4 KPI Cards */}
      <ExecutiveSnapshot
        snapshot={story.snapshot}
        healthStats={cleanedData.healthStats}
        cleanFilingsCount={cleanedData.events.length}
        criticalCount={criticalCount}
        warningCount={warningCount}
        unitFixApplied={unitFixApplied}
        onJumpToAudit={() => onNavigate('audit-log')}
      />

      {/* 2. Brief Summary Grid (No long scroll — other sections stay hidden until clicked) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Compact Chart Preview */}
        <div className="flex flex-col gap-2 lg:col-span-7">
          <RevenueProfitChart
            series={story.chartSeries}
            compact
            unitFixApplied={unitFixApplied}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate('financials')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-blue-900 hover:bg-blue-50 lg:min-h-0"
            >
              <span>View Full Financials &amp; Table</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Right: Brief Previews for Audit, Story, & Governance */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Card A: Top Audit Issues Preview */}
          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-slate-900">
                  Top Audit Issues
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('audit-log')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline"
              >
                <span>View all ({auditLog.length})</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>

            <ul className="mt-3 space-y-2">
              {topIssues.length === 0 ? (
                <li className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  All filings passed verification with zero issues.
                </li>
              ) : (
                topIssues.map((item) => {
                  const meta = SEVERITY_BADGE[item.severity];
                  const Icon = meta.Icon;
                  return (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-2 rounded-md border border-slate-100 bg-slate-50/80 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-900">
                          {item.plainTitle ?? item.issue}
                        </p>
                        <p className="truncate font-mono text-[11px] text-slate-500 tabular-nums">
                          {item.affectedRecord}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.badge}`}
                      >
                        <Icon className="h-3 w-3" strokeWidth={1.75} />
                        {meta.label}
                      </span>
                    </li>
                  );
                })
              )}
            </ul>
          </section>

          {/* Card B: Recent Company Story Preview */}
          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-slate-900">
                  Recent Company Story
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('timeline')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline"
              >
                <span>View full story</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>

            <ul className="mt-3 divide-y divide-slate-100">
              {recentPeriods.map((p) => (
                <li
                  key={p.groupKey}
                  className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-blue-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums">
                        {p.label}
                      </span>
                      <span className="truncate text-xs text-slate-700 tabular-nums">
                        {p.sublabel}
                      </span>
                    </div>
                  </div>
                  {p.marginFormatted && (
                    <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 tabular-nums">
                      {p.marginFormatted}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* Card C: Board & Capital Snapshot */}
          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-slate-900">
                  Board &amp; Capital
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('governance')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline"
              >
                <span>View details</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                <strong className="text-slate-900">
                  {cleanedData.currentDirectors.length}
                </strong>{' '}
                active directors
              </span>
              <span>·</span>
              <span>
                Initial Capital:{' '}
                <strong className="text-slate-900">
                  {formatInr(cleanedData.initialCapitalInr)}
                </strong>
              </span>
              <span>·</span>
              <span>
                <strong className="text-slate-900">{cleanedData.loans.length}</strong>{' '}
                {cleanedData.loans.length === 1 ? 'loan' : 'loans'}
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
