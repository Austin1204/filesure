import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Info,
  Landmark,
  ShieldCheck,
  TrendingUp,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import type { CleanedFilingEvent } from '../lib/auditor';
import type { TimelineYearGroup } from '../lib/story';
import { formatInr, formatPct } from '../lib/story';

interface TimelineProps {
  groups: TimelineYearGroup[];
  highlightedFy?: string | null;
  disablePagination?: boolean;
}

const GROUPS_PER_PAGE = 12;

function getEventIcon(event: CleanedFilingEvent) {
  const f = event.form.toLowerCase();
  if (f === 'director joined') {
    return { Icon: UserPlus, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' };
  }
  if (f === 'director left') {
    return { Icon: UserMinus, color: 'text-amber-800 bg-amber-50 border-amber-200' };
  }
  if (f === 'loan registered' || f === 'loan repaid') {
    return { Icon: Landmark, color: 'text-blue-900 bg-blue-50 border-blue-200' };
  }
  if (f === 'share allotment') {
    return { Icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' };
  }
  if (event.status === 'flagged') {
    return { Icon: Clock, color: 'text-rose-600 bg-rose-50 border-rose-200' };
  }
  return { Icon: FileText, color: 'text-blue-900 bg-slate-100 border-slate-200' };
}

function getEventAmountDisplay(event: CleanedFilingEvent): string | null {
  const raw = event.raw;
  if (typeof raw.capital_inr === 'number') return formatInr(raw.capital_inr);
  if (typeof raw.raised_inr === 'number') return formatInr(raw.raised_inr);
  if (typeof raw.amount_inr === 'number') return formatInr(raw.amount_inr);
  return null;
}

function getStoryTag(event: CleanedFilingEvent): string | null {
  const f = event.form.toLowerCase();
  if (f === 'director joined' && event.raw.name) {
    return `Board Change • ${event.raw.name} appointed as Director`;
  }
  if (f === 'director left' && event.raw.name) {
    return `Board Change • ${event.raw.name} resigned as Director`;
  }
  if (f === 'incorporation') {
    return 'Company Founded • Initial directors & capital registered';
  }
  if (f === 'share allotment' && typeof event.raw.raised_inr === 'number') {
    return `Capital Raised • ${formatInr(event.raw.raised_inr)} equity infusion`;
  }
  return null;
}

export function Timeline({
  groups,
  highlightedFy = null,
  disablePagination = false,
}: TimelineProps) {
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const orderedGroups = sortOrder === 'asc' ? groups : [...groups].reverse();
  const totalPages = disablePagination
    ? 1
    : Math.max(1, Math.ceil(orderedGroups.length / GROUPS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const visibleGroups = disablePagination
    ? orderedGroups
    : orderedGroups.slice((safePage - 1) * GROUPS_PER_PAGE, safePage * GROUPS_PER_PAGE);

  return (
    <section
      id="timeline"
      aria-labelledby="timeline-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 scroll-mt-20"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="timeline-heading"
            className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg"
          >
            Year-by-Year Company Story
          </h2>
          <p className="text-xs text-slate-600">
            A plain-English timeline of growth, board changes, funding, and missing filings.
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {groups.length} periods
          </span>
          {!disablePagination && (
            <button
              type="button"
              onClick={() => {
                setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
                setPage(1);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 lg:min-h-0"
            >
              <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              {sortOrder === 'asc' ? 'Oldest First' : 'Newest First'}
            </button>
          )}
        </div>
      </div>

      {visibleGroups.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No chronological events to display.
        </div>
      ) : (
        <div className="relative mt-5 ml-2 border-l-2 border-slate-200 pl-5 space-y-5">
          {visibleGroups.map((group) => {
            const isHighlighted = highlightedFy === group.groupKey;
            const hasGrowth =
              !group.isMissingAccounts &&
              group.revenueFormatted &&
              (group.yoyRevenuePct === null || group.yoyRevenuePct >= 0);

            return (
              <div
                key={group.groupKey}
                id={`timeline-fy-${group.groupKey}`}
                className={`relative rounded-lg border p-4 transition-colors scroll-mt-24 print:break-inside-avoid ${
                  isHighlighted
                    ? 'border-blue-900 bg-blue-50/30 ring-1 ring-blue-900/20'
                    : group.isMissingAccounts
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <span
                  className={`absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-white ${
                    group.isMissingAccounts
                      ? 'bg-amber-500'
                      : isHighlighted
                        ? 'bg-blue-900'
                        : 'bg-slate-400'
                  }`}
                />

                {/* FY Header with Storybook Tag */}
                <div className="flex flex-col gap-2 border-b border-slate-200/80 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-blue-900 px-2 py-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                      {group.label}
                    </span>
                    {group.isMissingAccounts ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Missing Filing Alert • No accounts filing found on record
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800 tabular-nums sm:text-sm">
                        {hasGrowth && group.revenueFormatted && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            Healthy Growth • {group.revenueFormatted} Revenue
                          </span>
                        )}
                        <span className="text-slate-600">{group.sublabel}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 tabular-nums">
                    {group.marginFormatted && (
                      <span className="rounded border border-slate-200 bg-white px-2 py-0.5">
                        Margin <strong className="text-slate-900">{group.marginFormatted}</strong>
                      </span>
                    )}
                    {group.yoyRevenuePct !== null && (
                      <span className="rounded border border-slate-200 bg-white px-2 py-0.5">
                        YoY{' '}
                        <strong
                          className={
                            group.yoyRevenuePct >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }
                        >
                          {formatPct(group.yoyRevenuePct)}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>

                {/* Events List */}
                {group.events.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {group.events.map((ev) => {
                      const { Icon, color } = getEventIcon(ev);
                      const rightAmount = getEventAmountDisplay(ev);
                      const storyTag = getStoryTag(ev);
                      return (
                        <li
                          key={`${ev.id}-${ev.form}-${ev.filedDate ?? 'na'}`}
                          className="flex items-start gap-3 rounded-md border border-slate-200/80 bg-white p-3"
                        >
                          <div
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${color}`}
                          >
                            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-semibold text-slate-900 sm:text-sm">
                                  {storyTag ?? ev.form}
                                </span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 tabular-nums">
                                  {ev.id}
                                </span>
                                {ev.status === 'verified' && (
                                  <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700">
                                    <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                                    Verified
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2.5 tabular-nums">
                                {rightAmount && (
                                  <span className="text-xs font-semibold text-slate-900">
                                    {rightAmount}
                                  </span>
                                )}
                                <span className="font-mono text-[11px] text-slate-500">
                                  {ev.filedDate ?? 'Date missing'}
                                </span>
                              </div>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-600">
                              {ev.summary}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs text-slate-600">
                    No statutory filings recorded for this fiscal year.
                  </p>
                )}

                {group.anomalies.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {group.anomalies.map((anom) => {
                      const isError = anom.severity === 'error';
                      const isInfo = anom.severity === 'info';
                      const boxClass = isError
                        ? 'border-rose-200 bg-rose-50 text-rose-900'
                        : isInfo
                          ? 'border-slate-200 bg-slate-100 text-slate-800'
                          : 'border-amber-200 bg-amber-50 text-amber-900';
                      const detailClass = isError
                        ? 'text-rose-800'
                        : isInfo
                          ? 'text-slate-600'
                          : 'text-amber-800';
                      const CalloutIcon = isError
                        ? AlertCircle
                        : isInfo
                          ? Info
                          : AlertTriangle;
                      const iconColor = isError
                        ? 'text-rose-600'
                        : isInfo
                          ? 'text-slate-600'
                          : 'text-amber-700';

                      return (
                        <div
                          key={anom.id}
                          className={`flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${boxClass}`}
                        >
                          <CalloutIcon
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${iconColor}`}
                            strokeWidth={1.75}
                          />
                          <div>
                            <span className="font-semibold">
                              {anom.plainTitle ?? anom.issue}:
                            </span>{' '}
                            <span className={detailClass}>{anom.detail}</span>
                          </div>
                        </div>
                      );
                    })}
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
            Showing {(safePage - 1) * GROUPS_PER_PAGE + 1}–
            {Math.min(safePage * GROUPS_PER_PAGE, orderedGroups.length)} of{' '}
            {orderedGroups.length}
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
