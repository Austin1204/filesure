import { useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ChevronDown, Sparkles } from 'lucide-react';
import type { ChartSeriesPoint } from '../lib/story';
import { formatInr, formatPct } from '../lib/story';

interface RevenueProfitChartProps {
  series: ChartSeriesPoint[];
  forceMode?: 'revenue' | 'profit' | 'margin';
  compact?: boolean;
  unitFixApplied?: boolean;
}

export function RevenueProfitChart({
  series,
  forceMode,
  compact = false,
  unitFixApplied = true,
}: RevenueProfitChartProps) {
  const [mode, setMode] = useState<'revenue' | 'profit' | 'margin'>('revenue');
  const [showSummary, setShowSummary] = useState(true);
  const activeMode = forceMode ?? mode;

  const validPoints = series.filter((p) => !p.isMissing && p.revenueInr !== null);
  const hasData = validPoints.length > 0;
  const missingYears = series.filter((p) => p.isMissing).map((p) => p.fy);
  const unitAnomalyYears = series.filter((p) => p.isUnitReconciled).map((p) => p.fy);

  // Build plain-English 1-sentence smart summary from actual data
  const latestPoint = validPoints[validPoints.length - 1];
  const peakRevPoint = validPoints.reduce<ChartSeriesPoint | null>((best, curr) => {
    if (!best || (curr.revenueInr ?? 0) > (best.revenueInr ?? 0)) return curr;
    return best;
  }, null);

  let smartSummary = 'Upload a company filing file to see the financial trend summary.';
  if (latestPoint && peakRevPoint) {
    const peakStr = formatInr(peakRevPoint.revenueInr);
    const marginStr =
      latestPoint.marginPct !== null ? `${latestPoint.marginPct.toFixed(1)}%` : 'N/A';
    const gapNote =
      missingYears.length > 0
        ? ` Note: FY ${missingYears.join(', ')} has a missing filing gap.`
        : '';
    smartSummary = `Revenue peaked at ${peakStr} (FY ${peakRevPoint.fy}), while net profit margin stood at ${marginStr} in FY ${latestPoint.fy}.${gapNote}`;
  }

  return (
    <section
      aria-labelledby="financial-trajectory-heading"
      className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-4 sm:p-5 print:break-inside-avoid"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="financial-trajectory-heading"
              className="text-sm font-semibold text-slate-900 sm:text-base"
            >
              Financial Performance
            </h2>
            {unitAnomalyYears.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                <AlertTriangle className="h-3 w-3" strokeWidth={1.75} />
                FY {unitAnomalyYears.join(', ')} {unitFixApplied ? 'Unit Corrected' : 'Raw Unit Warning'}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            {activeMode === 'revenue'
              ? 'Money earned (Revenue) vs. Net Profit across years'
              : activeMode === 'profit'
                ? 'Net Profit & Loss across years (₹ Lakhs)'
                : 'Profit Margin (%) & Year-over-Year Revenue Growth (%)'}
          </p>
        </div>

        {!forceMode && (
          <div
            role="group"
            aria-label="Chart view selector"
            className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-50 p-0.5 print:hidden"
          >
            {(
              [
                { id: 'revenue', label: 'Revenue' },
                { id: 'profit', label: 'Net Profit' },
                { id: 'margin', label: 'Profit %' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setMode(btn.id)}
                className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-0 ${
                  activeMode === btn.id
                    ? 'bg-blue-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* "Explain This Chart" Smart Summary */}
      {hasData && (
        <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-900">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              Explain This Chart
            </span>
            <button
              type="button"
              onClick={() => setShowSummary((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 print:hidden"
            >
              {showSummary ? 'Hide' : 'Show'}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showSummary ? 'rotate-180' : ''
                }`}
                strokeWidth={1.75}
              />
            </button>
          </div>
          {showSummary && (
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              {smartSummary}
            </p>
          )}
        </div>
      )}

      {!hasData ? (
        <div className="mt-6 flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
          No financial Accounts records available to chart.
        </div>
      ) : (
        <>
          <div className={`mt-3 w-full flex-1 ${compact ? 'h-52' : 'h-72 sm:h-80'}`}>
            <ResponsiveContainer width="100%" height="100%">
              {activeMode === 'margin' ? (
                <ComposedChart
                  data={series}
                  margin={{ top: 16, right: 8, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="fy"
                    tick={{ fill: '#475569', fontSize: 10 }}
                    tickFormatter={(v: string) => `${v.slice(2)}`}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="margin"
                    tick={{ fill: '#059669', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `${v}%`}
                    width={38}
                  />
                  <YAxis
                    yAxisId="growth"
                    orientation="right"
                    tick={{ fill: '#1E3A8A', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `${v}%`}
                    width={42}
                  />
                  <ReferenceLine yAxisId="margin" y={0} stroke="#94A3B8" strokeWidth={1} />
                  {missingYears.map((fy) => (
                    <ReferenceArea
                      key={`missing-m-${fy}`}
                      yAxisId="margin"
                      x1={fy}
                      x2={fy}
                      fill="#FFFBEB"
                      fillOpacity={0.75}
                      stroke="#F59E0B"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Gap',
                        position: 'insideTop',
                        fill: '#92400E',
                        fontSize: 10,
                      }}
                    />
                  ))}
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0].payload as ChartSeriesPoint;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-sm tabular-nums">
                          <div className="mb-1.5 font-mono font-semibold text-slate-900">
                            FY {point.fy}
                          </div>
                          {point.isMissing ? (
                            <p className="text-slate-500">No financial statement filed.</p>
                          ) : (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-6">
                                <span className="text-slate-600">Profit Margin:</span>
                                <span
                                  className={`font-semibold ${
                                    point.isLoss ? 'text-rose-600' : 'text-emerald-600'
                                  }`}
                                >
                                  {formatPct(point.marginPct, false)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-6">
                                <span className="text-slate-600">YoY Revenue Growth:</span>
                                <span className="font-semibold text-blue-900">
                                  {formatPct(point.yoyRevenuePct)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="margin"
                    dataKey="marginPct"
                    name="Profit Margin (%)"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={32}
                  >
                    {series.map((entry) => (
                      <Cell
                        key={`margin-${entry.fy}`}
                        fill={(entry.marginPct ?? 0) < 0 ? '#E11D48' : '#059669'}
                      />
                    ))}
                  </Bar>
                  <Line
                    yAxisId="growth"
                    type="monotone"
                    dataKey="yoyRevenuePct"
                    name="YoY Revenue Growth (%)"
                    stroke="#1E3A8A"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: '#1E3A8A' }}
                  />
                </ComposedChart>
              ) : (
                <ComposedChart
                  data={series}
                  margin={{ top: 16, right: 12, left: 4, bottom: 4 }}
                  barGap={4}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="fy"
                    tick={{ fill: '#475569', fontSize: 10 }}
                    tickFormatter={(v: string) => `${v.slice(2)}`}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#475569', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    domain={[
                      (dataMin: number) =>
                        dataMin < 0 ? Math.floor(dataMin * 1.4) : 0,
                      'auto',
                    ]}
                    tickFormatter={(v: number) => `₹${v}L`}
                    width={48}
                  />
                  <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1} />
                  {missingYears.map((fy) => (
                    <ReferenceArea
                      key={`missing-${fy}`}
                      x1={fy}
                      x2={fy}
                      fill="#FFFBEB"
                      fillOpacity={0.75}
                      stroke="#F59E0B"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Gap',
                        position: 'insideTop',
                        fill: '#92400E',
                        fontSize: 10,
                      }}
                    />
                  ))}
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0].payload as ChartSeriesPoint;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-sm">
                          <div className="mb-1.5 flex items-center justify-between gap-4 font-semibold text-slate-900">
                            <span className="font-mono">FY {point.fy}</span>
                            {point.isMissing && (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                Missing Filing
                              </span>
                            )}
                            {point.isUnitReconciled && (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                {unitFixApplied ? 'Unit Corrected' : 'Suspected Unit Typo'}
                              </span>
                            )}
                          </div>
                          {point.isMissing ? (
                            <p className="text-slate-500">No financial statement filed.</p>
                          ) : (
                            <div className="space-y-1 tabular-nums">
                              <div className="flex items-center justify-between gap-6">
                                <span className="text-slate-600">Money Earned:</span>
                                <span className="font-semibold text-blue-900">
                                  {formatInr(point.revenueInr)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-6">
                                <span className="text-slate-600">
                                  {point.isLoss ? 'Loss / Dip:' : 'Net Profit:'}
                                </span>
                                <span
                                  className={`font-semibold ${
                                    point.isLoss ? 'text-rose-600' : 'text-emerald-600'
                                  }`}
                                >
                                  {formatInr(point.profitInr)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-1">
                                <span className="text-slate-500">Profit %:</span>
                                <span className="font-medium text-slate-800">
                                  {formatPct(point.marginPct, false)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  {activeMode === 'revenue' && (
                    <Bar
                      dataKey="revenueLakhs"
                      name="Money Earned (Revenue)"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={32}
                    >
                      {series.map((entry) => (
                        <Cell
                          key={`rev-${entry.fy}`}
                          fill="#1E3A8A"
                          stroke={entry.isUnitReconciled ? '#D97706' : 'none'}
                          strokeWidth={entry.isUnitReconciled ? 2 : 0}
                        />
                      ))}
                    </Bar>
                  )}
                  <Bar
                    dataKey="profitLakhs"
                    name="Net Profit / Loss"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={32}
                  >
                    {series.map((entry) => (
                      <Cell
                        key={`profit-${entry.fy}`}
                        fill={entry.isLoss ? '#E11D48' : '#059669'}
                      />
                    ))}
                  </Bar>
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Plain-Language Legends */}
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
            {activeMode !== 'margin' ? (
              <>
                {activeMode === 'revenue' && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-blue-900" />
                    Money Earned (Revenue)
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                  Net Profit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" />
                  Loss / Dip
                </span>
                {missingYears.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs border border-dashed border-amber-500 bg-amber-50" />
                    Missing Filing
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                  Positive Profit %
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" />
                  Loss %
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-blue-900" />
                  Yearly Revenue Growth %
                </span>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
