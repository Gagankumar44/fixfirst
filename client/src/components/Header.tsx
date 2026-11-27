import { History, Plus } from "lucide-react";
import { FixFirstLogo } from "./FixFirstLogo";

interface HeaderProps {
  hasActiveConversation: boolean;
  savedCount: number;
  onNewChat: () => void;
  onOpenHistory: () => void;
}

export function Header({
  hasActiveConversation,
  savedCount,
  onNewChat,
  onOpenHistory,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onNewChat}
            className="ff-pressable flex items-center gap-2.5 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            title="Return to FixFirst home"
          >
            <FixFirstLogo className="h-8 w-8 shrink-0 shadow-xs" />
            <span className="flex items-baseline gap-2.5 truncate">
              <span className="text-[16px] font-semibold tracking-tight text-[#111827]">
                FixFirst
              </span>
              <span className="hidden text-xs text-[#6B7280] sm:inline">
                Let&apos;s figure out what&apos;s wrong.
              </span>
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenHistory}
            className="ff-pressable inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <History className="h-3.5 w-3.5 text-[#6B7280]" />
            <span>History</span>
            {savedCount > 0 && (
              <span className="ml-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-[#EFF2F6] px-1.5 py-0.5 text-[11px] font-semibold text-[#374151]">
                {savedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onNewChat}
            disabled={!hasActiveConversation}
            className="ff-pressable inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Chat</span>
          </button>
        </div>
      </div>
    </header>
  );
}
