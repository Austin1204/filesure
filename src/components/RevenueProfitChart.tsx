import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Percent } from 'lucide-react';
import type { ChartSeriesPoint } from '../lib/story';
import { formatInr, formatPct } from '../lib/story';

interface RevenueProfitChartProps {
  series: ChartSeriesPoint[];
  forceMode?: 'absolute' | 'margin';
  compact?: boolean;
}

export function RevenueProfitChart({
  series,
  forceMode,
  compact = false,
}: RevenueProfitChartProps) {
  const [mode, setMode] = useState<'absolute' | 'margin'>('absolute');
  const activeMode = forceMode ?? mode;

  const hasData = series.some((p) => p.revenueLakhs !== null);

  return (
    <section
      aria-labelledby="financial-trajectory-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs print:break-inside-avoid"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="financial-trajectory-heading"
            className="text-base font-semibold text-slate-900 sm:text-lg"
          >
            Financial Trajectory
          </h2>
          <p className="text-xs text-slate-600 sm:text-sm">
            {activeMode === 'absolute'
              ? 'Normalized Revenue vs. Net Profit / Loss across fiscal years (₹ Lakhs)'
              : 'Net Profit Margin (%) and YoY Revenue Growth (%) across fiscal years'}
          </p>
        </div>

        {!forceMode && (
          <div
            role="group"
            aria-label="Chart metric mode"
            className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-50 p-0.5 print:hidden"
          >
            <button
              type="button"
              onClick={() => setMode('absolute')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeMode === 'absolute'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Absolute (₹)
            </button>
            <button
              type="button"
              onClick={() => setMode('margin')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeMode === 'margin'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Percent className="h-3.5 w-3.5" strokeWidth={1.75} />
              Profit Margin (%)
            </button>
          </div>
        )}
      </div>

      {!hasData ? (
        <div className="mt-6 flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
          No financial Accounts records available to chart.
        </div>
      ) : (
        <>
          <div className={`mt-5 w-full ${compact ? 'h-64' : 'h-72 sm:h-80'}`}>
            <ResponsiveContainer width="100%" height="100%">
              {activeMode === 'absolute' ? (
                <BarChart
                  data={series}
                  margin={{ top: 12, right: 16, left: 4, bottom: 4 }}
                  barGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="fy"
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    domain={[
                      (dataMin: number) =>
                        dataMin < 0 ? Math.floor(dataMin * 1.4) : 0,
                      'auto',
                    ]}
                    tickFormatter={(v: number) => `₹${v}L`}
                    width={58}
                  />
                  <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1} />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0].payload as ChartSeriesPoint;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
                          <div className="mb-1.5 flex items-center justify-between gap-4 font-semibold text-slate-900">
                            <span>FY {point.fy}</span>
                            {point.isMissing && (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                Missing
                              </span>
                            )}
                            {point.isUnitReconciled && (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                Unit Reconciled
                              </span>
                            )}
                            {point.isRevised && (
                              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-900">
                                Revised
                              </span>
                            )}
                          </div>
                          {point.isMissing ? (
                            <p className="text-slate-500">No Accounts filing submitted.</p>
                          ) : (
                            <div className="space-y-1 tabular-nums">
                              <div className="flex items-center justify-between gap-6">
                                <span className="text-slate-600">Revenue:</span>
                                <span className="font-semibold text-blue-900">
                                  {formatInr(point.revenueInr)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-6">
                                <span className="text-slate-600">
                                  {point.isLoss ? 'Net Loss:' : 'Net Profit:'}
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
                                <span className="text-slate-500">Profit Margin:</span>
                                <span className="font-medium text-slate-800">
                                  {formatPct(point.marginPct, false)}
                                </span>
                              </div>
                              {point.yoyRevenuePct !== null && (
                                <div className="flex items-center justify-between gap-6">
                                  <span className="text-slate-500">YoY Revenue:</span>
                                  <span className="font-medium text-slate-800">
                                    {formatPct(point.yoyRevenuePct)}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="revenueLakhs"
                    name="Revenue"
                    fill="#1E3A8A"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="profitLakhs"
                    name="Net Profit / Loss"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  >
                    {series.map((entry) => (
                      <Cell
                        key={`profit-${entry.fy}`}
                        fill={entry.isLoss ? '#E11D48' : '#059669'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <ComposedChart
                  data={series}
                  margin={{ top: 12, right: 8, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="fy"
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="margin"
                    tick={{ fill: '#059669', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `${v}%`}
                    width={48}
                  />
                  <YAxis
                    yAxisId="growth"
                    orientation="right"
                    tick={{ fill: '#1E3A8A', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `${v}%`}
                    width={52}
                  />
                  <ReferenceLine yAxisId="margin" y={0} stroke="#94A3B8" strokeWidth={1} />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0].payload as ChartSeriesPoint;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md tabular-nums">
                          <div className="mb-1.5 font-semibold text-slate-900">
                            FY {point.fy}
                          </div>
                          {point.isMissing ? (
                            <p className="text-slate-500">No Accounts filing submitted.</p>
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
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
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
                    dot={{ r: 4, fill: '#1E3A8A' }}
                  />
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
            {activeMode === 'absolute' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-blue-900" />
                  Revenue (₹ Lakhs)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                  Net Profit (₹ Lakhs)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" />
                  Net Loss (₹ Lakhs)
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                  Positive Margin (%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" />
                  Negative Margin (%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-blue-900" />
                  YoY Revenue Growth (%)
                </span>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
