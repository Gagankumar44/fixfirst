import { useEffect, useRef, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import type {
  CategoryId,
  ChatMessage,
  ChatRequest,
  InteractionType,
  TroubleshootingSession,
} from "../../shared/types";
import { ChatComposer } from "./components/ChatComposer";
import { DiagnosticProgress } from "./components/DiagnosticProgress";
import { Header } from "./components/Header";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { MessageBubble } from "./components/MessageBubble";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { checkApiHealth, sendChatTurn } from "./lib/api";
import {
  clearAllSavedSessions,
  createEmptySession,
  createSessionId,
  deleteSavedSession,
  loadSavedSessions,
  upsertSavedSession,
} from "./lib/storage";

interface PendingError {
  message: string;
  retryPayload: ChatRequest;
}

export function App() {
  const [session, setSession] = useState<TroubleshootingSession>(() =>
    createEmptySession(),
  );
  const [savedSessions, setSavedSessions] = useState<TroubleshootingSession[]>(
    () => loadSavedSessions(),
  );
  const [welcomeInput, setWelcomeInput] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<PendingError | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const hasConversation = session.messages.length > 0;

  useEffect(() => {
    void checkApiHealth().then((health) => {
      if (health) {
        setAiConfigured(health.aiConfigured);
      }
    });
  }, []);

  useEffect(() => {
    if (hasConversation) {
      threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [session.messages.length, isLoading, hasConversation]);

  const executeChatRequest = async (
    targetSession: TroubleshootingSession,
    payload: ChatRequest,
  ) => {
    setIsLoading(true);
    setErrorState(null);

    try {
      const aiResponse = await sendChatTurn(payload);

      const assistantMessage: ChatMessage = {
        id: createSessionId(),
        role: "assistant",
        content: aiResponse.message,
        createdAt: new Date().toISOString(),
        aiResponse,
      };

      const nextFacts = aiResponse.new_collected_fact
        ? [...targetSession.collectedFacts, aiResponse.new_collected_fact]
        : targetSession.collectedFacts;

      const nextAttemptedSteps = aiResponse.new_attempted_step
        ? [...targetSession.attemptedSteps, aiResponse.new_attempted_step]
        : targetSession.attemptedSteps;

      const updatedSession: TroubleshootingSession = {
        ...targetSession,
        updatedAt: new Date().toISOString(),
        category:
          aiResponse.category !== "unknown"
            ? aiResponse.category
            : targetSession.category,
        deviceOrSoftware:
          aiResponse.device_or_software ?? targetSession.deviceOrSoftware,
        stage: aiResponse.stage,
        collectedFacts: nextFacts,
        attemptedSteps: nextAttemptedSteps,
        diagnosis: aiResponse.diagnosis ?? targetSession.diagnosis,
        summary: aiResponse.summary ?? targetSession.summary,
        safetyAlert: aiResponse.safety_alert ?? targetSession.safetyAlert,
        messages: [...targetSession.messages, assistantMessage],
      };

      setSession(updatedSession);
      setSavedSessions(upsertSavedSession(updatedSession));
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "I'm having trouble connecting right now. Please try again.";
      setErrorState({
        message: errorMessage,
        retryPayload: payload,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const dispatchUserTurn = async (
    text: string,
    interactionType: InteractionType = "message",
    overrideCategory?: CategoryId,
  ) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const effectiveCategory = overrideCategory ?? session.category;
    const historyForApi = session.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const userMsg: ChatMessage = {
      id: createSessionId(),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
      interactionType,
    };

    const nextSession: TroubleshootingSession = {
      ...session,
      updatedAt: new Date().toISOString(),
      originalProblem: session.originalProblem || trimmed,
      category: effectiveCategory,
      messages: [...session.messages, userMsg],
    };

    setSession(nextSession);
    setSavedSessions(upsertSavedSession(nextSession));
    setWelcomeInput("");
    setChatInput("");

    const payload: ChatRequest = {
      sessionId: nextSession.id,
      category: effectiveCategory,
      currentStage: nextSession.stage,
      deviceOrSoftware: nextSession.deviceOrSoftware,
      collectedFacts: nextSession.collectedFacts,
      attemptedSteps: nextSession.attemptedSteps,
      messages: historyForApi,
      userMessage: trimmed,
      interactionType,
    };

    await executeChatRequest(nextSession, payload);
  };

  const handleRetry = () => {
    if (!errorState || isLoading) return;
    void executeChatRequest(session, errorState.retryPayload);
  };

  const handleNewChat = () => {
    setIsLoading(false);
    setErrorState(null);
    setWelcomeInput("");
    setChatInput("");
    setSession(createEmptySession());
  };

  const handleSelectSavedSession = (saved: TroubleshootingSession) => {
    setErrorState(null);
    setIsLoading(false);
    setChatInput("");
    setSession(saved);
  };

  const handleDeleteSavedSession = (sessionId: string) => {
    const updated = deleteSavedSession(sessionId);
    setSavedSessions(updated);
    if (session.id === sessionId) {
      setSession(createEmptySession());
    }
  };

  const handleClearAllSessions = () => {
    setSavedSessions(clearAllSavedSessions());
    setSession(createEmptySession());
  };

  const latestAssistantIndex = (() => {
    for (let i = session.messages.length - 1; i >= 0; i -= 1) {
      if (session.messages[i]?.role === "assistant") return i;
    }
    return -1;
  })();

  const hasSummaryAlready = session.messages.some(
    (m) => m.aiResponse?.summary != null,
  );
  const canGenerateSummary =
    hasConversation &&
    !hasSummaryAlready &&
    (session.collectedFacts.length > 0 ||
      session.diagnosis !== null ||
      session.attemptedSteps.length > 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#111827]">
      <Header
        hasActiveConversation={
          hasConversation ||
          session.category !== "unknown" ||
          welcomeInput.trim().length > 0
        }
        savedCount={savedSessions.length}
        onNewChat={handleNewChat}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      {!hasConversation ? (
        <WelcomeScreen
          selectedCategory={session.category}
          inputValue={welcomeInput}
          aiConfigured={aiConfigured}
          onSelectCategory={(category) =>
            setSession((prev) => ({ ...prev, category }))
          }
          onInputChange={setWelcomeInput}
          onSubmitProblem={(text, cat) =>
            void dispatchUserTurn(text, "message", cat)
          }
        />
      ) : (
        <>
          <DiagnosticProgress
            stage={session.stage}
            category={session.category}
            deviceOrSoftware={session.deviceOrSoftware}
          />

          <main className="mx-auto flex w-full max-w-[740px] flex-1 flex-col px-4 py-6 sm:px-6">
            <div className="flex-1 space-y-4">
              {session.messages.map((msg, index) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  session={session}
                  isLatestAssistantTurn={index === latestAssistantIndex}
                  isLoading={isLoading}
                  nextUserMessage={session.messages[index + 1]}
                  onQuickReply={(option) =>
                    void dispatchUserTurn(option, "quick_reply")
                  }
                  onStepFeedback={(interactionType, label) =>
                    void dispatchUserTurn(label, interactionType)
                  }
                />
              ))}

              {isLoading && (
                <div
                  role="status"
                  aria-live="polite"
                  className="ff-animate-in flex justify-start"
                >
                  <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#4B5563] shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span className="ff-dot-1 h-1.5 w-1.5 rounded-full bg-[#1D4ED8]" />
                      <span className="ff-dot-2 h-1.5 w-1.5 rounded-full bg-[#1D4ED8]" />
                      <span className="ff-dot-3 h-1.5 w-1.5 rounded-full bg-[#1D4ED8]" />
                    </span>
                    <span>Investigating your issue...</span>
                  </div>
                </div>
              )}

              {errorState && (
                <div
                  role="alert"
                  className="ff-animate-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
                    <span>{errorState.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="ff-pressable inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-100/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              <div ref={threadEndRef} />
            </div>
          </main>

          <ChatComposer
            value={chatInput}
            isLoading={isLoading}
            canGenerateSummary={canGenerateSummary}
            disabledPlaceholder={
              session.stage === "safety_halt"
                ? "Start a New Chat for another issue, or ask a safety question..."
                : undefined
            }
            onChange={setChatInput}
            onSend={(text) => void dispatchUserTurn(text, "message")}
            onRequestSummary={() =>
              void dispatchUserTurn(
                "Please provide a troubleshooting summary of our session so far.",
                "request_summary",
              )
            }
          />
        </>
      )}

      <HistoryDrawer
        isOpen={historyOpen}
        sessions={savedSessions}
        activeSessionId={session.id}
        onClose={() => setHistoryOpen(false)}
        onSelectSession={handleSelectSavedSession}
        onDeleteSession={handleDeleteSavedSession}
        onClearAll={handleClearAllSessions}
      />
    </div>
  );
}

export default App;
