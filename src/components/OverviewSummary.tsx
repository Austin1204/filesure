import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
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
  const topIssues = [...auditLog]
    .sort((a, b) => {
      const rank = { error: 0, warning: 1, duplicate: 2, info: 3 };
      return rank[a.severity] - rank[b.severity];
    })
    .slice(0, 2);

  // Build 3 concise, plain-English story highlights from actual data
  const storyHighlights: { fy: string; text: string; tone: 'good' | 'warn' | 'neutral' }[] = [];
  const latestGroup = story.timelineGroups[story.timelineGroups.length - 1];
  const missingGroup = story.timelineGroups.find((g) => g.isMissingAccounts);
  const firstGroup = story.timelineGroups[0];

  if (latestGroup) {
    storyHighlights.push({
      fy: latestGroup.label,
      text: latestGroup.sublabel,
      tone: 'good',
    });
  }
  if (missingGroup) {
    storyHighlights.push({
      fy: missingGroup.label,
      text: 'Missing Accounts filing gap detected',
      tone: 'warn',
    });
  }
  if (firstGroup && firstGroup.groupKey !== latestGroup?.groupKey) {
    storyHighlights.push({
      fy: firstGroup.label,
      text: cleanedData.incorporationDate
        ? `Incorporated ${cleanedData.incorporationDate} (${formatInr(cleanedData.initialCapitalInr)} capital)`
        : firstGroup.sublabel,
      tone: 'neutral',
    });
  }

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

      {/* 1-Minute Executive Takeaway Strip */}
      {story.snapshot.oneMinuteNarrative && (
        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 shadow-2xs">
          <span className="font-semibold text-blue-900">1-Minute Takeaway:</span>{' '}
          <span>{story.snapshot.oneMinuteNarrative}</span>
        </div>
      )}

      {/* 2. Tight Bento Grid */}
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

        {/* Right: Top Audit Issues + Story Highlights + Board Snapshot */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          {/* Card A: Top Audit Issues Preview */}
          <section className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs transition-colors hover:border-slate-300">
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
                      className="flex items-start justify-between gap-2.5 rounded border border-slate-100 bg-slate-50/80 px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium leading-snug text-slate-900">
                          {item.plainTitle ?? item.issue}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          {item.affectedRecord}
                        </p>
                      </div>
                      <span
                        className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}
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

          {/* Card B: Company Story Highlights */}
          <section className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs transition-colors hover:border-slate-300">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
                <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                  Company Story Highlights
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

            <ul className="mt-2.5 space-y-2">
              {storyHighlights.map((item) => (
                <li
                  key={item.fy}
                  className="flex items-start gap-2 text-xs"
                >
                  {item.tone === 'good' ? (
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                      strokeWidth={1.75}
                    />
                  ) : item.tone === 'warn' ? (
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <CalendarClock
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-900"
                      strokeWidth={1.75}
                    />
                  )}
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] font-semibold text-slate-900 tabular-nums">
                      {item.fy}:
                    </span>{' '}
                    <span className="text-slate-600 tabular-nums">{item.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Card C: Board & Capital Snapshot */}
          <section className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs transition-colors hover:border-slate-300">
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
