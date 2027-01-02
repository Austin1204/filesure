import type {
  AuditLogEntry,
  CleanedCompanyData,
  CleanedFilingEvent,
  FinancialYearRecord,
} from './auditor';

export interface ExecutiveSnapshotModel {
  companyName: string;
  note?: string;
  incorporationDate: string | null;
  yearsCoveredLabel: string;
  yearsCount: number;
  missingYearsCount: number;
  latestFy: string | null;
  latestRevenueInr: number | null;
  latestRevenueFormatted: string;
  revenueTrendPct: number | null;
  latestProfitInr: number | null;
  latestProfitFormatted: string;
  profitTrendPct: number | null;
  latestProfitMarginPct: number | null;
  activeDirectorCount: number;
  totalDirectorCount: number;
  activeDirectors: string[];
  healthScore: number;
  healthLabel: 'Healthy' | 'Needs Review' | 'Critical Issues';
  oneMinuteNarrative: string;
}

export interface ChartSeriesPoint {
  fy: string;
  revenueLakhs: number | null;
  profitLakhs: number | null;
  revenueInr: number | null;
  profitInr: number | null;
  marginPct: number | null;
  yoyRevenuePct: number | null;
  yoyProfitPct: number | null;
  isLoss: boolean;
  isMissing: boolean;
  isRevised: boolean;
  isUnitReconciled: boolean;
}

export type PerformanceTier =
  | 'Healthy Growth'
  | 'Flat'
  | 'Declining or Loss-Making';

export interface TimelineYearGroup {
  groupKey: string;
  label: string;
  sublabel: string;
  isMissingAccounts: boolean;
  performanceTier: PerformanceTier | null;
  revenueFormatted: string | null;
  profitFormatted: string | null;
  marginFormatted: string | null;
  yoyRevenuePct: number | null;
  shareholders: number | null;
  events: CleanedFilingEvent[];
  anomalies: AuditLogEntry[];
}

export interface CompanyStoryModel {
  snapshot: ExecutiveSnapshotModel;
  chartSeries: ChartSeriesPoint[];
  timelineGroups: TimelineYearGroup[];
}

export function formatInr(amount: number | null | undefined, compact = true): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—';
  }
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (compact) {
    if (abs >= 10_000_000) {
      return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}₹${(abs / 100_000).toFixed(2)} L`;
    }
  }
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatPct(val: number | null | undefined, showSign = true): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  const sign = showSign && val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}%`;
}

function calcGrowthPct(current: number | null, previous: number | null): number | null {
  if (
    current === null ||
    previous === null ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return null;
  }
  return ((current - previous) / Math.abs(previous)) * 100;
}

function calcMarginPct(profit: number | null, revenue: number | null): number | null {
  if (
    profit === null ||
    revenue === null ||
    !Number.isFinite(profit) ||
    !Number.isFinite(revenue) ||
    revenue <= 0
  ) {
    return null;
  }
  return (profit / revenue) * 100;
}

