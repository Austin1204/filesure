import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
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
import { formatPct } from '../lib/story';

interface TimelineProps {
  groups: TimelineYearGroup[];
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

export function Timeline({ groups, disablePagination = false }: TimelineProps) {
  const [page, setPage] = useState(1);

  const totalPages = disablePagination
    ? 1
    : Math.max(1, Math.ceil(groups.length / GROUPS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const visibleGroups = disablePagination
    ? groups
    : groups.slice((safePage - 1) * GROUPS_PER_PAGE, safePage * GROUPS_PER_PAGE);

  return (
    <section
      aria-labelledby="timeline-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="timeline-heading"
            className="text-base font-semibold text-slate-900 sm:text-lg"
          >
            Year-by-Year Company Timeline
          </h2>
          <p className="text-xs text-slate-600 sm:text-sm">
            Chronological story of statutory filings, board changes, capital raises, and anomalies.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {groups.length} fiscal {groups.length === 1 ? 'period' : 'periods'}
        </span>
      </div>

      {visibleGroups.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No chronological events to display.
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {visibleGroups.map((group) => (
            <div
              key={group.groupKey}
              className={`rounded-xl border p-4 print:break-inside-avoid ${
                group.isMissingAccounts
                  ? 'border-amber-200 bg-amber-50/40'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              {/* FY Header */}
              <div className="flex flex-col gap-2 border-b border-slate-200/80 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-md bg-blue-900 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
                    {group.label}
                  </span>
                  {group.isMissingAccounts ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Missing Accounts Filing
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-700 tabular-nums sm:text-sm">
                      {group.sublabel}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                  {group.marginFormatted && (
                    <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                      Margin: <strong className="text-slate-900">{group.marginFormatted}</strong>
                    </span>
                  )}
                  {group.yoyRevenuePct !== null && (
                    <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                      YoY Rev:{' '}
                      <strong
                        className={
                          group.yoyRevenuePct >= 0 ? 'text-emerald-700' : 'text-rose-600'
                        }
                      >
                        {formatPct(group.yoyRevenuePct)}
                      </strong>
                    </span>
                  )}
                  {group.shareholders !== null && (
                    <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                      Shareholders: <strong className="text-slate-900">{group.shareholders}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Events List */}
              {group.events.length > 0 ? (
                <ul className="mt-3 space-y-2.5">
                  {group.events.map((ev) => {
                    const { Icon, color } = getEventIcon(ev);
                    return (
                      <li
                        key={`${ev.id}-${ev.form}-${ev.filedDate ?? 'na'}`}
                        className="flex items-start gap-3 rounded-lg border border-slate-200/80 bg-white p-3"
                      >
                        <div
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${color}`}
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {ev.form}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
                                {ev.id}
                              </span>
                              {ev.status === 'verified' && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                  <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                                  Verified
                                </span>
                              )}
                              {ev.status === 'reconciled' && (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                                  Reconciled
                                </span>
                              )}
                              {ev.status === 'flagged' && (
                                <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700">
                                  <Clock className="h-3 w-3" strokeWidth={1.75} />
                                  Flagged
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {ev.filedDate ?? 'Date missing'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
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

              {/* Inline anomaly callout if any */}
              {group.anomalies.length > 0 && (
                <div className="mt-3 space-y-1.5">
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
                          <span className="font-semibold">{anom.issue}:</span>{' '}
                          <span className={detailClass}>{anom.detail}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!disablePagination && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-slate-600 tabular-nums print:hidden">
          <span>
            Showing {(safePage - 1) * GROUPS_PER_PAGE + 1}–
            {Math.min(safePage * GROUPS_PER_PAGE, groups.length)} of {groups.length} periods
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
