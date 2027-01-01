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
});
