import { z } from "zod";
import {
  CATEGORIES,
  CATEGORY_IDS,
  type CategoryId,
  type CategoryMeta,
} from "./constants.js";

export { CATEGORIES, CATEGORY_IDS };
export type { CategoryId, CategoryMeta };

export const CategoryIdSchema = z.enum(CATEGORY_IDS);

export const DIAGNOSTIC_STAGES = [
  "understanding",
  "checking_causes",
  "narrowing_down",
  "diagnosis",
  "solving",
  "verifying",
  "resolved",
  "safety_halt",
  "off_topic",
] as const;

export const DiagnosticStageSchema = z.enum(DIAGNOSTIC_STAGES);
export type DiagnosticStage = z.infer<typeof DiagnosticStageSchema>;

export const InteractionTypeSchema = z.enum([
  "message",
  "quick_reply",
  "step_done",
  "step_failed",
  "step_confused",
  "request_summary",
]);
export type InteractionType = z.infer<typeof InteractionTypeSchema>;

export const FixFirstQuestionSchema = z.object({
  text: z.string().min(1),
  why_asked: z.string().min(1),
  options: z.array(z.string().min(1)).max(6).default([]),
});
export type FixFirstQuestion = z.infer<typeof FixFirstQuestionSchema>;

export const FixFirstDiagnosisSchema = z.object({
  problem: z.string().min(1),
  most_likely_cause: z.string().min(1),
  confidence: z.enum(["low", "medium", "high"]),
  explanation: z.string().min(1),
  evidence: z.array(z.string().min(1)).default([]),
  other_causes: z.array(z.string().min(1)).default([]),
});
export type FixFirstDiagnosis = z.infer<typeof FixFirstDiagnosisSchema>;

export const FixFirstSolutionSchema = z.object({
  title: z.string().min(1),
  steps: z.array(z.string().min(1)).min(1).max(6),
  verification_prompt: z.string().min(1),
  allow_step_actions: z.boolean().default(true),
});
export type FixFirstSolution = z.infer<typeof FixFirstSolutionSchema>;

export const FixFirstSafetyAlertSchema = z.object({
  severity: z.enum(["warning", "critical"]),
  hazard_type: z.string().min(1),
  title: z.string().min(1),
  immediate_actions: z.array(z.string().min(1)).min(1),
  professional_referral: z.string().min(1),
});
export type FixFirstSafetyAlert = z.infer<typeof FixFirstSafetyAlertSchema>;

export const FixFirstSummarySchema = z.object({
  original_problem: z.string().min(1),
  device_or_software: z.string().min(1),
  category: z.string().min(1),
  collected_answers: z.array(z.string().min(1)).default([]),
  most_likely_cause: z.string().min(1),
  steps_attempted: z.array(z.string().min(1)).default([]),
  resolution_status: z.enum([
    "resolved",
    "unresolved",
    "professional_needed",
  ]),
  resolution_note: z.string().min(1),
});
export type FixFirstSummary = z.infer<typeof FixFirstSummarySchema>;

export const FixFirstAIResponseSchema = z.object({
  stage: DiagnosticStageSchema,
  category: CategoryIdSchema.default("unknown"),
  device_or_software: z.string().nullable().optional().transform((v) => v ?? null),
  message: z.string().min(1),
  question: FixFirstQuestionSchema.nullable().optional().transform((v) => v ?? null),
  diagnosis: FixFirstDiagnosisSchema.nullable().optional().transform((v) => v ?? null),
  solution: FixFirstSolutionSchema.nullable().optional().transform((v) => v ?? null),
  safety_alert: FixFirstSafetyAlertSchema.nullable().optional().transform((v) => v ?? null),
  summary: FixFirstSummarySchema.nullable().optional().transform((v) => v ?? null),
  new_collected_fact: z.string().nullable().optional().transform((v) => v ?? null),
  new_attempted_step: z.string().nullable().optional().transform((v) => v ?? null),
});
export type FixFirstAIResponse = z.infer<typeof FixFirstAIResponseSchema>;

export const HistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});
export type HistoryMessage = z.infer<typeof HistoryMessageSchema>;

export const ChatRequestSchema = z.object({
  sessionId: z.string().min(1).max(100),
  category: CategoryIdSchema.default("unknown"),
  currentStage: DiagnosticStageSchema.default("understanding"),
  deviceOrSoftware: z.string().max(200).nullable().default(null),
  collectedFacts: z.array(z.string().max(300)).max(40).default([]),
  attemptedSteps: z.array(z.string().max(300)).max(30).default([]),
  messages: z.array(HistoryMessageSchema).max(50).default([]),
  userMessage: z
    .string()
    .trim()
    .min(1, "Please describe your technical issue before sending.")
    .max(2000, "Message is too long. Please keep it under 2,000 characters."),
  interactionType: InteractionTypeSchema.default("message"),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  interactionType?: InteractionType;
  selectedOption?: string;
  aiResponse?: FixFirstAIResponse;
}

export interface TroubleshootingSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  originalProblem: string;
  category: CategoryId;
  deviceOrSoftware: string | null;
  stage: DiagnosticStage;
  collectedFacts: string[];
  attemptedSteps: string[];
  diagnosis: FixFirstDiagnosis | null;
  summary: FixFirstSummary | null;
  safetyAlert: FixFirstSafetyAlert | null;
  messages: ChatMessage[];
}
