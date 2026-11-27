import { ClipboardCheck } from "lucide-react";
import type { FixFirstDiagnosis } from "../../../shared/types";

interface DiagnosisCardProps {
  diagnosis: FixFirstDiagnosis;
}

const CONFIDENCE_STYLES: Record<
  FixFirstDiagnosis["confidence"],
  { label: string; classes: string }
> = {
  low: {
    label: "Low confidence",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
  },
  medium: {
    label: "Medium confidence",
    classes: "border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]",
  },
  high: {
    label: "High confidence",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
};

export function DiagnosisCard({ diagnosis }: DiagnosisCardProps) {
  const confidenceStyle = CONFIDENCE_STYLES[diagnosis.confidence];

  return (
    <section
      aria-label="Diagnosis complete"
      className="mt-3 rounded-xl border border-[#DCE4F2] bg-[#F8FAFD] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EAF3] pb-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-[#1D4ED8]" />
          <h3 className="text-sm font-semibold text-[#111827]">
            Diagnosis complete
          </h3>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${confidenceStyle.classes}`}
        >
          {confidenceStyle.label}
        </span>
      </div>

      <div className="mt-3 space-y-3 text-[13.5px] leading-relaxed">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Problem</p>
            <p className="font-medium text-[#111827]">{diagnosis.problem}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#6B7280]">
              Most likely cause
            </p>
            <p className="font-semibold text-[#111827]">
              {diagnosis.most_likely_cause}
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#6B7280]">
            Why this might be happening
          </p>
          <p className="mt-0.5 text-[#374151]">{diagnosis.explanation}</p>
        </div>

        {diagnosis.evidence.length > 0 && (
          <div>
            <p className="text-xs font-medium text-[#6B7280]">
              Based on your answers
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-[#374151]">
              {diagnosis.evidence.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {diagnosis.other_causes.length > 0 && (
          <div>
            <p className="text-xs font-medium text-[#6B7280]">
              Other possible causes
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-[#4B5563]">
              {diagnosis.other_causes.map((cause, idx) => (
                <li key={idx}>{cause}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="border-t border-[#E5EAF3] pt-2 text-[11.5px] text-[#6B7280]">
          Note: This is a likely cause inferred from your responses, not a
          physical hardware inspection.
        </p>
      </div>
    </section>
  );
}
