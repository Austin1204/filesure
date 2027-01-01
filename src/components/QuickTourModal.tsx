import { CheckCircle2, HelpCircle, ShieldCheck, SlidersHorizontal, TrendingUp, X } from 'lucide-react';

interface QuickTourModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QuickTourModal({ isOpen, onClose }: QuickTourModalProps) {
  if (!isOpen) return null;

  const steps = [
    {
      Icon: TrendingUp,
      title: '1. Read the 1-Minute Financial Story',
      description:
        'Start with the Executive Snapshot and Financial Chart to see how much the company earned, its net profit, and how it grew year-by-year.',
    },
    {
      Icon: ShieldCheck,
      title: '2. Review Flagged Audit Issues',
      description:
        'Check "Audit Issues & Required Fixes" for missing years, date discrepancies, or unit typos. Click "Review Discrepancy" to compare raw vs. corrected values.',
    },
    {
      Icon: SlidersHorizontal,
      title: '3. Toggle Units & Export Reports',
      description:
        'Switch between "Raw Units" and "Unit Fix" in the sidebar to see how unit corrections affect totals, or use "Export Report" for PDF, CSV, or JSON.',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-tour-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs print:hidden"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
              <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 id="quick-tour-title" className="text-base font-semibold text-slate-900">
                Quick Tour — How to Use FileSure
              </h2>
              <p className="text-xs text-slate-500">
                Turn raw company filings into clear decisions in 60 seconds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick tour"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="space-y-3 p-5">
          {steps.map(({ Icon, title, description }) => (
            <div
              key={title}
              className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-900 text-white">
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                  {title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-5 py-3 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            Got It, Let&apos;s Explore
          </button>
        </div>
      </div>
    </div>
  );
}
