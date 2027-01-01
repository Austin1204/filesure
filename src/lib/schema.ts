import { z } from 'zod';

const optionalNumber = z
  .union([
    z.number(),
    z.string().transform((val, ctx) => {
      const cleaned = val.replace(/,/g, '').trim();
      if (!cleaned) return null;
      const num = Number(cleaned);
      if (!Number.isFinite(num)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Invalid numeric string "${val}"`,
        });
        return z.NEVER;
      }
      return num;
    }),
  ])
  .nullable()
  .optional();

/**
 * Permissive per-filing schema so individual data anomalies (nulls, mixed date
 * formats, missing units, stringified numbers) are preserved for the
 * deterministic auditor rather than silently dropped at parse time.
 */
export const RawFilingSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String).optional(),
    form: z.string().optional(),
    filed: z.string().nullable().optional(),
    financial_year: z.string().nullable().optional(),
    note: z.string().optional(),

    // Incorporation
    directors: z.array(z.string()).optional(),
    capital_inr: optionalNumber,

    // Accounts
    unit: z.string().nullable().optional(),
    revenue: optionalNumber,
    expenses: optionalNumber,
    profit: optionalNumber,

    // Annual return
    shareholders: optionalNumber,

    // Share allotment
    shares: optionalNumber,
    raised_inr: optionalNumber,

    // Loan registered / repaid
    lender: z.string().nullable().optional(),
    amount_inr: optionalNumber,

    // Director joined / left
    name: z.string().nullable().optional(),
  })
  .passthrough();

export const CompanyFilingsEnvelopeSchema = z.object({
  note: z.string().optional(),
  company: z
    .string({
      required_error: 'Missing "company" name field at the top level.',
      invalid_type_error: '"company" must be a text string.',
    })
    .trim()
    .min(1, 'The "company" name cannot be empty.'),
  filings: z
    .array(z.unknown(), {
      required_error: 'Missing "filings" array at the top level.',
      invalid_type_error: '"filings" must be a JSON array of filing objects.',
    })
    .min(1, 'The "filings" array is empty. At least one filing record is required.'),
});

export type RawFiling = z.infer<typeof RawFilingSchema>;

export interface ParsedCompanyDataset {
  company: string;
  note?: string;
  filings: RawFiling[];
  schemaWarnings: string[];
  isLargePayload: boolean;
}

export type ValidationResult =
  | {
      ok: true;
      data: ParsedCompanyDataset;
    }
  | {
      ok: false;
      errorTitle: string;
      errorMessage: string;
      details?: string[];
    };

const MAX_RECOMMENDED_FILINGS = 5000;

/**
 * Validates raw JSON text or an already-parsed object into a safe
 * ParsedCompanyDataset, returning user-friendly errors for empty, malformed,
 * or structurally invalid inputs.
 */
export function validateAndParseJson(input: string | unknown): ValidationResult {
  let parsed: unknown = input;

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return {
        ok: false,
        errorTitle: 'Empty Input',
        errorMessage:
          'No JSON content was provided. Paste a company filings JSON payload or upload a .json file to continue.',
      };
    }

    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const syntaxMsg = err instanceof Error ? err.message : 'Invalid JSON syntax';
      return {
        ok: false,
        errorTitle: 'Malformed JSON Syntax',
        errorMessage:
          'The provided text could not be parsed as valid JSON. Please check for missing quotes, trailing commas, or unclosed brackets.',
        details: [syntaxMsg],
      };
    }
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      errorTitle: 'Unexpected JSON Structure',
      errorMessage:
        'Expected a JSON object with a "company" name and a "filings" array (e.g. { "company": "...", "filings": [...] }).',
    };
  }

  const envelopeResult = CompanyFilingsEnvelopeSchema.safeParse(parsed);
  if (!envelopeResult.success) {
    const details = envelopeResult.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `${path}: ${issue.message}`;
    });

    return {
      ok: false,
      errorTitle: 'Missing or Invalid Required Fields',
      errorMessage:
        'The JSON structure does not match the expected MCA-style company filings format.',
      details,
    };
  }

  const { company, note, filings: rawItems } = envelopeResult.data;
  const schemaWarnings: string[] = [];
  const normalizedFilings: RawFiling[] = [];

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      schemaWarnings.push(`Record #${i + 1} is not a valid object and was preserved as a malformed stub.`);
      normalizedFilings.push({
        id: `INVALID-${i + 1}`,
        form: 'Unknown',
        filed: null,
        financial_year: null,
      });
      continue;
    }

    const parsedItem = RawFilingSchema.safeParse(item);
    if (!parsedItem.success) {
      schemaWarnings.push(
        `Record #${i + 1} has unexpected field types (${parsedItem.error.issues[0]?.message ?? 'type mismatch'}).`
      );
      const fallback = item as Record<string, unknown>;
      normalizedFilings.push({
        id: typeof fallback.id === 'string' ? fallback.id : `ROW-${i + 1}`,
        form: typeof fallback.form === 'string' ? fallback.form : 'Unknown',
        filed: typeof fallback.filed === 'string' ? fallback.filed : null,
        financial_year: typeof fallback.financial_year === 'string' ? fallback.financial_year : null,
      });
    } else {
      normalizedFilings.push(parsedItem.data);
    }
  }

  const isLargePayload = normalizedFilings.length > MAX_RECOMMENDED_FILINGS;
  if (isLargePayload) {
    schemaWarnings.push(
      `Large dataset detected (${normalizedFilings.length.toLocaleString()} filings). Tables are paginated for smooth performance.`
    );
  }

  return {
    ok: true,
    data: {
      company,
      note,
      filings: normalizedFilings,
      schemaWarnings,
      isLargePayload,
    },
  };
}
