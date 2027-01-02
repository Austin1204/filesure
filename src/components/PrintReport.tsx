import { ArrowLeft, Building2, Printer } from 'lucide-react';
import type { AuditLogEntry, CleanedCompanyData } from '../lib/auditor';
import type { CompanyStoryModel } from '../lib/story';
import { formatInr, formatPct } from '../lib/story';
import { AuditLog } from './AuditLog';
import { ExecutiveSnapshot } from './ExecutiveSnapshot';
import { GovernanceStrip } from './GovernanceStrip';
import { RevenueProfitChart } from './RevenueProfitChart';
import { Timeline } from './Timeline';

interface PrintReportProps {
  cleanedData: CleanedCompanyData;
  auditLog: AuditLogEntry[];
  story: CompanyStoryModel;
  unitFixApplied?: boolean;
  onExitPrintView: () => void;
}

export function PrintReport({
  cleanedData,
  auditLog,
  story,
  unitFixApplied = true,
  onExitPrintView,
}: PrintReportProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-6 bg-white p-6 sm:p-8 print:max-w-none print:p-0">
      {/* Print Action Bar (hidden when printing) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 print:hidden">
        <button
          type="button"
          onClick={onExitPrintView}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to Story View
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">
            Print-ready executive dossier
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Printer className="h-4 w-4" strokeWidth={1.75} />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Report Masthead */}
      <header className="border-b-2 border-blue-900 pb-4 print:break-inside-avoid">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-900 text-white">
              <Building2 className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-900">
                FileSure · Executive Filing Dossier
              </p>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                {cleanedData.companyName}
              </h1>
            </div>
          </div>
          <div className="text-right text-xs text-slate-500 tabular-nums">
            <div>Generated: {new Date().toISOString().slice(0, 10)}</div>
            <div>
              Incorporation: {cleanedData.incorporationDate ?? 'Not recorded'}
            </div>
          </div>
        </div>
        {cleanedData.note && (
          <p className="mt-2 text-xs italic text-slate-500">{cleanedData.note}</p>
        )}
      </header>

      {/* Executive Snapshot */}
      <ExecutiveSnapshot
        snapshot={story.snapshot}
        healthStats={cleanedData.healthStats}
        cleanFilingsCount={cleanedData.events.length}
        unitFixApplied={unitFixApplied}
      />

      {/* Chart */}
      <RevenueProfitChart
        series={story.chartSeries}
        forceMode="revenue"
        compact
        unitFixApplied={unitFixApplied}
      />

      {/* Financial Summary Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 print:break-inside-avoid">
        <h2 className="text-base font-semibold text-slate-900">
          Normalized Financial Summary
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs tabular-nums">
            <thead className="bg-slate-50 font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">FY</th>
                <th className="px-3 py-2">Filing ID</th>
                <th className="px-3 py-2">Revenue</th>
                <th className="px-3 py-2">Net Profit / Loss</th>
                <th className="px-3 py-2">Margin</th>
                <th className="px-3 py-2">YoY Rev</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {story.chartSeries.map((row) => {
                const fyRec = cleanedData.financialYears.find((f) => f.fy === row.fy);
                return (
                  <tr key={row.fy}>
                    <td className="px-3 py-2 font-medium text-slate-900">FY {row.fy}</td>
                    <td className="px-3 py-2 text-slate-600">
                      {fyRec?.accountsFilingId ?? '—'}
                    </td>
                    <td className="px-3 py-2 font-medium text-blue-900">
                      {row.isMissing ? 'Missing' : formatInr(row.revenueInr)}
                    </td>
                    <td
                      className={`px-3 py-2 font-medium ${
                        row.isLoss ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {row.isMissing ? '—' : formatInr(row.profitInr)}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {formatPct(row.marginPct, false)}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {formatPct(row.yoyRevenuePct)}
                    </td>
                    <td className="px-3 py-2 capitalize text-slate-600">
                      {fyRec?.status ?? '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Log (full, unpaginated for print) */}
      <AuditLog
        auditLog={auditLog}
        healthStats={cleanedData.healthStats}
        resolvedIds={new Set()}
        onToggleResolved={() => {}}
        unitFixApplied={unitFixApplied}
        disablePagination
      />

      {/* Timeline (full, unpaginated for print) */}
      <Timeline groups={story.timelineGroups} disablePagination />

      {/* Governance & Capital Events */}
      <GovernanceStrip cleanedData={cleanedData} />
    </div>
  );
}
