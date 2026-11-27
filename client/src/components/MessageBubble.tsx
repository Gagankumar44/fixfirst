import { useState } from "react";
import { ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import type {
  ChatMessage,
  InteractionType,
  TroubleshootingSession,
} from "../../../shared/types";
import { DiagnosisCard } from "./DiagnosisCard";
import { SafetyAlertCard } from "./SafetyAlertCard";
import { SolutionCard } from "./SolutionCard";
import { SummaryCard } from "./SummaryCard";

interface MessageBubbleProps {
  message: ChatMessage;
  session: TroubleshootingSession;
  isLatestAssistantTurn: boolean;
  isLoading: boolean;
  nextUserMessage?: ChatMessage;
  onQuickReply: (option: string) => void;
  onStepFeedback: (
    interactionType: Extract<
      InteractionType,
      "step_done" | "step_failed" | "step_confused"
    >,
    label: string,
  ) => void;
}

export function MessageBubble({
  message,
  session,
  isLatestAssistantTurn,
  isLoading,
  nextUserMessage,
  onQuickReply,
  onStepFeedback,
}: MessageBubbleProps) {
  const [showWhyAsked, setShowWhyAsked] = useState(false);

  if (message.role === "user") {
    return (
      <div className="ff-animate-in flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#EFF2F6] px-4 py-2.5 text-[14.5px] leading-relaxed text-[#111827] sm:max-w-[75%]">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  const ai = message.aiResponse;
  const question = ai?.question ?? null;
  const selectedReply =
    nextUserMessage?.interactionType === "quick_reply"
      ? nextUserMessage.content
      : undefined;
  const selectedStepOutcome =
    nextUserMessage?.interactionType === "step_done"
      ? "Done"
      : nextUserMessage?.interactionType === "step_failed"
        ? "Didn't work"
        : nextUserMessage?.interactionType === "step_confused"
          ? "I don't understand"
          : undefined;

  return (
    <div className="ff-animate-in flex justify-start">
      <div className="w-full max-w-[95%] rounded-2xl rounded-bl-md border border-[#E5E7EB] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(17,24,39,0.03)] sm:max-w-[88%] sm:px-5 sm:py-4">
        <p className="whitespace-pre-wrap break-words text-[14.5px] leading-relaxed text-[#1F2937]">
          {ai?.message ?? message.content}
        </p>

        {question && (
          <div className="mt-3.5 border-t border-[#F3F4F6] pt-3">
            <p className="text-[14.5px] font-medium leading-snug text-[#111827]">
              {question.text}
            </p>

            {question.options.length > 0 && (
              <div
                role="group"
                aria-label="Quick reply options"
                className="mt-2.5 flex flex-wrap gap-2"
              >
                {question.options.map((option) => {
                  const isChosen = selectedReply === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={!isLatestAssistantTurn || isLoading}
                      onClick={() => onQuickReply(option)}
                      className={`ff-pressable rounded-lg border px-3 py-1.5 text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isChosen
                          ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                          : "border-[#D1D5DB] bg-[#F9FAFB] text-[#111827] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] disabled:cursor-default disabled:opacity-55"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-2.5">
              <button
                type="button"
                aria-expanded={showWhyAsked}
                onClick={() => setShowWhyAsked((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#1D4ED8] focus:outline-none focus-visible:underline"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Why are you asking?</span>
                {showWhyAsked ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>

              {showWhyAsked && (
                <p className="mt-1.5 rounded-lg bg-[#F9FAFB] px-3 py-2 text-xs leading-relaxed text-[#4B5563]">
                  {question.why_asked}
                </p>
              )}
            </div>
          </div>
        )}

        {ai?.safety_alert && <SafetyAlertCard alert={ai.safety_alert} />}

        {ai?.diagnosis && <DiagnosisCard diagnosis={ai.diagnosis} />}

        {ai?.solution && (
          <SolutionCard
            solution={ai.solution}
            isInteractive={isLatestAssistantTurn}
            isLoading={isLoading}
            selectedOutcome={selectedStepOutcome}
            onStepFeedback={onStepFeedback}
          />
        )}

        {ai?.summary && (
          <SummaryCard summary={ai.summary} session={session} />
        )}
      </div>
    </div>
  );
}
