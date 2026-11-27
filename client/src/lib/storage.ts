import { CATEGORIES } from "../../../shared/constants";
import type {
  CategoryId,
  FixFirstSummary,
  TroubleshootingSession,
} from "../../../shared/types";

const STORAGE_KEY = "fixfirst.sessions.v1";
const MAX_SESSIONS = 20;

export function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptySession(
  category: CategoryId = "unknown",
): TroubleshootingSession {
  const now = new Date().toISOString();
  return {
    id: createSessionId(),
    createdAt: now,
    updatedAt: now,
    originalProblem: "",
    category,
    deviceOrSoftware: null,
    stage: "understanding",
    collectedFacts: [],
    attemptedSteps: [],
    diagnosis: null,
    summary: null,
    safetyAlert: null,
    messages: [],
  };
}

export function getCategoryLabel(category: CategoryId | string): string {
  const found = CATEGORIES.find((c) => c.id === category);
  if (found) return found.label;
  if (category === "unknown") return "General Tech Issue";
  return category;
}

export function loadSavedSessions(): TroubleshootingSession[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TroubleshootingSession =>
        Boolean(item && typeof item.id === "string" && Array.isArray(item.messages)),
    );
  } catch {
    return [];
  }
}

export function upsertSavedSession(
  session: TroubleshootingSession,
): TroubleshootingSession[] {
  if (session.messages.length === 0) {
    return loadSavedSessions();
  }
  const existing = loadSavedSessions().filter((s) => s.id !== session.id);
  const updated = [session, ...existing].slice(0, MAX_SESSIONS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors gracefully.
  }
  return updated;
}

export function deleteSavedSession(sessionId: string): TroubleshootingSession[] {
  const updated = loadSavedSessions().filter((s) => s.id !== sessionId);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors gracefully.
  }
  return updated;
}

export function clearAllSavedSessions(): TroubleshootingSession[] {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully.
  }
  return [];
}

export function resolveSummaryForSession(
  session: TroubleshootingSession,
): FixFirstSummary {
  if (session.summary) {
    return session.summary;
  }

  const status: FixFirstSummary["resolution_status"] =
    session.stage === "resolved"
      ? "resolved"
      : session.stage === "safety_halt" || session.safetyAlert
        ? "professional_needed"
        : "unresolved";

  return {
    original_problem: session.originalProblem || "Technical troubleshooting session",
    device_or_software: session.deviceOrSoftware || "Not specified",
    category: getCategoryLabel(session.category),
    collected_answers: session.collectedFacts,
    most_likely_cause:
      session.diagnosis?.most_likely_cause ??
      session.safetyAlert?.hazard_type ??
      "Still under investigation",
    steps_attempted: session.attemptedSteps,
    resolution_status: status,
    resolution_note:
      status === "resolved"
        ? "Issue reported as resolved during troubleshooting."
        : status === "professional_needed"
          ? "Safety concern or hardware check requires qualified professional inspection."
          : "Troubleshooting session paused before full resolution.",
  };
}

export function formatSummaryClipboardText(
  session: TroubleshootingSession,
): string {
  const s = resolveSummaryForSession(session);
  const statusLabel =
    s.resolution_status === "resolved"
      ? "Resolved"
      : s.resolution_status === "professional_needed"
        ? "Professional Inspection Recommended"
        : "Unresolved / Ongoing";

  const lines = [
    "FixFirst Troubleshooting Summary",
    "================================",
    `Date: ${new Date(session.updatedAt).toLocaleString()}`,
    `Original Problem: ${s.original_problem}`,
    `Device / Software: ${s.device_or_software}`,
    `Category: ${getCategoryLabel(s.category)}`,
    `Resolution Status: ${statusLabel}`,
    "",
    `Most Likely Cause: ${s.most_likely_cause}`,
    "",
    "Important Answers Collected:",
    ...(s.collected_answers.length > 0
      ? s.collected_answers.map((a) => `- ${a}`)
      : ["- None recorded yet"]),
    "",
    "Troubleshooting Steps Attempted:",
    ...(s.steps_attempted.length > 0
      ? s.steps_attempted.map((step) => `- ${step}`)
      : ["- None attempted yet"]),
    "",
    `Notes: ${s.resolution_note}`,
  ];

  return lines.join("\n");
}
