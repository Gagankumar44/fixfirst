import { useEffect, useState } from "react";
import { Check, Copy, Trash2, X } from "lucide-react";
import type { TroubleshootingSession } from "../../../shared/types";
import {
  formatSummaryClipboardText,
  getCategoryLabel,
} from "../lib/storage";

interface HistoryDrawerProps {
  isOpen: boolean;
  sessions: TroubleshootingSession[];
  activeSessionId: string;
  onClose: () => void;
  onSelectSession: (session: TroubleshootingSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onClearAll: () => void;
}

export function HistoryDrawer({
  isOpen,
  sessions,
  activeSessionId,
  onClose,
  onSelectSession,
  onDeleteSession,
  onClearAll,
}: HistoryDrawerProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const handleCopySession = async (session: TroubleshootingSession) => {
    const text = formatSummaryClipboardText(session);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedId(session.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Recent troubleshooting sessions"
    >
      <div
        className="fixed inset-0 bg-[#111827]/25 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E5E7EB] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              Recent sessions
            </h2>
            <p className="text-xs text-[#6B7280]">
              Saved locally in your browser
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="ff-pressable rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {sessions.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] px-6 text-center">
              <p className="text-sm font-medium text-[#374151]">
                No saved sessions yet
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Your troubleshooting conversations will appear here automatically.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                const statusLabel =
                  session.stage === "resolved"
                    ? "Resolved"
                    : session.stage === "safety_halt"
                      ? "Safety Alert"
                      : "In Progress";

                const statusClasses =
                  session.stage === "resolved"
                    ? "bg-emerald-50 text-emerald-700"
                    : session.stage === "safety_halt"
                      ? "bg-red-50 text-red-700"
                      : "bg-[#EFF2F6] text-[#4B5563]";

                return (
                  <li
                    key={session.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      isActive
                        ? "border-[#1D4ED8]/50 bg-[#EFF6FF]/40"
                        : "border-[#E5E7EB] bg-white hover:border-[#D1D5DB]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSession(session);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left focus:outline-none"
                      >
                        <p className="truncate text-[13.5px] font-medium text-[#111827]">
                          {session.originalProblem || "Troubleshooting session"}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#6B7280]">
                          <span>{getCategoryLabel(session.category)}</span>
                          <span>•</span>
                          <span>
                            {new Date(session.updatedAt).toLocaleDateString(
                              undefined,
                              {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              },
                            )}
                          </span>
                        </div>
                      </button>

                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClasses}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-[#F3F4F6] pt-2">
                      <button
                        type="button"
                        onClick={() => handleCopySession(session)}
                        className="ff-pressable inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                      >
                        {copiedId === session.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy Summary</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        aria-label="Delete session"
                        className="ff-pressable inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-[#6B7280] hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {sessions.length > 0 && (
          <div className="border-t border-[#E5E7EB] px-5 py-3">
            {confirmClear ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#374151]">
                  Clear all saved sessions?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-[#D1D5DB] px-2.5 py-1 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                  >
                    Clear all
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full rounded-lg border border-[#E5E7EB] py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F9FAFB] hover:text-red-700"
              >
                Clear saved sessions
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
