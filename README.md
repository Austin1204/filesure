# FileSure — A Company's Story

A 100% client-side React + TypeScript + Vite web application that transforms raw Indian MCA-style company JSON filings into an executive-ready 1-minute story for Chartered Accountants, lawyers, and business owners.

## Architecture (4-Stage Pipeline)

1. **`src/lib/schema.ts`** — Zod validation & structural guards for empty, malformed, missing-field, or large JSON payloads.
2. **`src/lib/auditor.ts`** — Deterministic Data Quality & Reconciliation Engine that detects and logs hidden anomalies without silently dropping bad records (duplicate filings, non-ISO dates, revised filings, mixed units, order-of-magnitude unit mislabels, missing fiscal years, and loan/director chronology issues).
3. **`src/lib/story.ts`** — Transforms cleaned data into view-models for the Executive Snapshot, Revenue vs. Profit / Margin chart series, and Year-by-Year Timeline.
4. **`src/components/`** — Modular UI components (`ExecutiveSnapshot`, `RevenueProfitChart`, `AuditLog`, `Timeline`, `JsonInputModal`, `PrintReport`).

## Development & Build

```bash
npm install
npm run dev
npm run build
```

Configured with `base: '/filesure-story/'` in `vite.config.ts` for static GitHub Pages deployment.
