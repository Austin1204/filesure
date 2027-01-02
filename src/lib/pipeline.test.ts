import { describe, expect, it } from 'vitest';
import sampleFilings from '../data/filings.json';
import { auditCompanyFilings } from './auditor';
import { validateAndParseJson } from './schema';
import { buildCompanyStory } from './story';

describe('schema validation (validateAndParseJson)', () => {
  it('rejects empty string, empty object, and empty array cleanly', () => {
    expect(validateAndParseJson('').ok).toBe(false);
    expect(validateAndParseJson('   ').ok).toBe(false);
    expect(validateAndParseJson({}).ok).toBe(false);
    expect(validateAndParseJson([]).ok).toBe(false);
  });

  it('catches malformed JSON syntax without throwing', () => {
    const res = validateAndParseJson('{ "company": "Test", ');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorTitle).toBe('Malformed JSON Syntax');
    }
  });

  it('coerces stringified numbers instead of dropping financial fields', () => {
    const res = validateAndParseJson({
      company: 'Test Co',
      filings: [
        {
          id: 'F1',
          form: 'Accounts',
          filed: '2024-10-15',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: '214.7',
          profit: '18.2',
        },
      ],
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.filings[0].revenue).toBe(214.7);
      expect(res.data.filings[0].profit).toBe(18.2);
    }
  });
});

