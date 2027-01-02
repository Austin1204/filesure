import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Info,
  Landmark,
  Minus,
  ShieldCheck,
  TrendingDown,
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

function getDefaultExpanded(
  groups: TimelineYearGroup[],
  highlightedFy: string | null
): Set<string> {
  if (highlightedFy) return new Set([highlightedFy]);
  const latestKey = groups[groups.length - 1]?.groupKey;
  return latestKey ? new Set([latestKey]) : new Set();
}

export function Timeline({
  groups,
  highlightedFy = null,
  disablePagination = false,
}: TimelineProps) {
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedFyFilter, setSelectedFyFilter] = useState<string>('all');
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() =>
    getDefaultExpanded(groups, highlightedFy)
  );

  useEffect(() => {
    if (highlightedFy) {
      setSelectedFyFilter(highlightedFy);
      setExpandedKeys(new Set([highlightedFy]));
    } else {
      setExpandedKeys(getDefaultExpanded(groups, null));
    }
  }, [groups, highlightedFy]);

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const orderedGroups = sortOrder === 'asc' ? groups : [...groups].reverse();
  const visibleGroups =
    disablePagination || selectedFyFilter === 'all'
      ? orderedGroups
      : orderedGroups.filter((g) => g.groupKey === selectedFyFilter);

  const allExpanded =
    visibleGroups.length > 0 && visibleGroups.every((g) => expandedKeys.has(g.groupKey));

  const handleToggleAll = () => {
    if (allExpanded) {
      setExpandedKeys(new Set());
    } else {
      setExpandedKeys(new Set(visibleGroups.map((g) => g.groupKey)));
    }
  };

  return (
    <section
      id="timeline"
      aria-labelledby="timeline-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 scroll-mt-20"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="timeline-heading"
            className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg"
          >
            Year-by-Year Company Story
          </h2>
          <p className="text-xs text-slate-600">
            Click any year to expand its filings, board changes, and anomalies.
          </p>
        </div>

        {!disablePagination && (
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleToggleAll}
              className="inline-flex min-h-[40px] items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 lg:min-h-0"
            >
              {allExpanded ? 'Collapse All' : 'Expand All'}
            </button>
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 lg:min-h-0"
            >
              <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              {sortOrder === 'asc' ? 'Oldest First' : 'Newest First'}
            </button>
          </div>
        )}
      </div>

      {/* FY Quick Filter Pills */}
      {!disablePagination && groups.length > 1 && (
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 print:hidden">
          <button
            type="button"
            onClick={() => setSelectedFyFilter('all')}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              selectedFyFilter === 'all'
                ? 'border-blue-900 bg-blue-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Years ({groups.length})
          </button>
          {groups.map((g) => (
            <button
              key={`pill-${g.groupKey}`}
              type="button"
              onClick={() => {
                setSelectedFyFilter(g.groupKey);
                setExpandedKeys(new Set([g.groupKey]));
              }}
              className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors tabular-nums ${
                selectedFyFilter === g.groupKey
                  ? 'border-blue-900 bg-blue-900 text-white'
                  : g.isMissingAccounts
                    ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      )}

      {visibleGroups.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No chronological events to display.
        </div>
      ) : (
        <div className="relative mt-4 ml-2 border-l-2 border-slate-200 pl-4 space-y-2.5">
          {visibleGroups.map((group) => {
            const isHighlighted = highlightedFy === group.groupKey;
            const isExpanded = disablePagination || expandedKeys.has(group.groupKey);
            const hasCriticalAnomaly = group.anomalies.some((a) => a.severity === 'error');
            const tier = group.performanceTier;

            return (
              <div
                key={group.groupKey}
                id={`timeline-fy-${group.groupKey}`}
                className={`relative rounded-lg border transition-colors scroll-mt-24 print:break-inside-avoid ${
                  isHighlighted
                    ? 'border-blue-900 bg-blue-50/30 ring-1 ring-blue-900/20'
                    : group.isMissingAccounts
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                {/* Non-color-dependent Rail Indicator */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-[26px] top-3.5 flex h-4 w-4 items-center justify-center rounded-full border border-white text-white ${
                    group.isMissingAccounts
                      ? 'bg-amber-500'
                      : hasCriticalAnomaly
                        ? 'bg-rose-600'
                        : tier === 'Declining or Loss-Making'
                          ? 'bg-rose-500'
                          : tier === 'Healthy Growth'
                            ? 'bg-emerald-600'
                            : 'bg-slate-400'
                  }`}
                >
                  {group.isMissingAccounts ? (
                    <AlertTriangle className="h-2.5 w-2.5" strokeWidth={2.5} />
                  ) : hasCriticalAnomaly ? (
                    <AlertCircle className="h-2.5 w-2.5" strokeWidth={2.5} />
                  ) : tier === 'Declining or Loss-Making' ? (
                    <TrendingDown className="h-2.5 w-2.5" strokeWidth={2.5} />
                  ) : tier === 'Healthy Growth' ? (
                    <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                  ) : (
                    <Minus className="h-2.5 w-2.5" strokeWidth={2.5} />
                  )}
                </span>

                {/* Collapsible FY Header */}
                <button
                  type="button"
                  onClick={() => !disablePagination && toggleExpand(group.groupKey)}
                  aria-expanded={isExpanded}
                  className={`flex w-full flex-col gap-2 p-3 text-left sm:flex-row sm:items-center sm:justify-between ${
                    isExpanded ? 'border-b border-slate-200/80' : ''
                  } ${disablePagination ? 'cursor-default' : 'cursor-pointer hover:bg-slate-100/50 rounded-lg'}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-blue-900 px-2 py-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                      {group.label}
                    </span>
                    {group.isMissingAccounts ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="h-3 w-3" strokeWidth={1.75} />
                        Missing Filing Alert
                      </span>
                    ) : (
                      <span className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-800 tabular-nums">
                        {tier === 'Healthy Growth' && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                            <TrendingUp className="h-2.5 w-2.5" strokeWidth={2} />
                            Healthy Growth
                          </span>
                        )}
                        {tier === 'Flat' && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                            <Minus className="h-2.5 w-2.5" strokeWidth={2} />
                            Flat
                          </span>
                        )}
                        {tier === 'Declining or Loss-Making' && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                            <TrendingDown className="h-2.5 w-2.5" strokeWidth={2} />
                            Declining or Loss-Making
                          </span>
                        )}
                        <span className="text-slate-700">{group.sublabel}</span>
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
                    {!disablePagination && (
                      <span className="ml-1 inline-flex items-center gap-1 text-slate-500">
                        <span className="text-[11px]">
                          {group.events.length}{' '}
                          {group.events.length === 1 ? 'filing' : 'filings'}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          strokeWidth={1.75}
                        />
                      </span>
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-3">
                    {group.events.length > 0 ? (
                      <ul className="space-y-2">
                        {group.events.map((ev) => {
                          const { Icon, color } = getEventIcon(ev);
                          const rightAmount = getEventAmountDisplay(ev);
                          const storyTag = getStoryTag(ev);
                          return (
                            <li
                              key={`${ev.id}-${ev.form}-${ev.filedDate ?? 'na'}`}
                              className="flex items-start gap-2.5 rounded-md border border-slate-200/80 bg-white p-2.5"
                            >
                              <div
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${color}`}
                              >
                                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-semibold text-slate-900">
                                      {storyTag ?? ev.form}
                                    </span>
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 tabular-nums">
                                      {ev.id}
                                    </span>
                                    {ev.status === 'verified' && (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-700">
                                        <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                                        Verified
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 tabular-nums">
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
                      <p className="text-xs text-slate-600">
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
                              className={`flex items-start gap-2 rounded-md border px-2.5 py-2 text-xs ${boxClass}`}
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
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
