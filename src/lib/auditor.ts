import type { ParsedCompanyDataset, RawFiling } from './schema';

export type AuditSeverity = 'info' | 'warning' | 'error' | 'duplicate';

export type AuditCategory =
  | 'Duplicate'
  | 'Revision'
  | 'Unit Mismatch'
  | 'Date / Chronology'
  | 'Missing Data'
  | 'Accounting / Outlier'
  | 'Schema';

export interface AuditLogEntry {
  id: string;
  severity: AuditSeverity;
  category: AuditCategory;
  affectedRecord: string;
  financialYear: string | null;
  issue: string;
  plainTitle?: string;
  detail: string;
  rawDiff?: string;
  normalizedDiff?: string;
  relatedDate?: string;
  verificationStatus?: 'Needs CA Review' | 'Recommended Fix' | 'Auto-Standardized';
  isUnitFixable?: boolean;
}

export interface DirectorRecord {
  name: string;
  status: 'active' | 'resigned';
  appointedDate: string | null;
  resignedDate: string | null;
  source: string;
}

export interface FinancialYearRecord {
  fy: string;
  startYear: number;
  revenueInr: number | null;
  profitInr: number | null;
  expensesInr: number | null;
  originalUnit: string | null;
  reconciledUnit: string | null;
  accountsFilingId: string | null;
  accountsFiledDate: string | null;
  shareholders: number | null;
  annualReturnFilingId: string | null;
  annualReturnFiledDate: string | null;
  isMissingAccounts: boolean;
  isRevised: boolean;
  isUnitReconciled: boolean;
  status: 'verified' | 'reconciled' | 'flagged' | 'missing';
}

export interface CleanedFilingEvent {
  id: string;
  form: string;
  filedDate: string | null;
  rawFiledDate: string | null;
  financialYear: string | null;
  summary: string;
  status: 'verified' | 'reconciled' | 'flagged';
  raw: RawFiling;
}

export interface LoanRecord {
  lender: string;
  amountInr: number | null;
  registeredDate: string | null;
  registeredId: string | null;
  repaidDate: string | null;
  repaidId: string | null;
  hasChronologyAnomaly: boolean;
}

export interface ShareAllotmentRecord {
  id: string;
  filedDate: string | null;
  shares: number | null;
  raisedInr: number | null;
}

export interface HealthDeduction {
  id: string;
  label: string;
  points: number;
}

export interface DataHealthStats {
  totalRawFilings: number;
  verifiedCount: number;
  flaggedCount: number;
  invalidCount: number;
  missingFyCount: number;
  healthScore: number;
  healthBreakdown: HealthDeduction[];
}

export interface CleanedCompanyData {
  companyName: string;
  note?: string;
  incorporationDate: string | null;
  initialCapitalInr: number | null;
  directors: DirectorRecord[];
  currentDirectors: string[];
  financialYears: FinancialYearRecord[];
  events: CleanedFilingEvent[];
  loans: LoanRecord[];
  shareAllotments: ShareAllotmentRecord[];
  healthStats: DataHealthStats;
}

export interface AuditResult {
  cleanedData: CleanedCompanyData;
  auditLog: AuditLogEntry[];
}

interface NormalizedDateResult {
  iso: string | null;
  wasReformatted: boolean;
  isInvalid: boolean;
  original: string | null;
}

function normalizeDate(raw: string | null | undefined): NormalizedDateResult {
  if (!raw || typeof raw !== 'string' || !raw.trim()) {
    return { iso: null, wasReformatted: false, isInvalid: true, original: raw ?? null };
  }
  const trimmed = raw.trim();

  // ISO YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    if (isValidCalendarDate(Number(y), Number(m), Number(d))) {
      return { iso: `${y}-${m}-${d}`, wasReformatted: false, isInvalid: false, original: trimmed };
    }
    return { iso: null, wasReformatted: false, isInvalid: true, original: trimmed };
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    if (isValidCalendarDate(Number(y), Number(m), Number(d))) {
      return { iso: `${y}-${m}-${d}`, wasReformatted: true, isInvalid: false, original: trimmed };
    }
    return { iso: null, wasReformatted: false, isInvalid: true, original: trimmed };
  }

  return { iso: null, wasReformatted: false, isInvalid: true, original: trimmed };
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function parseFy(rawFy: string | null | undefined): { fy: string; startYear: number } | null {
  if (!rawFy || typeof rawFy !== 'string') return null;
  const trimmed = rawFy.trim();
  const match = /^(\d{4})-(\d{2}|\d{4})$/.exec(trimmed);
  if (!match) return null;
  const startYear = Number(match[1]);
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return { fy: `${startYear}-${endShort}`, startYear };
}

function getFyEndDate(startYear: number): string {
  return `${startYear + 1}-03-31`;
}

