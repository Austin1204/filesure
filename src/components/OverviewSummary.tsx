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
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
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
  const topIssues = [...auditLog]
    .sort((a, b) => {
      const rank = { error: 0, warning: 1, duplicate: 2, info: 3 };
      return rank[a.severity] - rank[b.severity];
    })
    .slice(0, 2);

  const storySparkData = story.chartSeries.map((pt) => ({
    fy: pt.fy.slice(2),
    fullFy: pt.fy,
    revenueLakhs: pt.revenueLakhs ?? 0,
    revenueFormatted: formatInr(pt.revenueInr),
    isMissing: pt.isMissing,
  }));

  return (
    <div className="space-y-3.5">
      {/* 1. Compact Status Banner + Multi-Color KPI Cards */}
      <ExecutiveSnapshot
        snapshot={story.snapshot}
        healthStats={cleanedData.healthStats}
        cleanFilingsCount={cleanedData.events.length}
        criticalCount={criticalCount}
        warningCount={warningCount}
        unitFixApplied={unitFixApplied}
        onJumpToAudit={() => onNavigate('audit-log')}
      />

      {/* 2. Tight Bento Grid (Fits comfortably on laptop without long scroll) */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* Left: Compact Chart Preview */}
        <div className="flex flex-col gap-1.5 lg:col-span-7">
          <RevenueProfitChart
            series={story.chartSeries}
            compact
            unitFixApplied={unitFixApplied}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate('financials')}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-blue-900 hover:bg-blue-50"
            >
              <span>View Full Financials &amp; Table</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Right: Top Audit Issues + Company Story Graph + Board Snapshot */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          {/* Card A: Top Audit Issues Preview */}
          <section className="rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
                <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                  Top Audit Issues
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('audit-log')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline"
              >
                <span>View all ({auditLog.length})</span>
                <ArrowRight className="h-3 w-3" strokeWidth={2} />
              </button>
            </div>

            <ul className="mt-2.5 space-y-1.5">
              {topIssues.length === 0 ? (
                <li className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
                  All filings passed verification.
                </li>
              ) : (
                topIssues.map((item) => {
                  const meta = SEVERITY_BADGE[item.severity];
                  const Icon = meta.Icon;
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50/80 px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-900">
                          {item.plainTitle ?? item.issue}
                        </p>
                        <p className="truncate font-mono text-[10px] text-slate-500 tabular-nums">
                          {item.affectedRecord}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.badge}`}
                      >
                        <Icon className="h-2.5 w-2.5" strokeWidth={1.75} />
                        {meta.label}
                      </span>
                    </li>
                  );
                })
              )}
            </ul>
          </section>

          {/* Card B: Company Story Mini-Graph */}
          <section className="rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
                <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                  Company Story Trajectory
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('timeline')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline"
              >
                <span>View full story</span>
                <ArrowRight className="h-3 w-3" strokeWidth={2} />
              </button>
            </div>

            <div className="mt-2 h-24 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={storySparkData}
                  margin={{ top: 4, right: 2, left: 2, bottom: 0 }}
                >
                  <XAxis
                    dataKey="fy"
                    tick={{ fill: '#64748B', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as (typeof storySparkData)[number];
                      return (
                        <div className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] shadow-xs tabular-nums">
                          <span className="font-mono font-semibold">FY {pt.fullFy}:</span>{' '}
                          <span className="font-semibold text-blue-900">
                            {pt.isMissing ? 'Missing' : pt.revenueFormatted}
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="revenueLakhs" radius={[3, 3, 0, 0]} maxBarSize={22}>
                    {storySparkData.map((entry) => (
                      <Cell
                        key={`spark-${entry.fullFy}`}
                        fill={entry.isMissing ? '#FDE68A' : '#1E3A8A'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
              {story.timelineGroups.length} fiscal periods · {cleanedData.events.length}{' '}
              clean events
            </p>
          </section>

          {/* Card C: Board & Capital Snapshot */}
          <section className="rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Landmark className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
                <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                  Board &amp; Capital
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('governance')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline"
              >
                <span>View details</span>
                <ArrowRight className="h-3 w-3" strokeWidth={2} />
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                <strong className="text-slate-900">
                  {cleanedData.currentDirectors.length}
                </strong>{' '}
                directors
              </span>
              <span>·</span>
              <span>
                Cap:{' '}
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
