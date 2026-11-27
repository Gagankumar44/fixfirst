import { Check, ShieldAlert } from "lucide-react";
import type { CategoryId, DiagnosticStage } from "../../../shared/types";
import { getCategoryLabel } from "../lib/storage";

interface DiagnosticProgressProps {
  stage: DiagnosticStage;
  category: CategoryId;
  deviceOrSoftware: string | null;
}

const PROGRESS_STEPS = [
  { key: "understanding", label: "Understanding the problem" },
  { key: "checking_causes", label: "Checking possible causes" },
  { key: "narrowing_down", label: "Narrowing down the issue" },
  { key: "preparing_solution", label: "Preparing a solution" },
] as const;

function getStepIndex(stage: DiagnosticStage): number {
  switch (stage) {
    case "understanding":
      return 0;
    case "checking_causes":
      return 1;
    case "narrowing_down":
    case "diagnosis":
      return 2;
    case "solving":
    case "verifying":
      return 3;
    case "resolved":
      return 4;
    default:
      return 0;
  }
}

export function DiagnosticProgress({
  stage,
  category,
  deviceOrSoftware,
}: DiagnosticProgressProps) {
  if (stage === "safety_halt") {
    return (
      <div className="border-b border-red-200 bg-red-50/90">
        <div className="mx-auto flex max-w-[740px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-800">
            <ShieldAlert className="h-4 w-4 shrink-0 text-red-700" />
            <span>Safety stop — ordinary troubleshooting halted</span>
          </div>
          {deviceOrSoftware && (
            <span className="hidden rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-medium text-red-800 sm:inline">
              {deviceOrSoftware}
            </span>
          )}
        </div>
      </div>
    );
  }

  const activeIndex = getStepIndex(stage);
  const contextLabel = deviceOrSoftware || (category !== "unknown" ? getCategoryLabel(category) : null);

  return (
    <div
      aria-label="Diagnostic progress"
      className="border-b border-[#E5E7EB] bg-white/80"
    >
      <div className="mx-auto max-w-[740px] px-4 py-2.5 sm:px-6">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#374151]">
            {stage === "resolved"
              ? "Troubleshooting complete"
              : stage === "off_topic"
                ? "Outside troubleshooting scope"
                : "Investigating your issue"}
          </span>

          <div className="flex items-center gap-2">
            {contextLabel && (
              <span className="rounded-full bg-[#EFF2F6] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                {contextLabel}
              </span>
            )}
            {stage === "resolved" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <Check className="h-3 w-3" />
                Resolved
              </span>
            )}
          </div>
        </div>

        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PROGRESS_STEPS.map((step, index) => {
            const isCompleted =
              stage === "resolved" || index < activeIndex;
            const isCurrent =
              stage !== "resolved" &&
              stage !== "off_topic" &&
              index === activeIndex;

            return (
              <li
                key={step.key}
                className="flex items-center gap-2 min-w-0"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold ${
                    isCompleted
                      ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                      : isCurrent
                        ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-[#D1D5DB] bg-white text-[#9CA3AF]"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </span>
                <span
                  className={`truncate text-[11.5px] ${
                    isCurrent
                      ? "font-semibold text-[#111827]"
                      : isCompleted
                        ? "font-medium text-[#374151]"
                        : "text-[#9CA3AF]"
                  }`}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
