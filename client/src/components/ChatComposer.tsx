import { type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, FileText } from "lucide-react";

interface ChatComposerProps {
  value: string;
  isLoading: boolean;
  canGenerateSummary: boolean;
  disabledPlaceholder?: string;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
  onRequestSummary: () => void;
}

export function ChatComposer({
  value,
  isLoading,
  canGenerateSummary,
  disabledPlaceholder,
  onChange,
  onSend,
  onRequestSummary,
}: ChatComposerProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const trimmed = value.trim();
      if (!trimmed || isLoading) return;
      onSend(trimmed);
    }
  };

  return (
    <div className="sticky bottom-0 z-20 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-[740px] px-4 py-3 sm:px-6">
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-2xl border border-[#D1D5DB] bg-white px-3.5 py-2 shadow-[0_1px_4px_rgba(17,24,39,0.03)] focus-within:border-[#1D4ED8]/70 focus-within:ring-3 focus-within:ring-blue-600/10"
        >
          <label htmlFor="chat-reply-input" className="sr-only">
            Reply to FixFirst
          </label>
          <textarea
            id="chat-reply-input"
            rows={1}
            value={value}
            disabled={isLoading}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              disabledPlaceholder ?? "Type your answer or add more details..."
            }
            className="max-h-32 min-h-[36px] flex-1 resize-none bg-transparent py-1.5 text-[14.5px] leading-snug text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none disabled:opacity-60"
          />

          <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
            {canGenerateSummary && (
              <button
                type="button"
                disabled={isLoading}
                onClick={onRequestSummary}
                title="Generate troubleshooting summary"
                className="ff-pressable inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#EFF2F6] disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <FileText className="h-3.5 w-3.5 text-[#6B7280]" />
                <span className="hidden sm:inline">Summary</span>
              </button>
            )}

            <button
              type="submit"
              disabled={!value.trim() || isLoading}
              aria-label="Send message"
              className="ff-pressable inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
