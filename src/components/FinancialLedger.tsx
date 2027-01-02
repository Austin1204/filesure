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
          <p className="text-[11px] text-slate-500">
            Click a row to inspect in Timeline
          </p>
        </div>
        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          {chartSeries.length} FYs
        </span>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs tabular-nums">
          <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-3 py-2">FY</th>
              <th className="px-3 py-2 text-right">Revenue</th>
              <th className="px-3 py-2 text-right">Profit</th>
              <th className="px-3 py-2 text-right">Margin</th>
              <th className="px-2.5 py-2 text-center">St</th>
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
                  onClick={() => onSelectFy(row.fy)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] font-semibold text-slate-900">
                    {row.fy}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium text-blue-900">
                    {row.isMissing ? (
                      <span className="text-[11px] font-normal text-amber-700">
                        Missing
                      </span>
                    ) : (
                      formatInr(row.revenueInr)
                    )}
                  </td>
                  <td
                    className={`whitespace-nowrap px-3 py-2.5 text-right font-medium ${
                      row.isLoss ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {row.isMissing ? '—' : formatInr(row.profitInr)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-600">
                    {formatPct(row.marginPct, false)}
                  </td>
                  <td className="px-2.5 py-2.5 text-center" title={statusTitle}>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className={`inline-block h-2 w-2 rounded-full ${statusDotClass}`}
                      />
                      <ChevronRight
                        className="h-3 w-3 text-slate-300 group-hover:text-blue-900"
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
