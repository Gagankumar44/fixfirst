import { CheckCircle2, HelpCircle, Wrench, XCircle } from "lucide-react";
import type { FixFirstSolution, InteractionType } from "../../../shared/types";

interface SolutionCardProps {
  solution: FixFirstSolution;
  isInteractive: boolean;
  isLoading: boolean;
  selectedOutcome?: string;
  onStepFeedback: (
    interactionType: Extract<
      InteractionType,
      "step_done" | "step_failed" | "step_confused"
    >,
    label: string,
  ) => void;
}

export function SolutionCard({
  solution,
  isInteractive,
  isLoading,
  selectedOutcome,
  onStepFeedback,
}: SolutionCardProps) {
  return (
    <section
      aria-label="Troubleshooting steps"
      className="mt-3 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_3px_rgba(17,24,39,0.03)]"
    >
      <div className="flex items-center gap-2 border-b border-[#F3F4F6] pb-2.5">
        <Wrench className="h-4 w-4 text-[#1D4ED8]" />
        <h3 className="text-sm font-semibold text-[#111827]">
          Let&apos;s fix it! — {solution.title}
        </h3>
      </div>

      <ol className="mt-3 space-y-2.5">
        {solution.steps.map((step, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-[14px] leading-relaxed">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-semibold text-[#1D4ED8]">
              {idx + 1}
            </span>
            <span className="text-[#1F2937]">
              <span className="font-medium text-[#111827]">
                Step {idx + 1}:{" "}
              </span>
              {step.replace(/^step\s*\d+\s*:\s*/i, "")}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-4 border-t border-[#F3F4F6] pt-3">
        <p className="text-xs font-medium text-[#4B5563]">
          {solution.verification_prompt}
        </p>

        {solution.allow_step_actions && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!isInteractive || isLoading}
              onClick={() => onStepFeedback("step_done", "Done")}
              className={`ff-pressable inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                selectedOutcome === "Done"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-[#D1D5DB] bg-white text-[#111827] hover:border-emerald-600 hover:bg-emerald-50/70 hover:text-emerald-800 disabled:cursor-default disabled:opacity-55"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Done</span>
            </button>

            <button
              type="button"
              disabled={!isInteractive || isLoading}
              onClick={() => onStepFeedback("step_failed", "Didn't work")}
              className={`ff-pressable inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                selectedOutcome === "Didn't work"
                  ? "border-amber-600 bg-amber-50 text-amber-900"
                  : "border-[#D1D5DB] bg-white text-[#111827] hover:border-amber-600 hover:bg-amber-50/70 hover:text-amber-900 disabled:cursor-default disabled:opacity-55"
              }`}
            >
              <XCircle className="h-3.5 w-3.5 text-amber-600" />
              <span>Didn&apos;t work</span>
            </button>

            <button
              type="button"
              disabled={!isInteractive || isLoading}
              onClick={() =>
                onStepFeedback("step_confused", "I don't understand")
              }
              className={`ff-pressable inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                selectedOutcome === "I don't understand"
                  ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#D1D5DB] bg-white text-[#111827] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] disabled:cursor-default disabled:opacity-55"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#1D4ED8]" />
              <span>I don&apos;t understand</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
