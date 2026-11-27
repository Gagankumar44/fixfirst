import { useState } from "react";
import { Check, Copy, FileText } from "lucide-react";
import type {
  FixFirstSummary,
  TroubleshootingSession,
} from "../../../shared/types";
import {
  formatSummaryClipboardText,
  getCategoryLabel,
} from "../lib/storage";

interface SummaryCardProps {
  summary: FixFirstSummary;
  session: TroubleshootingSession;
}

const STATUS_BADGES: Record<
  FixFirstSummary["resolution_status"],
  { label: string; classes: string }
> = {
  resolved: {
    label: "Resolved",
    classes: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  unresolved: {
    label: "Ongoing",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  professional_needed: {
    label: "Professional inspection needed",
    classes: "bg-red-50 text-red-800 border-red-200",
  },
};

export function SummaryCard({ summary, session }: SummaryCardProps) {
  const [copied, setCopied] = useState(false);
  const badge = STATUS_BADGES[summary.resolution_status];

  const handleCopy = async () => {
    const text = formatSummaryClipboardText({
      ...session,
      summary,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for non-HTTPS/restricted clipboard environments
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      aria-label="Troubleshooting summary"
      className="mt-3 rounded-xl border border-[#DCE4F2] bg-white p-4 shadow-[0_1px_4px_rgba(17,24,39,0.04)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#1D4ED8]" />
          <h3 className="text-sm font-semibold text-[#111827]">
            Troubleshooting summary
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}
          >
            {badge.label}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="ff-pressable inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1 text-xs font-medium text-[#111827] hover:bg-[#F9FAFB] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#6B7280]" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
        </div>
      </div>

      <dl className="mt-3 space-y-2.5 text-[13px] leading-relaxed">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[#6B7280]">
              Original problem
            </dt>
            <dd className="text-[#111827]">{summary.original_problem}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#6B7280]">
              Device / Software
            </dt>
            <dd className="text-[#111827]">
              {summary.device_or_software} ({getCategoryLabel(summary.category)})
            </dd>
          </div>
        </div>

        <div>
          <dt className="text-xs font-medium text-[#6B7280]">
            Most likely cause
          </dt>
          <dd className="font-medium text-[#111827]">
            {summary.most_likely_cause}
          </dd>
        </div>

        {summary.collected_answers.length > 0 && (
          <div>
            <dt className="text-xs font-medium text-[#6B7280]">
              Important answers collected
            </dt>
            <dd className="mt-1">
              <ul className="list-disc space-y-1 pl-4 text-[#374151]">
                {summary.collected_answers.map((ans, idx) => (
                  <li key={idx}>{ans}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}

        {summary.steps_attempted.length > 0 && (
          <div>
            <dt className="text-xs font-medium text-[#6B7280]">
              Troubleshooting steps attempted
            </dt>
            <dd className="mt-1">
              <ul className="list-disc space-y-1 pl-4 text-[#374151]">
                {summary.steps_attempted.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}

        <div>
          <dt className="text-xs font-medium text-[#6B7280]">Outcome note</dt>
          <dd className="text-[#374151]">{summary.resolution_note}</dd>
        </div>
      </dl>
    </section>
  );
}