describe('auditor & story pipeline on sample filings.json', () => {
  it('detects all hidden anomalies and preserves raw filing count integrity', () => {
    const parsed = validateAndParseJson(sampleFilings);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const { cleanedData, auditLog } = auditCompanyFilings(parsed.data);
    const { verifiedCount, flaggedCount, invalidCount, totalRawFilings } =
      cleanedData.healthStats;

    // Raw filing counts must sum exactly to totalRawFilings
    expect(verifiedCount + flaggedCount + invalidCount).toBe(totalRawFilings);
    expect(cleanedData.healthStats.missingFyCount).toBe(1);

    // Key anomalies must be logged
    const issues = auditLog.map((l) => l.issue);
    expect(issues.some((i) => i.includes('Duplicate filing removed (S1081)'))).toBe(true);
    expect(issues.some((i) => i.includes('Non-ISO date format normalized'))).toBe(true);
    expect(issues.some((i) => i.includes('Revised Accounts superseded original (FY 2021-22)'))).toBe(true);
    expect(issues.some((i) => i.includes('Missing Accounts filing for FY 2020-21'))).toBe(true);
    expect(issues.some((i) => i.includes('Loan repaid before registration date'))).toBe(true);
    expect(issues.some((i) => i.includes('Probable unit mislabel: "lakhs" vs "crores" (FY 2023-24)'))).toBe(true);

    // Story math verification for FY 2024-25
    const story = buildCompanyStory(cleanedData, auditLog);
    expect(story.snapshot.latestFy).toBe('2024-25');
    expect(story.snapshot.latestRevenueInr).toBe(112_460_000);
    expect(story.snapshot.latestProfitInr).toBe(10_230_000);
    expect(story.snapshot.latestProfitMarginPct).toBeCloseTo(9.1, 1);
    expect(story.snapshot.revenueTrendPct).toBeCloseTo(26.2, 1);
  });

  it('flags conflicting figures when two filings share the same ID, form, and date', () => {
    const parsed = validateAndParseJson({
      company: 'Conflict Corp',
      filings: [
        {
          id: 'S200',
          form: 'Accounts',
          filed: '2024-10-10',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 100,
          profit: 10,
        },
        {
          id: 'S200',
          form: 'Accounts',
          filed: '2024-10-10',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 150,
          profit: 25,
        },
      ],
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const { cleanedData, auditLog } = auditCompanyFilings(parsed.data);
    expect(cleanedData.events.length).toBe(2);
    expect(auditLog.some((l) => l.issue.includes('Conflicting figures'))).toBe(true);
  });

  it('detects accounting mismatches, early accounts filings, and handles 600+ filings', () => {
    const parsed = validateAndParseJson({
      company: 'Audit Edge Corp',
      filings: [
        {
          id: 'E1',
          form: 'Accounts',
          filed: '2024-01-15',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 100,
          expenses: 60,
          profit: 10,
        },
        ...Array.from({ length: 600 }, (_, i) => ({
          id: `BULK-${i + 1}`,
          form: 'Annual return',
          filed: '2024-11-15',
          financial_year: '2023-24',
          shareholders: 3,
        })),
      ],
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const { cleanedData, auditLog } = auditCompanyFilings(parsed.data);
    expect(cleanedData.healthStats.totalRawFilings).toBe(601);
    expect(
      auditLog.some((l) => l.issue.includes('Accounts filed before financial year-end'))
    ).toBe(true);
    expect(
      auditLog.some((l) => l.issue.includes('Revenue − Expenses ≠ Profit mismatch'))
    ).toBe(true);
  });

  it('keeps Raw Units vs Unit Fix synchronized and never plots missing FY as zero', () => {
    const parsed = validateAndParseJson(sampleFilings);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const rawAudit = auditCompanyFilings(parsed.data, {
      applySuspectedUnitFix: false,
    });
    const fixedAudit = auditCompanyFilings(parsed.data, {
      applySuspectedUnitFix: true,
    });

    const raw2324 = rawAudit.cleanedData.financialYears.find((y) => y.fy === '2023-24');
    const fixed2324 = fixedAudit.cleanedData.financialYears.find((y) => y.fy === '2023-24');
    expect(raw2324?.revenueInr).toBe(891_000);
    expect(fixed2324?.revenueInr).toBe(89_100_000);

    // Missing FY 2020-21 must stay null (never 0) across chartSeries and story
    const fixedStory = buildCompanyStory(fixedAudit.cleanedData, fixedAudit.auditLog);
    const missingPt = fixedStory.chartSeries.find((p) => p.fy === '2020-21');
    expect(missingPt?.isMissing).toBe(true);
    expect(missingPt?.revenueInr).toBeNull();
    expect(missingPt?.profitInr).toBeNull();
    expect(missingPt?.marginPct).toBeNull();
    expect(missingPt?.yoyRevenuePct).toBeNull();

    // Cross-page consistency for latest FY 2024-25
    const latestChart = fixedStory.chartSeries[fixedStory.chartSeries.length - 1];
    const latestTimeline =
      fixedStory.timelineGroups[fixedStory.timelineGroups.length - 1];
    expect(fixedStory.snapshot.latestRevenueFormatted).toBe('₹11.25 Cr');
    expect(latestChart.revenueLakhs).toBe(1124.6);
    expect(latestTimeline.revenueFormatted).toBe('₹11.25 Cr');
  });

  it('handles zero revenue and negative profit safely without NaN/Infinity', () => {
    const parsed = validateAndParseJson({
      company: 'Zero Rev Co',
      filings: [
        {
          id: 'Z1',
          form: 'Accounts',
          filed: '2024-10-15',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 0,
          profit: -5.5,
        },
      ],
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const audit = auditCompanyFilings(parsed.data);
    const story = buildCompanyStory(audit.cleanedData, audit.auditLog);
    expect(story.chartSeries[0].marginPct).toBeNull();
    expect(story.chartSeries[0].isLoss).toBe(true);
    expect(story.snapshot.latestProfitFormatted).toBe('-₹5.50 L');
  });

  it('assigns accurate performanceTier labels and auditable Health Score breakdown', () => {
    const parsed = validateAndParseJson(sampleFilings);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const audit = auditCompanyFilings(parsed.data);
    const story = buildCompanyStory(audit.cleanedData, audit.auditLog);

    const fy1617 = story.timelineGroups.find((g) => g.groupKey === '2016-17');
    const fy1920 = story.timelineGroups.find((g) => g.groupKey === '2019-20');
    const fy2021 = story.timelineGroups.find((g) => g.groupKey === '2020-21');
    const fy2425 = story.timelineGroups.find((g) => g.groupKey === '2024-25');

    // Negative profit/margin/growth years must never be labeled Healthy Growth
    expect(fy1617?.performanceTier).toBe('Declining or Loss-Making');
    expect(fy1920?.performanceTier).toBe('Declining or Loss-Making');
    expect(fy2021?.performanceTier).toBeNull();
    expect(fy2425?.performanceTier).toBe('Healthy Growth');

    // Health Score breakdown must reconcile with healthScore
    const totalDeductions = audit.cleanedData.healthStats.healthBreakdown.reduce(
      (sum, item) => sum + item.points,
      0
    );
    expect(Math.max(0, 100 + totalDeductions)).toBe(
      audit.cleanedData.healthStats.healthScore
    );
  });
});
