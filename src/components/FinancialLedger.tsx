import { ChevronRight } from 'lucide-react';
import type { CleanedCompanyData } from '../lib/auditor';
import type { ChartSeriesPoint } from '../lib/story';
import { formatInr, formatPct } from '../lib/story';

interface FinancialLedgerProps {
  cleanedData: CleanedCompanyData;
  chartSeries: ChartSeriesPoint[];
  selectedFy: string | null;
  onSelectFy: (fy: string) => void;
}

export function FinancialLedger({
  cleanedData,
  chartSeries,
  selectedFy,
  onSelectFy,
}: FinancialLedgerProps) {
  return (
    <div className="flex h-full flex-col rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Financial Ledger</h3>
          <p className="text-xs text-slate-500">
            Select a year to inspect its full story
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          {chartSeries.length} FYs
        </span>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="w-full min-w-[320px] table-fixed divide-y divide-slate-200 text-left text-xs tabular-nums">
          <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="w-[26%] px-3 py-2.5">FY</th>
              <th className="w-[27%] px-2 py-2.5 text-right">Revenue</th>
              <th className="w-[27%] px-2 py-2.5 text-right">Profit</th>
              <th className="w-[20%] px-3 py-2.5 text-right">Margin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {chartSeries.map((row) => {
              const fyRec = cleanedData.financialYears.find((f) => f.fy === row.fy);
              const isSelected = selectedFy === row.fy;
              const statusDotClass =
                fyRec?.status === 'verified'
                  ? 'bg-emerald-600'
                  : fyRec?.status === 'reconciled'
                    ? 'bg-amber-500'
                    : 'bg-rose-600';
              const statusTitle =
                fyRec?.status === 'verified'
                  ? 'Verified'
                  : fyRec?.status === 'reconciled'
                    ? 'Reconciled / Revised'
                    : fyRec?.status === 'missing'
                      ? 'Missing Filing'
                      : 'Flagged Anomaly';

              return (
                <tr
                  key={row.fy}
                  tabIndex={0}
                  role="button"
                  aria-label={`Inspect FY ${row.fy} in Company Story`}
                  onClick={() => onSelectFy(row.fy)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectFy(row.fy);
                    }
                  }}
                  title={statusTitle}
                  className={`group cursor-pointer transition-colors focus-visible:outline-none focus-visible:bg-blue-50 ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-900">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${statusDotClass}`}
                      />
                      <span>{row.fy}</span>
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-right font-medium text-blue-900">
                    {row.isMissing ? (
                      <span className="text-[11px] font-normal text-amber-700">
                        Missing
                      </span>
                    ) : (
                      formatInr(row.revenueInr)
                    )}
                  </td>
                  <td
                    className={`px-2 py-2.5 text-right font-medium ${
                      row.isLoss ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {row.isMissing ? '—' : formatInr(row.profitInr)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-600">
                    <span className="inline-flex items-center justify-end gap-0.5">
                      <span>{formatPct(row.marginPct, false)}</span>
                      <ChevronRight
                        className="h-3.5 w-3.5 text-slate-300 group-hover:text-blue-900"
                        strokeWidth={1.75}
                      />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