function daysBetween(isoA: string, isoB: string): number {
  const a = Date.parse(`${isoA}T00:00:00Z`);
  const b = Date.parse(`${isoB}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

function getUnitMultiplier(unit: string | null | undefined): {
  multiplier: number;
  normalizedUnit: string;
  isUnknown: boolean;
} {
  if (!unit || typeof unit !== 'string') {
    return { multiplier: 1, normalizedUnit: 'rupees', isUnknown: true };
  }
  const u = unit.trim().toLowerCase();
  if (u === 'rupees' || u === 'inr' || u === 'rs' || u === 'rs.') {
    return { multiplier: 1, normalizedUnit: 'rupees', isUnknown: false };
  }
  if (u === 'lakhs' || u === 'lakh' || u === 'lac' || u === 'lacs') {
    return { multiplier: 100_000, normalizedUnit: 'lakhs', isUnknown: false };
  }
  if (u === 'crores' || u === 'crore' || u === 'cr') {
    return { multiplier: 10_000_000, normalizedUnit: 'crores', isUnknown: false };
  }
  return { multiplier: 1, normalizedUnit: u, isUnknown: true };
}

function formatInrShort(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return 'N/A';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10_000_000) {
    return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${(abs / 100_000).toFixed(2)} L`;
  }
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

export interface AuditOptions {
  applySuspectedUnitFix?: boolean;
}

/**
 * Deterministic Data Quality & Reconciliation Engine.
 * Inspects raw MCA-style JSON filings, detects hidden anomalies without
 * silently dropping bad records, and produces both cleanedData and auditLog.
 */
export function auditCompanyFilings(
  dataset: ParsedCompanyDataset,
  options: AuditOptions = {}
): AuditResult {
  const applySuspectedUnitFix = options.applySuspectedUnitFix ?? true;
  const auditLog: AuditLogEntry[] = [];
  let logSeq = 1;
  const pushLog = (entry: Omit<AuditLogEntry, 'id'>) => {
    auditLog.push({ id: `AUD-${String(logSeq++).padStart(3, '0')}`, ...entry });
  };

  for (const warn of dataset.schemaWarnings) {
    pushLog({
      severity: 'warning',
      category: 'Schema',
      affectedRecord: 'Dataset',
      financialYear: null,
      issue: 'Schema normalization applied',
      detail: warn,
    });
  }

  // Step 1: Normalize dates & detect exact/near-duplicate filings
  interface WorkingFiling {
    raw: RawFiling;
    index: number;
    id: string;
    form: string;
    filedIso: string | null;
    rawFiled: string | null;
    fyParsed: { fy: string; startYear: number } | null;
    status: 'verified' | 'reconciled' | 'flagged';
  }

  const working: WorkingFiling[] = [];
  const seenSignatures = new Map<string, WorkingFiling>();
  let duplicateCount = 0;

  for (let i = 0; i < dataset.filings.length; i++) {
    const raw = dataset.filings[i];
    const id = raw.id?.trim() || `ROW-${i + 1}`;
    const form = raw.form?.trim() || 'Unknown';
    const dateRes = normalizeDate(raw.filed);
    const fyParsed = parseFy(raw.financial_year);

    if (dateRes.isInvalid) {
      pushLog({
        severity: 'error',
        category: 'Date / Chronology',
        affectedRecord: `${id} (${form})`,
        financialYear: fyParsed?.fy ?? null,
        issue: 'Missing or unparseable filing date',
        detail: `Raw filed date "${dateRes.original ?? 'null'}" could not be parsed as a valid calendar date. Preserved in timeline without date sorting.`,
      });
    } else if (dateRes.wasReformatted) {
      pushLog({
        severity: 'warning',
        category: 'Date / Chronology',
        affectedRecord: `${id} (${form})`,
        financialYear: fyParsed?.fy ?? null,
        issue: 'Non-ISO date format normalized',
        plainTitle: `Incorrect date format auto-corrected (standardized to ${dateRes.iso})`,
        detail: `The filing date "${dateRes.original}" used a DD/MM/YYYY format instead of standard YYYY-MM-DD. We automatically standardized it to ${dateRes.iso}.`,
        rawDiff: `filed: "${dateRes.original}"`,
        normalizedDiff: `filed: "${dateRes.iso}"`,
        relatedDate: dateRes.iso ?? undefined,
        verificationStatus: 'Auto-Standardized',
      });
    }

    // Signature for duplicate detection: same ID + form + normalized date + FY
    const sig = `${id}|${form.toLowerCase()}|${dateRes.iso ?? ''}|${fyParsed?.fy ?? ''}`;
    const valueSig = JSON.stringify({
      revenue: raw.revenue ?? null,
      profit: raw.profit ?? null,
      expenses: raw.expenses ?? null,
      unit: raw.unit ?? null,
      amount_inr: raw.amount_inr ?? null,
      raised_inr: raw.raised_inr ?? null,
      shareholders: raw.shareholders ?? null,
      name: raw.name ?? null,
    });
    const existing = seenSignatures.get(sig);
    if (existing) {
      const existingValueSig = JSON.stringify({
        revenue: existing.raw.revenue ?? null,
        profit: existing.raw.profit ?? null,
        expenses: existing.raw.expenses ?? null,
        unit: existing.raw.unit ?? null,
        amount_inr: existing.raw.amount_inr ?? null,
        raised_inr: existing.raw.raised_inr ?? null,
        shareholders: existing.raw.shareholders ?? null,
        name: existing.raw.name ?? null,
      });

      if (valueSig === existingValueSig) {
        duplicateCount++;
        // Prefer the record that originally had ISO format if one was reformatted
        if (!dateRes.wasReformatted && existing.status === 'reconciled') {
          existing.raw = raw;
          existing.status = 'reconciled';
        } else {
          existing.status = 'reconciled';
        }
        pushLog({
          severity: 'duplicate',
          category: 'Duplicate',
          affectedRecord: `${id} (${form})`,
          financialYear: fyParsed?.fy ?? null,
          issue: `Duplicate filing removed (${id})`,
          plainTitle: `Duplicate copy of ${form} (${id}) merged cleanly`,
          detail: `Filing ${id} (${form}${fyParsed ? `, FY ${fyParsed.fy}` : ''}) appeared twice with identical numbers. We kept one clean copy so it isn't counted twice.`,
          rawDiff: `2 identical records (${existing.rawFiled} & ${dateRes.original})`,
          normalizedDiff: `1 canonical record kept`,
          relatedDate: dateRes.iso ?? undefined,
          verificationStatus: 'Auto-Standardized',
        });
        continue;
      }

      // Same ID/form/date/FY but conflicting figures — keep both and flag
      existing.status = 'flagged';
      pushLog({
        severity: 'error',
        category: 'Accounting / Outlier',
        affectedRecord: `${id} (${form})`,
        financialYear: fyParsed?.fy ?? null,
        issue: `Conflicting figures for same filing ID (${id})`,
        detail: `Filing ${id} (${form}${fyParsed ? `, FY ${fyParsed.fy}` : ''}) appeared multiple times with different figures. Both records were retained and flagged for manual review.`,
      });
    }

    const item: WorkingFiling = {
      raw,
      index: i,
      id,
      form,
      filedIso: dateRes.iso,
      rawFiled: dateRes.original,
      fyParsed,
      status: dateRes.isInvalid ? 'flagged' : dateRes.wasReformatted ? 'reconciled' : 'verified',
    };
    seenSignatures.set(sig, item);
    working.push(item);
  }

  // Check if raw filings were out of chronological order
  let outOfOrderFound = false;
  for (let i = 1; i < working.length; i++) {
    const prev = working[i - 1].filedIso;
    const curr = working[i].filedIso;
    if (prev && curr && curr < prev) {
      outOfOrderFound = true;
      break;
    }
  }
  if (outOfOrderFound) {
    pushLog({
      severity: 'info',
      category: 'Date / Chronology',
      affectedRecord: 'Filings Array',
      financialYear: null,
      issue: 'Chronological order restored',
      detail:
        'Raw filings array was not sorted by filing date (e.g., later-dated filings appeared before earlier ones). Sorted all events chronologically.',
    });
  }

  // Sort working filings chronologically by filedIso (nulls at end, stable by original index)
  working.sort((a, b) => {
    if (a.filedIso && b.filedIso) {
      if (a.filedIso !== b.filedIso) return a.filedIso.localeCompare(b.filedIso);
    } else if (a.filedIso && !b.filedIso) {
      return -1;
    } else if (!a.filedIso && b.filedIso) {
      return 1;
    }
    return a.index - b.index;
  });

  // Step 2: Process Incorporation, Directors, Loans, Share Allotments
  let incorporationDate: string | null = null;
  let initialCapitalInr: number | null = null;
  const directorMap = new Map<string, DirectorRecord>();
  const loanMap = new Map<string, LoanRecord>();
  const shareAllotments: ShareAllotmentRecord[] = [];

  for (const item of working) {
    const formLower = item.form.toLowerCase();

    if (formLower === 'incorporation') {
      incorporationDate = item.filedIso;
      initialCapitalInr = typeof item.raw.capital_inr === 'number' ? item.raw.capital_inr : null;
      const dirs = Array.isArray(item.raw.directors) ? item.raw.directors : [];
      for (const name of dirs) {
        const cleanName = name.trim();
        if (!cleanName) continue;
        directorMap.set(cleanName.toLowerCase(), {
          name: cleanName,
          status: 'active',
          appointedDate: item.filedIso,
          resignedDate: null,
          source: item.id,
        });
      }
    } else if (formLower === 'director joined') {
      const name = item.raw.name?.trim();
      if (!name) {
        item.status = 'flagged';
        pushLog({
          severity: 'warning',
          category: 'Missing Data',
          affectedRecord: `${item.id} (Director joined)`,
          financialYear: null,
          issue: 'Missing director name',
          detail: `Director appointment filing ${item.id} has no "name" field.`,
        });
      } else {
        const key = name.toLowerCase();
        const existing = directorMap.get(key);
        if (existing && existing.status === 'active') {
          pushLog({
            severity: 'warning',
            category: 'Date / Chronology',
            affectedRecord: `${item.id} (${name})`,
            financialYear: null,
            issue: 'Director already active',
            detail: `${name} was recorded as joining on ${item.filedIso ?? 'unknown date'}, but was already active.`,
          });
        }
        directorMap.set(key, {
          name,
          status: 'active',
          appointedDate: item.filedIso,
          resignedDate: null,
          source: item.id,
        });
      }
    } else if (formLower === 'director left') {
      const name = item.raw.name?.trim();
      if (!name) {
        item.status = 'flagged';
        pushLog({
          severity: 'warning',
          category: 'Missing Data',
          affectedRecord: `${item.id} (Director left)`,
          financialYear: null,
          issue: 'Missing director name',
          detail: `Director resignation filing ${item.id} has no "name" field.`,
        });
      } else {
        const key = name.toLowerCase();
        const existing = directorMap.get(key);
        if (!existing) {
          item.status = 'flagged';
          pushLog({
            severity: 'error',
            category: 'Date / Chronology',
            affectedRecord: `${item.id} (${name})`,
            financialYear: null,
            issue: 'Resignation without prior appointment',
            detail: `${name} has a resignation filing (${item.id}) on ${item.filedIso ?? 'unknown date'} with no prior Incorporation or appointment record.`,
          });
          directorMap.set(key, {
            name,
            status: 'resigned',
            appointedDate: null,
            resignedDate: item.filedIso,
            source: item.id,
          });
        } else {
          if (
            existing.appointedDate &&
            item.filedIso &&
            item.filedIso < existing.appointedDate
          ) {
            item.status = 'flagged';
            pushLog({
              severity: 'error',
              category: 'Date / Chronology',
              affectedRecord: `${item.id} (${name})`,
              financialYear: null,
              issue: 'Director resignation before appointment',
              detail: `${name} resignation (${item.filedIso}) predates appointment (${existing.appointedDate}).`,
            });
          }
          existing.status = 'resigned';
          existing.resignedDate = item.filedIso;
        }
      }
    } else if (formLower === 'share allotment') {
      shareAllotments.push({
        id: item.id,
        filedDate: item.filedIso,
        shares: typeof item.raw.shares === 'number' ? item.raw.shares : null,
        raisedInr: typeof item.raw.raised_inr === 'number' ? item.raw.raised_inr : null,
      });
    } else if (formLower === 'loan registered' || formLower === 'loan repaid') {
      const lender = item.raw.lender?.trim() || 'Unspecified Lender';
      const amount = typeof item.raw.amount_inr === 'number' ? item.raw.amount_inr : null;
      const key = `${lender.toLowerCase()}|${amount ?? ''}`;
      const existing = loanMap.get(key) ?? {
        lender,
        amountInr: amount,
        registeredDate: null,
        registeredId: null,
        repaidDate: null,
        repaidId: null,
        hasChronologyAnomaly: false,
      };

      if (formLower === 'loan registered') {
        existing.registeredDate = item.filedIso;
        existing.registeredId = item.id;
      } else {
        existing.repaidDate = item.filedIso;
        existing.repaidId = item.id;
      }
      loanMap.set(key, existing);
    }
  }

  // Validate loan chronology (repaid before registered)
  const loans = Array.from(loanMap.values());
  for (const loan of loans) {
    if (loan.registeredDate && loan.repaidDate && loan.repaidDate < loan.registeredDate) {
      loan.hasChronologyAnomaly = true;
      for (const item of working) {
        if (item.id === loan.repaidId || item.id === loan.registeredId) {
          item.status = 'flagged';
        }
      }
      pushLog({
        severity: 'error',
        category: 'Date / Chronology',
        affectedRecord: `${loan.repaidId ?? 'Loan'} vs ${loan.registeredId ?? 'Loan'}`,
        financialYear: null,
        issue: 'Loan repaid before registration date',
        plainTitle: `Discrepancy: Loan shown as repaid before it was registered (Needs review)`,
        detail: `The loan from ${loan.lender} (${formatInrShort(loan.amountInr)}) shows a repayment date of ${loan.repaidDate} (${loan.repaidId}), which is ${daysBetween(loan.repaidDate, loan.registeredDate)} days earlier than its registration date ${loan.registeredDate} (${loan.registeredId}).`,
        rawDiff: `Repaid ${loan.repaidDate} < Registered ${loan.registeredDate}`,
        normalizedDiff: `Flagged for CA / legal date verification`,
        relatedDate: `${loan.registeredDate} / ${loan.repaidDate}`,
        verificationStatus: 'Needs CA Review',
      });
    }
  }

  // Step 3: Process Accounts & Annual Returns by Financial Year
  const accountsByFy = new Map<string, WorkingFiling[]>();
  const annualReturnsByFy = new Map<string, WorkingFiling[]>();
  const allStartYears: number[] = [];

  for (const item of working) {
    const formLower = item.form.toLowerCase();
    if (formLower === 'accounts') {
      if (!item.fyParsed) {
        item.status = 'flagged';
        pushLog({
          severity: 'error',
          category: 'Missing Data',
          affectedRecord: `${item.id} (Accounts)`,
          financialYear: null,
          issue: 'Accounts filing missing financial year',
          detail: `Accounts filing ${item.id} has no valid financial_year and could not be mapped to a fiscal year.`,
        });
        continue;
      }
      allStartYears.push(item.fyParsed.startYear);
      const list = accountsByFy.get(item.fyParsed.fy) ?? [];
      list.push(item);
      accountsByFy.set(item.fyParsed.fy, list);
    } else if (formLower === 'annual return') {
      if (!item.fyParsed) {
        item.status = 'flagged';
        pushLog({
          severity: 'warning',
          category: 'Missing Data',
          affectedRecord: `${item.id} (Annual return)`,
          financialYear: null,
          issue: 'Annual return missing financial year',
          detail: `Annual return ${item.id} has no valid financial_year.`,
        });
        continue;
      }
      allStartYears.push(item.fyParsed.startYear);
      const list = annualReturnsByFy.get(item.fyParsed.fy) ?? [];
      list.push(item);
      annualReturnsByFy.set(item.fyParsed.fy, list);
    }
  }

  const financialYears: FinancialYearRecord[] = [];
  const mixedUnitsUsed = new Set<string>();

  if (allStartYears.length > 0) {
    const minYear = Math.min(...allStartYears);
    const maxYear = Math.max(...allStartYears);

    for (let yr = minYear; yr <= maxYear; yr++) {
      const endShort = String((yr + 1) % 100).padStart(2, '0');
      const fy = `${yr}-${endShort}`;
      const fyEndDate = getFyEndDate(yr);

      const accList = accountsByFy.get(fy) ?? [];
      const arList = annualReturnsByFy.get(fy) ?? [];

      let chosenAr: WorkingFiling | null = null;
      if (arList.length > 0) {
        chosenAr = arList[arList.length - 1];
        if (arList.length > 1) {
          chosenAr.status = 'reconciled';
          pushLog({
            severity: 'warning',
            category: 'Revision',
            affectedRecord: `${chosenAr.id} (FY ${fy})`,
            financialYear: fy,
            issue: `Multiple Annual Returns for FY ${fy}`,
            detail: `Found ${arList.length} Annual Return filings for FY ${fy}. Used the latest filing (${chosenAr.id}).`,
          });
        }
      }

      if (accList.length === 0) {
        pushLog({
          severity: 'error',
          category: 'Missing Data',
          affectedRecord: `FY ${fy}`,
          financialYear: fy,
          issue: `Missing Accounts filing for FY ${fy}`,
          plainTitle: `Missing financial statement for FY ${fy} (Action needed)`,
          detail: `No Accounts filing was found on record for FY ${fy}. This creates a gap in the company's multi-year financial story.`,
          rawDiff: `FY ${fy} Accounts: Not found`,
          normalizedDiff: `Marked as Missing Filing gap`,
          verificationStatus: 'Needs CA Review',
        });

        financialYears.push({
          fy,
          startYear: yr,
          revenueInr: null,
          profitInr: null,
          expensesInr: null,
          originalUnit: null,
          reconciledUnit: null,
          accountsFilingId: null,
          accountsFiledDate: null,
          shareholders:
            typeof chosenAr?.raw.shareholders === 'number' ? chosenAr.raw.shareholders : null,
          annualReturnFilingId: chosenAr?.id ?? null,
          annualReturnFiledDate: chosenAr?.filedIso ?? null,
          isMissingAccounts: true,
          isRevised: false,
          isUnitReconciled: false,
          status: 'missing',
        });
        continue;
      }

      // Handle Revised / Amended Accounts
      let chosenAcc = accList[accList.length - 1];
      let isRevised = false;
      if (accList.length > 1) {
        isRevised = true;
        const revisedExplicit = accList.find((x) =>
          x.raw.note?.toLowerCase().includes('revised')
        );
        chosenAcc = revisedExplicit ?? accList[accList.length - 1];
        const original = accList.find((x) => x !== chosenAcc) ?? accList[0];

        const origUnit = getUnitMultiplier(original.raw.unit);
        const revUnit = getUnitMultiplier(chosenAcc.raw.unit);
        const origRev =
          typeof original.raw.revenue === 'number'
            ? original.raw.revenue * origUnit.multiplier
            : null;
        const newRev =
          typeof chosenAcc.raw.revenue === 'number'
            ? chosenAcc.raw.revenue * revUnit.multiplier
            : null;

        original.status = 'reconciled';
        chosenAcc.status = 'reconciled';

        pushLog({
          severity: 'warning',
          category: 'Revision',
          affectedRecord: `${original.id} → ${chosenAcc.id}`,
          financialYear: fy,
          issue: `Revised Accounts superseded original (FY ${fy})`,
          plainTitle: `Updated numbers used: Revised FY ${fy} filing replaced original`,
          detail: `Original filing ${original.id} (Revenue ${formatInrShort(origRev)}) was replaced by revised filing ${chosenAcc.id} (Revenue ${formatInrShort(newRev)}).`,
          rawDiff: `${original.id}: Revenue ${formatInrShort(origRev)}`,
          normalizedDiff: `${chosenAcc.id} (Revised): Revenue ${formatInrShort(newRev)}`,
          relatedDate: chosenAcc.filedIso ?? undefined,
          verificationStatus: 'Auto-Standardized',
        });
      }

      // Date vs FY-end checks
      if (chosenAcc.filedIso) {
        if (chosenAcc.filedIso < fyEndDate) {
          chosenAcc.status = 'flagged';
          pushLog({
            severity: 'error',
            category: 'Date / Chronology',
            affectedRecord: `${chosenAcc.id} (FY ${fy})`,
            financialYear: fy,
            issue: 'Accounts filed before financial year-end',
            detail: `Filing ${chosenAcc.id} for FY ${fy} is dated ${chosenAcc.filedIso}, which is before the fiscal year-end (${fyEndDate}).`,
          });
        } else {
          const delayDays = daysBetween(fyEndDate, chosenAcc.filedIso);
          if (delayDays > 270) {
            if (chosenAcc.status === 'verified') chosenAcc.status = 'reconciled';
            pushLog({
              severity: 'info',
              category: 'Date / Chronology',
              affectedRecord: `${chosenAcc.id} (FY ${fy})`,
              financialYear: fy,
              issue: `Delayed Accounts filing (${delayDays} days post-FY)`,
              detail: `FY ${fy} Accounts (${chosenAcc.id}) were filed on ${chosenAcc.filedIso}, ${delayDays} days after FY-end (${fyEndDate}).`,
            });
          }
        }
      }

      // Unit normalization & null checks
      const unitInfo = getUnitMultiplier(chosenAcc.raw.unit);
      mixedUnitsUsed.add(unitInfo.normalizedUnit);

      if (unitInfo.isUnknown) {
        chosenAcc.status = 'flagged';
        pushLog({
          severity: 'warning',
          category: 'Unit Mismatch',
          affectedRecord: `${chosenAcc.id} (FY ${fy})`,
          financialYear: fy,
          issue: 'Missing or unrecognized currency unit',
          detail: `Unit "${chosenAcc.raw.unit ?? 'missing'}" on ${chosenAcc.id} was treated as absolute Rupees (INR).`,
        });
      }

      const rawRev = typeof chosenAcc.raw.revenue === 'number' ? chosenAcc.raw.revenue : null;
      const rawProf = typeof chosenAcc.raw.profit === 'number' ? chosenAcc.raw.profit : null;
      const rawExp = typeof chosenAcc.raw.expenses === 'number' ? chosenAcc.raw.expenses : null;

      if (rawRev === null || rawProf === null) {
        chosenAcc.status = 'flagged';
        pushLog({
          severity: 'error',
          category: 'Missing Data',
          affectedRecord: `${chosenAcc.id} (FY ${fy})`,
          financialYear: fy,
          issue: 'Null financial figure in Accounts',
          detail: `FY ${fy} (${chosenAcc.id}) has missing ${rawRev === null ? 'revenue' : 'profit'} data.`,
        });
      }

      const toInr = (val: number | null) =>
        val !== null ? Math.round(val * unitInfo.multiplier * 100) / 100 : null;
      const revenueInr = toInr(rawRev);
      const profitInr = toInr(rawProf);
      const expensesInr = toInr(rawExp);

      // Optional accounting consistency check (if expenses provided)
      if (revenueInr !== null && expensesInr !== null && profitInr !== null) {
        const expectedProfit = revenueInr - expensesInr;
        const diff = Math.abs(expectedProfit - profitInr);
        if (diff > Math.max(1000, Math.abs(revenueInr) * 0.01)) {
          chosenAcc.status = 'flagged';
          pushLog({
            severity: 'error',
            category: 'Accounting / Outlier',
            affectedRecord: `${chosenAcc.id} (FY ${fy})`,
            financialYear: fy,
            issue: 'Revenue − Expenses ≠ Profit mismatch',
            detail: `Reported profit (${formatInrShort(profitInr)}) does not match Revenue minus Expenses (${formatInrShort(expectedProfit)}).`,
          });
        }
      }

      if (revenueInr !== null && profitInr !== null && revenueInr > 0 && profitInr > revenueInr) {
        chosenAcc.status = 'flagged';
        pushLog({
          severity: 'warning',
          category: 'Accounting / Outlier',
          affectedRecord: `${chosenAcc.id} (FY ${fy})`,
          financialYear: fy,
          issue: 'Net profit exceeds total revenue',
          detail: `FY ${fy} (${chosenAcc.id}) reports profit (${formatInrShort(profitInr)}) greater than revenue (${formatInrShort(revenueInr)}).`,
        });
      }

      financialYears.push({
        fy,
        startYear: yr,
        revenueInr,
        profitInr,
        expensesInr,
        originalUnit: unitInfo.normalizedUnit,
        reconciledUnit: unitInfo.normalizedUnit,
        accountsFilingId: chosenAcc.id,
        accountsFiledDate: chosenAcc.filedIso,
        shareholders:
          typeof chosenAr?.raw.shareholders === 'number' ? chosenAr.raw.shareholders : null,
        annualReturnFilingId: chosenAr?.id ?? null,
        annualReturnFiledDate: chosenAr?.filedIso ?? null,
        isMissingAccounts: false,
        isRevised,
        isUnitReconciled: false,
        status:
          chosenAcc.status === 'flagged'
            ? 'flagged'
            : isRevised || chosenAcc.status === 'reconciled'
              ? 'reconciled'
              : 'verified',
      });
    }
  }

  if (mixedUnitsUsed.size > 1) {
    pushLog({
      severity: 'info',
      category: 'Unit Mismatch',
      affectedRecord: 'Accounts Filings',
      financialYear: null,
      issue: `Mixed currency units normalized (${Array.from(mixedUnitsUsed).join(', ')})`,
      detail: `Filings reported figures in ${Array.from(mixedUnitsUsed).join(', ')}. All monetary values were normalized to a common INR scale for accurate comparison.`,
    });
  }

  // Step 4: Order-of-magnitude Unit Mislabel Detection (e.g. Lakhs vs Crores in S1239)
  for (let i = 1; i < financialYears.length - 1; i++) {
    const curr = financialYears[i];
    if (
      curr.isMissingAccounts ||
      curr.revenueInr === null ||
      curr.revenueInr <= 0 ||
      curr.originalUnit !== 'lakhs'
    ) {
      continue;
    }

    // Find nearest non-missing neighbors
    const prev = [...financialYears.slice(0, i)]
      .reverse()
      .find((y) => !y.isMissingAccounts && y.revenueInr !== null && y.revenueInr > 0);
    const next = financialYears
      .slice(i + 1)
      .find((y) => !y.isMissingAccounts && y.revenueInr !== null && y.revenueInr > 0);

    if (!prev?.revenueInr || !next?.revenueInr) continue;

    const ratioToPrev = curr.revenueInr / prev.revenueInr;
    const ratioToNext = curr.revenueInr / next.revenueInr;
    const scaledIfCrores = curr.revenueInr * 100;
    const scaledRatioPrev = scaledIfCrores / prev.revenueInr;
    const scaledRatioNext = scaledIfCrores / next.revenueInr;

    if (
      ratioToPrev < 0.05 &&
      ratioToNext < 0.05 &&
      scaledRatioPrev >= 0.25 &&
      scaledRatioPrev <= 4 &&
      scaledRatioNext >= 0.25 &&
      scaledRatioNext <= 4
    ) {
      const rawRevDisplay = formatInrShort(curr.revenueInr);
      const suspectedScaledRev = formatInrShort(scaledIfCrores);
      if (applySuspectedUnitFix) {
        curr.revenueInr = scaledIfCrores;
        if (curr.profitInr !== null) {
          curr.profitInr = Math.round(curr.profitInr * 100 * 100) / 100;
        }
        if (curr.expensesInr !== null) {
          curr.expensesInr = Math.round(curr.expensesInr * 100 * 100) / 100;
        }
        curr.reconciledUnit = 'crores';
        curr.isUnitReconciled = true;
      } else {
        curr.isUnitReconciled = true;
      }
      curr.status = 'flagged';

      const accEvent = working.find((w) => w.id === curr.accountsFilingId);
      if (accEvent) accEvent.status = 'flagged';

      pushLog({
        severity: 'error',
        category: 'Unit Mismatch',
        affectedRecord: `${curr.accountsFilingId ?? 'Accounts'} (FY ${curr.fy})`,
        financialYear: curr.fy,
        issue: `Probable unit mislabel: "lakhs" vs "crores" (FY ${curr.fy})`,
        plainTitle: `Suspected unit typo in FY ${curr.fy}: "Lakhs" appears to be "Crores"`,
        detail: `Filing ${curr.accountsFilingId} lists revenue as ${rawRevDisplay} ("lakhs"), an unlikely 98%+ drop between FY ${prev.fy} (${formatInrShort(prev.revenueInr)}) and FY ${next.fy} (${formatInrShort(next.revenueInr)}). ${
          applySuspectedUnitFix
            ? `Auto-adjusted to Crores (${suspectedScaledRev}) for an accurate trend.`
            : `Showing raw Lakhs value (${rawRevDisplay}). Click "Fix Now" to preview ${suspectedScaledRev}.`
        }`,
        rawDiff: `unit: "lakhs", revenue: ${rawRevDisplay}`,
        normalizedDiff: applySuspectedUnitFix
          ? `unit: "crores", revenue: ${suspectedScaledRev}`
          : `Unadjusted (raw): ${rawRevDisplay} [suspected ${suspectedScaledRev}]`,
        relatedDate: curr.accountsFiledDate ?? undefined,
        verificationStatus: 'Recommended Fix',
        isUnitFixable: true,
      });
    }
  }

  // Step 5: Build Timeline Events
  const events: CleanedFilingEvent[] = working.map((w) => ({
    id: w.id,
    form: w.form,
    filedDate: w.filedIso,
    rawFiledDate: w.rawFiled,
    financialYear: w.fyParsed?.fy ?? null,
    summary: buildEventSummary(w.raw, w.form),
    status: w.status,
    raw: w.raw,
  }));

  // Step 6: Compute Data Health Stats (raw filing counts sum to totalRawFilings)
  const verifiedCount = working.filter((w) => w.status === 'verified').length;
  const flaggedCount = working.filter((w) => w.status === 'reconciled').length;
  const errorEventsCount = working.filter((w) => w.status === 'flagged').length;
  const missingFyCount = financialYears.filter((y) => y.isMissingAccounts).length;
  const invalidCount = duplicateCount + errorEventsCount;

  const totalRawFilings = dataset.filings.length;
  const healthBreakdown: HealthDeduction[] = [];
  let totalDeductions = 0;

  for (const log of auditLog) {
    const pts =
      log.severity === 'error'
        ? 10
        : log.severity === 'warning' || log.severity === 'duplicate'
          ? 4
          : 0;
    if (pts > 0) {
      totalDeductions += pts;
      healthBreakdown.push({
        id: log.id,
        label: log.plainTitle ?? log.issue,
        points: -pts,
      });
    }
  }

  const rawScore = 100 - totalDeductions;
  const healthScore = Math.max(0, Math.min(100, rawScore));

  const directors = Array.from(directorMap.values());
  const currentDirectors = directors
    .filter((d) => d.status === 'active')
    .map((d) => d.name);

  return {
    cleanedData: {
      companyName: dataset.company,
      note: dataset.note,
      incorporationDate,
      initialCapitalInr,
      directors,
      currentDirectors,
      financialYears,
      events,
      loans,
      shareAllotments,
      healthStats: {
        totalRawFilings,
        verifiedCount,
        flaggedCount,
        invalidCount,
        missingFyCount,
        healthScore,
        healthBreakdown,
      },
    },
    auditLog,
  };
}

function buildEventSummary(raw: RawFiling, form: string): string {
  const f = form.toLowerCase();
  if (f === 'incorporation') {
    const dirs = Array.isArray(raw.directors) ? raw.directors.join(', ') : 'N/A';
    const cap = typeof raw.capital_inr === 'number' ? formatInrShort(raw.capital_inr) : 'N/A';
    return `Incorporated with initial capital ${cap}; founding directors: ${dirs}.`;
  }
  if (f === 'accounts') {
    const unit = getUnitMultiplier(raw.unit);
    const rev =
      typeof raw.revenue === 'number' ? formatInrShort(raw.revenue * unit.multiplier) : 'N/A';
    const prof =
      typeof raw.profit === 'number' ? formatInrShort(raw.profit * unit.multiplier) : 'N/A';
    const note = raw.note ? ` (${raw.note})` : '';
    return `Financials${note}: Revenue ${rev}, Net Profit ${prof} (raw unit: ${raw.unit ?? 'unspecified'}).`;
  }
  if (f === 'annual return') {
    return `Annual return filed with ${raw.shareholders ?? 'N/A'} shareholders.`;
  }
  if (f === 'share allotment') {
    const shares = typeof raw.shares === 'number' ? raw.shares.toLocaleString('en-IN') : 'N/A';
    const raised = typeof raw.raised_inr === 'number' ? formatInrShort(raw.raised_inr) : 'N/A';
    return `Allotted ${shares} shares, raising ${raised}.`;
  }
  if (f === 'loan registered') {
    const amt = typeof raw.amount_inr === 'number' ? formatInrShort(raw.amount_inr) : 'N/A';
    return `Registered charge/loan of ${amt} from ${raw.lender ?? 'lender'}.`;
  }
  if (f === 'loan repaid') {
    const amt = typeof raw.amount_inr === 'number' ? formatInrShort(raw.amount_inr) : 'N/A';
    return `Repaid loan of ${amt} to ${raw.lender ?? 'lender'}.`;
  }
  if (f === 'director joined') {
    return `${raw.name ?? 'Director'} appointed to the Board.`;
  }
  if (f === 'director left') {
    return `${raw.name ?? 'Director'} resigned from the Board.`;
  }
  return `Filed ${form}.`;
}