function computePerformanceTier(
  fyRec: FinancialYearRecord | undefined,
  marginPct: number | null,
  yoyRevenuePct: number | null
): PerformanceTier | null {
  if (!fyRec || fyRec.isMissingAccounts || fyRec.revenueInr === null) {
    return null;
  }
  const hasNegativeProfit = fyRec.profitInr !== null && fyRec.profitInr < 0;
  const hasNegativeMargin = marginPct !== null && marginPct < 0;
  const hasNegativeGrowth = yoyRevenuePct !== null && yoyRevenuePct < 0;

  if (hasNegativeProfit || hasNegativeMargin || hasNegativeGrowth) {
    return 'Declining or Loss-Making';
  }
  if (yoyRevenuePct !== null && yoyRevenuePct <= 5) {
    return 'Flat';
  }
  return 'Healthy Growth';
}
function inferFyFromIsoDate(isoDate: string | null): string | null {
  if (!isoDate || isoDate.length < 7) return null;
  const year = Number(isoDate.slice(0, 4));
  const month = Number(isoDate.slice(5, 7));
  if (!Number.isFinite(year) || !Number.isFinite(month)) return null;
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

/**
 * Builds view-models for ExecutiveSnapshot, RevenueProfitChart, and Timeline
 * from cleaned, reconciled company data and its audit log.
 */
export function buildCompanyStory(
  cleaned: CleanedCompanyData,
  auditLog: AuditLogEntry[]
): CompanyStoryModel {
  const { financialYears, directors, currentDirectors, healthStats } = cleaned;

  const validYears = financialYears.filter(
    (y) => !y.isMissingAccounts && y.revenueInr !== null
  );
  const firstYear = financialYears[0]?.fy ?? null;
  const lastYear = financialYears[financialYears.length - 1]?.fy ?? null;
  const yearsCoveredLabel =
    firstYear && lastYear
      ? firstYear === lastYear
        ? `FY ${firstYear}`
        : `FY ${firstYear} – ${lastYear}`
      : 'No FY data';

  const latestValid = validYears[validYears.length - 1] ?? null;
  const prevValid = validYears.length >= 2 ? validYears[validYears.length - 2] : null;

  const revenueTrendPct = calcGrowthPct(
    latestValid?.revenueInr ?? null,
    prevValid?.revenueInr ?? null
  );
  const profitTrendPct = calcGrowthPct(
    latestValid?.profitInr ?? null,
    prevValid?.profitInr ?? null
  );
  const latestProfitMarginPct = calcMarginPct(
    latestValid?.profitInr ?? null,
    latestValid?.revenueInr ?? null
  );

  const missingYearsCount = financialYears.filter((y) => y.isMissingAccounts).length;
  const healthLabel: ExecutiveSnapshotModel['healthLabel'] =
    healthStats.healthScore >= 85
      ? 'Healthy'
      : healthStats.healthScore >= 60
        ? 'Needs Review'
        : 'Critical Issues';

  const narrativeParts: string[] = [];
  if (cleaned.incorporationDate) {
    narrativeParts.push(`Incorporated on ${cleaned.incorporationDate}.`);
  }
  if (latestValid) {
    const revStr = formatInr(latestValid.revenueInr);
    const profStr = formatInr(latestValid.profitInr);
    const marginStr =
      latestProfitMarginPct !== null ? ` (${latestProfitMarginPct.toFixed(1)}% margin)` : '';
    narrativeParts.push(
      `In FY ${latestValid.fy}, revenue reached ${revStr} with net ${
        (latestValid.profitInr ?? 0) < 0 ? 'loss' : 'profit'
      } of ${profStr}${marginStr}.`
    );
  }
  if (missingYearsCount > 0 || auditLog.some((a) => a.severity === 'error')) {
    narrativeParts.push(
      `Data audit flagged ${auditLog.length} item${auditLog.length === 1 ? '' : 's'} for review.`
    );
  }

  const snapshot: ExecutiveSnapshotModel = {
    companyName: cleaned.companyName,
    note: cleaned.note,
    incorporationDate: cleaned.incorporationDate,
    yearsCoveredLabel,
    yearsCount: financialYears.length,
    missingYearsCount,
    latestFy: latestValid?.fy ?? null,
    latestRevenueInr: latestValid?.revenueInr ?? null,
    latestRevenueFormatted: formatInr(latestValid?.revenueInr),
    revenueTrendPct,
    latestProfitInr: latestValid?.profitInr ?? null,
    latestProfitFormatted: formatInr(latestValid?.profitInr),
    profitTrendPct,
    latestProfitMarginPct,
    activeDirectorCount: currentDirectors.length,
    totalDirectorCount: directors.length,
    activeDirectors: currentDirectors,
    healthScore: healthStats.healthScore,
    healthLabel,
    oneMinuteNarrative: narrativeParts.join(' '),
  };

  // Build Chart Series (in ₹ Lakhs for clean axis readability)
  const chartSeries: ChartSeriesPoint[] = financialYears.map((fyRec, idx) => {
    const prevValidBefore = [...financialYears.slice(0, idx)]
      .reverse()
      .find((y) => !y.isMissingAccounts && y.revenueInr !== null);

    const revenueLakhs =
      fyRec.revenueInr !== null ? Number((fyRec.revenueInr / 100_000).toFixed(2)) : null;
    const profitLakhs =
      fyRec.profitInr !== null ? Number((fyRec.profitInr / 100_000).toFixed(2)) : null;

    return {
      fy: fyRec.fy,
      revenueLakhs,
      profitLakhs,
      revenueInr: fyRec.revenueInr,
      profitInr: fyRec.profitInr,
      marginPct: calcMarginPct(fyRec.profitInr, fyRec.revenueInr),
      yoyRevenuePct: calcGrowthPct(fyRec.revenueInr, prevValidBefore?.revenueInr ?? null),
      yoyProfitPct: calcGrowthPct(fyRec.profitInr, prevValidBefore?.profitInr ?? null),
      isLoss: (fyRec.profitInr ?? 0) < 0,
      isMissing: fyRec.isMissingAccounts,
      isRevised: fyRec.isRevised,
      isUnitReconciled: fyRec.isUnitReconciled,
    };
  });

  // Build Year-by-Year Timeline Groups
  const fyMap = new Map<string, FinancialYearRecord>();
  for (const fyRec of financialYears) {
    fyMap.set(fyRec.fy, fyRec);
  }

  const eventsByFy = new Map<string, CleanedFilingEvent[]>();
  const undatedEvents: CleanedFilingEvent[] = [];

  for (const ev of cleaned.events) {
    const targetFy = ev.financialYear ?? inferFyFromIsoDate(ev.filedDate);
    if (!targetFy) {
      undatedEvents.push(ev);
      continue;
    }
    const list = eventsByFy.get(targetFy) ?? [];
    list.push(ev);
    eventsByFy.set(targetFy, list);
  }

  const allFyKeys = Array.from(
    new Set([...financialYears.map((f) => f.fy), ...Array.from(eventsByFy.keys())])
  ).sort((a, b) => a.localeCompare(b));

  const timelineGroups: TimelineYearGroup[] = allFyKeys.map((fyKey) => {
    const fyRec = fyMap.get(fyKey);
    const chartPoint = chartSeries.find((c) => c.fy === fyKey);
    const groupEvents = eventsByFy.get(fyKey) ?? [];
    const groupAnomalies = auditLog.filter(
      (a) =>
        a.financialYear === fyKey ||
        groupEvents.some((e) => a.affectedRecord.includes(e.id))
    );

    const isMissingAccounts = fyRec?.isMissingAccounts ?? false;
    let sublabel = 'Corporate & Statutory Filings';
    if (fyRec && !isMissingAccounts) {
      sublabel = `Revenue ${formatInr(fyRec.revenueInr)} · Profit ${formatInr(fyRec.profitInr)}`;
    } else if (isMissingAccounts) {
      sublabel = 'Missing Accounts Filing';
    }

    return {
      groupKey: fyKey,
      label: `FY ${fyKey}`,
      sublabel,
      isMissingAccounts,
      performanceTier: computePerformanceTier(
        fyRec,
        chartPoint?.marginPct ?? null,
        chartPoint?.yoyRevenuePct ?? null
      ),
      revenueFormatted: fyRec ? formatInr(fyRec.revenueInr) : null,
      profitFormatted: fyRec ? formatInr(fyRec.profitInr) : null,
      marginFormatted:
        chartPoint?.marginPct !== null && chartPoint?.marginPct !== undefined
          ? `${chartPoint.marginPct.toFixed(1)}%`
          : null,
      yoyRevenuePct: chartPoint?.yoyRevenuePct ?? null,
      shareholders: fyRec?.shareholders ?? null,
      events: groupEvents,
      anomalies: groupAnomalies,
    };
  });

  if (undatedEvents.length > 0) {
    timelineGroups.push({
      groupKey: 'undated',
      label: 'Undated Filings',
      sublabel: 'Missing or unparseable filing dates',
      isMissingAccounts: false,
      performanceTier: null,
      revenueFormatted: null,
      profitFormatted: null,
      marginFormatted: null,
      yoyRevenuePct: null,
      shareholders: null,
      events: undatedEvents,
      anomalies: auditLog.filter((a) =>
        undatedEvents.some((e) => a.affectedRecord.includes(e.id))
      ),
    });
  }

  return {
    snapshot,
    chartSeries,
    timelineGroups,
  };
}
