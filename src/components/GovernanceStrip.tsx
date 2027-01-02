import { AlertTriangle, ArrowUpRight, Landmark, Users } from 'lucide-react';
import type { AuditLogEntry, CleanedCompanyData } from '../lib/auditor';
import { formatInr } from '../lib/story';

interface GovernanceStripProps {
  cleanedData: CleanedCompanyData;
  auditLog?: AuditLogEntry[];
  resolvedIds?: Set<string>;
  onInspectIssue?: (issueId: string) => void;
}

export function GovernanceStrip({
  cleanedData,
  auditLog = [],
  resolvedIds,
  onInspectIssue,
}: GovernanceStripProps) {
  const { directors, initialCapitalInr, incorporationDate, shareAllotments, loans } =
    cleanedData;

  return (
    <section
      id="governance"
      aria-labelledby="governance-heading"
      className="space-y-3 scroll-mt-28"
    >
      <div>
        <h2
          id="governance-heading"
          className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg"
        >
          Governance &amp; Capital Events
        </h2>
        <p className="text-xs text-slate-600">
          Board composition, equity allotments, and registered debt charges.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Card 1: Director Roster */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 print:break-inside-avoid">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
              <h3 className="text-sm font-semibold text-slate-900">Director Roster</h3>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {cleanedData.currentDirectors.length} active / {directors.length} total
            </span>
          </div>

          {directors.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No director appointments recorded in the filings.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {directors.map((dir) => (
                <li
                  key={`${dir.name}-${dir.source}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900">{dir.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
                      <span>Joined: {dir.appointedDate ?? 'Unknown'}</span>
                      {dir.resignedDate && (
                        <span>· Left: {dir.resignedDate}</span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      dir.status === 'active'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {dir.status === 'active' ? 'Active' : 'Resigned'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Card 2: Capital & Debt Events */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 print:break-inside-avoid">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-blue-900" strokeWidth={1.75} />
              <h3 className="text-sm font-semibold text-slate-900">
                Capital &amp; Debt Events
              </h3>
            </div>
            {initialCapitalInr !== null && (
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                Initial Cap:{' '}
                <strong className="text-slate-900">{formatInr(initialCapitalInr)}</strong>
              </span>
            )}
          </div>

          <div className="mt-3 space-y-2.5 text-xs">
            {incorporationDate && (
              <div className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50 px-3 py-2 tabular-nums">
                <div>
                  <span className="font-semibold text-slate-900">Incorporation</span>
                  <span className="ml-2 font-mono text-[11px] text-slate-500">
                    {incorporationDate}
                  </span>
                </div>
                <span className="font-semibold text-blue-900">
                  {formatInr(initialCapitalInr)}
                </span>
              </div>
            )}

            {shareAllotments.map((sa) => (
              <div
                key={sa.id}
                className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50 px-3 py-2 tabular-nums"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    Share Allotment ({sa.shares?.toLocaleString('en-IN') ?? '—'} sh)
                  </span>
                  <span className="ml-2 font-mono text-[11px] text-slate-500">
                    {sa.id} · {sa.filedDate ?? '—'}
                  </span>
                </div>
                <span className="font-semibold text-emerald-700">
                  {formatInr(sa.raisedInr)}
                </span>
              </div>
            ))}

            {loans.map((loan, idx) => {
              const linkedAudit = auditLog.find(
                (a) =>
                  (loan.repaidId && a.affectedRecord.includes(loan.repaidId)) ||
                  (loan.registeredId && a.affectedRecord.includes(loan.registeredId))
              );
              const isResolved = linkedAudit ? resolvedIds?.has(linkedAudit.id) : false;

              return (
              <div
                key={`${loan.lender}-${idx}`}
                className={`rounded-md border px-3 py-2 tabular-nums ${
                  loan.hasChronologyAnomaly && !isResolved
                    ? 'border-rose-200 bg-rose-50/70'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{loan.lender}</span>
                  <span className="font-semibold text-slate-900">
                    {formatInr(loan.amountInr)}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-600">
                  <span>
                    Registered: {loan.registeredDate ?? '—'} ({loan.registeredId ?? '—'})
                  </span>
                  <span>
                    Repaid: {loan.repaidDate ?? 'Active'} ({loan.repaidId ?? '—'})
                  </span>
                </div>
                {loan.hasChronologyAnomaly && (
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
                    <span className={`inline-flex items-center gap-1.5 ${isResolved ? 'text-emerald-700' : 'text-rose-700'}`}>
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      {isResolved
                        ? `Resolved (${linkedAudit?.id ?? 'Audit'})`
                        : 'Chronology anomaly: Repayment date precedes registration date.'}
                    </span>
                    {onInspectIssue && linkedAudit && (
                      <button
                        type="button"
                        onClick={() => onInspectIssue(linkedAudit.id)}
                        className="inline-flex items-center gap-0.5 font-mono font-semibold text-blue-900 hover:underline print:hidden"
                      >
                        Inspect {linkedAudit.id}
                        <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                )}
              </div>
              );
            })}

            {!incorporationDate && shareAllotments.length === 0 && loans.length === 0 && (
              <p className="text-slate-500">No capital or debt events recorded.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
