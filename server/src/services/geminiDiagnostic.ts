import { GoogleGenAI, type Content } from "@google/genai";
import {
  FixFirstAIResponseSchema,
  type ChatRequest,
  type FixFirstAIResponse,
  type FixFirstSafetyAlert,
  type FixFirstSummary,
} from "../../../shared/types.js";
import { FIXFIRST_SYSTEM_PROMPT } from "../prompts/fixfirstSystem.js";

export type DiagnosticErrorCode =
  | "AI_NOT_CONFIGURED"
  | "AI_INVALID_RESPONSE"
  | "AI_UNAVAILABLE";

export class DiagnosticError extends Error {
  readonly code: DiagnosticErrorCode;
  readonly statusCode: number;

  constructor(code: DiagnosticErrorCode, message: string, statusCode = 503) {
    super(message);
    this.name = "DiagnosticError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface DiagnosticEngine {
  generateTurn(input: ChatRequest): Promise<FixFirstAIResponse>;
  isConfigured(): boolean;
  getModel(): string;
}

const FIXFIRST_RESPONSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "stage",
    "category",
    "device_or_software",
    "message",
    "question",
    "diagnosis",
    "solution",
    "safety_alert",
    "summary",
    "new_collected_fact",
    "new_attempted_step",
  ],
  propertyOrdering: [
    "stage",
    "category",
    "device_or_software",
    "message",
    "question",
    "diagnosis",
    "solution",
    "safety_alert",
    "summary",
    "new_collected_fact",
    "new_attempted_step",
  ],
  properties: {
    stage: {
      type: "string",
      enum: [
        "understanding",
        "checking_causes",
        "narrowing_down",
        "diagnosis",
        "solving",
        "verifying",
        "resolved",
        "safety_halt",
        "off_topic",
      ],
    },
    category: {
      type: "string",
      enum: [
        "computers",
        "smartphones",
        "internet",
        "software",
        "other",
        "unknown",
      ],
    },
    device_or_software: {
      anyOf: [{ type: "string" }, { type: "null" }],
    },
    message: {
      type: "string",
      description: "Concise natural-language reply to display to the user.",
    },
    question: {
      anyOf: [
        {
          type: "object",
          additionalProperties: false,
          required: ["text", "why_asked", "options"],
          properties: {
            text: { type: "string" },
            why_asked: { type: "string" },
            options: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
        { type: "null" },
      ],
    },
    diagnosis: {
      anyOf: [
        {
          type: "object",
          additionalProperties: false,
          required: [
            "problem",
            "most_likely_cause",
            "confidence",
            "explanation",
            "evidence",
            "other_causes",
          ],
          properties: {
            problem: { type: "string" },
            most_likely_cause: { type: "string" },
            confidence: {
              type: "string",
              enum: ["low", "medium", "high"],
            },
            explanation: { type: "string" },
            evidence: {
              type: "array",
              items: { type: "string" },
            },
            other_causes: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
        { type: "null" },
      ],
    },
    solution: {
      anyOf: [
        {
          type: "object",
          additionalProperties: false,
          required: [
            "title",
            "steps",
            "verification_prompt",
            "allow_step_actions",
          ],
          properties: {
            title: { type: "string" },
            steps: {
              type: "array",
              items: { type: "string" },
            },
            verification_prompt: { type: "string" },
            allow_step_actions: { type: "boolean" },
          },
        },
        { type: "null" },
      ],
    },
    safety_alert: {
      anyOf: [
        {
          type: "object",
          additionalProperties: false,
          required: [
            "severity",
            "hazard_type",
            "title",
            "immediate_actions",
            "professional_referral",
          ],
          properties: {
            severity: {
              type: "string",
              enum: ["warning", "critical"],
            },
            hazard_type: { type: "string" },
            title: { type: "string" },
            immediate_actions: {
              type: "array",
              items: { type: "string" },
            },
            professional_referral: { type: "string" },
          },
        },
        { type: "null" },
      ],
    },
    summary: {
      anyOf: [
        {
          type: "object",
          additionalProperties: false,
          required: [
            "original_problem",
            "device_or_software",
            "category",
            "collected_answers",
            "most_likely_cause",
            "steps_attempted",
            "resolution_status",
            "resolution_note",
          ],
          properties: {
            original_problem: { type: "string" },
            device_or_software: { type: "string" },
            category: { type: "string" },
            collected_answers: {
              type: "array",
              items: { type: "string" },
            },
            most_likely_cause: { type: "string" },
            steps_attempted: {
              type: "array",
              items: { type: "string" },
            },
            resolution_status: {
              type: "string",
              enum: ["resolved", "unresolved", "professional_needed"],
            },
            resolution_note: { type: "string" },
          },
        },
        { type: "null" },
      ],
    },
    new_collected_fact: {
      anyOf: [{ type: "string" }, { type: "null" }],
    },
    new_attempted_step: {
      anyOf: [{ type: "string" }, { type: "null" }],
    },
  },
} as const;

const ACUTE_HAZARD_PATTERNS: Array<{
  pattern: RegExp;
  hazardType: string;
  title: string;
  actions: string[];
  referral: string;
}> = [
    {
      pattern:
        /\b(smoke|smoking|sparks?|sparking|flames?|fire|burning smell|smells? like burning|melting plastic)\b/i,
      hazardType: "Fire / Electrical Burn Hazard",
      title: "Stop using the device immediately — possible electrical or fire hazard",
      actions: [
        "Do not continue using or testing the device.",
        "If it is safe to do so without touching exposed wires or hot metal, turn off power at the wall outlet or circuit breaker.",
        "Keep flammable materials away and move to a well-ventilated space if there is smoke or fumes.",
        "If you see flames or persistent smoke, leave the area and contact local emergency services.",
      ],
      referral:
        "Have a certified electronics repair technician or licensed electrician inspect the device and outlet before powering it on again.",
    },
    {
      pattern:
        /\b(swollen battery|bulging battery|battery is swollen|battery puffed|leaking battery|hissing battery|battery puffing)\b/i,
      hazardType: "Damaged Lithium Battery Hazard",
      title: "Stop using and do not charge — swollen or damaged battery risk",
      actions: [
        "Unplug the charger immediately and power the device off if safe.",
        "Do NOT press, squeeze, puncture, bend, or attempt to remove the swollen battery yourself.",
        "Place the device on a non-flammable surface away from heat, sunlight, and anything combustible.",
      ],
      referral:
        "Take the device to an authorized repair center or certified electronics technician for safe battery removal and disposal.",
    },
    {
      pattern: /\b(electric shock|shocked me|tingling shock|exposed wir(e|es|ing)|frayed power cord)\b/i,
      hazardType: "Electric Shock Hazard",
      title: "Do not touch the device — electric shock risk",
      actions: [
        "Do not touch the device, metal casing, or damaged cable while plugged in.",
        "Turn off power at the main circuit breaker or wall switch before unplugging.",
        "Do not tape over or reuse a cord with exposed live wiring.",
      ],
      referral:
        "Have a licensed electrician inspect your power outlet and a qualified technician repair or replace the hardware.",
    },
    {
      pattern: /\b(gas leak|smell(s|ing)? gas|rotten egg smell)\b/i,
      hazardType: "Potential Gas Leak",
      title: "Possible gas leak — stop troubleshooting and leave the area",
      actions: [
        "Do not flip light switches, unplug appliances, or create any sparks.",
        "Open doors and windows if safe on your way out and evacuate everyone immediately.",
        "Call your local gas utility emergency line or emergency services from outside.",
      ],
      referral:
        "Wait for your gas utility or a licensed technician to inspect and clear the area before returning or using appliances.",
    },
  ];

export function detectAcuteHazard(text: string): FixFirstSafetyAlert | null {
  for (const entry of ACUTE_HAZARD_PATTERNS) {
    if (entry.pattern.test(text)) {
      return {
        severity: "critical",
        hazard_type: entry.hazardType,
        title: entry.title,
        immediate_actions: entry.actions,
        professional_referral: entry.referral,
      };
    }
  }
  return null;
}

export function buildConversationContents(request: ChatRequest): Content[] {
  const contents: Content[] = [];

  for (const msg of request.messages) {
    const role: "user" | "model" = msg.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts = [...(last.parts ?? []), { text: msg.content }];
    } else {
      contents.push({ role, parts: [{ text: msg.content }] });
    }
  }

  // Gemini expects conversation turns to begin with a user role.
  if (contents.length > 0 && contents[0]?.role === "model") {
    contents.unshift({
      role: "user",
      parts: [{ text: "Hello FixFirst, I need help troubleshooting an issue." }],
    });
  }

  const sessionStateContext = [
    `[SESSION CONTEXT]`,
    `Selected category: ${request.category}`,
    `Current stage: ${request.currentStage}`,
    `Device/Software known: ${request.deviceOrSoftware ?? "unknown"}`,
    `Interaction type: ${request.interactionType}`,
    `Collected facts so far: ${request.collectedFacts.length > 0
      ? request.collectedFacts.map((f, i) => `${i + 1}. ${f}`).join(" | ")
      : "none yet"
    }`,
    `Steps attempted so far: ${request.attemptedSteps.length > 0
      ? request.attemptedSteps.map((s, i) => `${i + 1}. ${s}`).join(" | ")
      : "none yet"
    }`,
    ``,
    `[USER MESSAGE]`,
    request.userMessage,
  ].join("\n");

  const last = contents[contents.length - 1];
  if (last && last.role === "user") {
    last.parts = [...(last.parts ?? []), { text: sessionStateContext }];
  } else {
    contents.push({
      role: "user",
      parts: [{ text: sessionStateContext }],
    });
  }

  return contents;
}

function buildFallbackSummary(
  response: FixFirstAIResponse,
  request: ChatRequest,
  status: FixFirstSummary["resolution_status"],
): FixFirstSummary {
  const facts = [...request.collectedFacts];
  if (response.new_collected_fact) {
    facts.push(response.new_collected_fact);
  }
  const steps = [...request.attemptedSteps];
  if (response.new_attempted_step) {
    steps.push(response.new_attempted_step);
  }
  const firstUserMsg =
    request.messages.find((m) => m.role === "user")?.content ??
    request.userMessage;

  return {
    original_problem:
      response.diagnosis?.problem ?? firstUserMsg.slice(0, 160),
    device_or_software:
      response.device_or_software ??
      request.deviceOrSoftware ??
      "Not specified",
    category: response.category,
    collected_answers: facts,
    most_likely_cause:
      response.diagnosis?.most_likely_cause ??
      response.safety_alert?.hazard_type ??
      "Under investigation",
    steps_attempted: steps,
    resolution_status: status,
    resolution_note: response.message,
  };
}

export function enforceResponseInvariants(
  parsed: FixFirstAIResponse,
  request: ChatRequest,
): FixFirstAIResponse {
  // Belt-and-suspenders acute hazard check in case model missed clear danger cues.
  const acuteHazard = detectAcuteHazard(request.userMessage);
  if (acuteHazard && parsed.stage !== "safety_halt") {
    const halted: FixFirstAIResponse = {
      ...parsed,
      stage: "safety_halt",
      message:
        "Please stop troubleshooting right away. What you described could be a serious safety hazard.",
      question: null,
      solution: null,
      safety_alert: parsed.safety_alert ?? acuteHazard,
    };
    halted.summary =
      halted.summary ??
      buildFallbackSummary(halted, request, "professional_needed");
    return halted;
  }

  if (parsed.stage === "safety_halt" || parsed.safety_alert !== null) {
    const safeAlert: FixFirstSafetyAlert = parsed.safety_alert ?? {
      severity: "critical",
      hazard_type: "Safety Concern",
      title: "Stop troubleshooting — professional inspection recommended",
      immediate_actions: [
        "Turn off and safely disconnect the device if you can do so without touching damaged wiring or hot components.",
        "Do not attempt internal hardware or electrical repairs.",
      ],
      professional_referral:
        "Please consult a qualified technician or manufacturer service center before using the device again.",
    };
    const halted: FixFirstAIResponse = {
      ...parsed,
      stage: "safety_halt",
      question: null,
      solution: null,
      safety_alert: safeAlert,
    };
    halted.summary =
      halted.summary ??
      buildFallbackSummary(halted, request, "professional_needed");
    return halted;
  }

  if (parsed.stage === "off_topic") {
    return {
      ...parsed,
      question: null,
      diagnosis: null,
      solution: null,
      safety_alert: null,
      summary: null,
      new_collected_fact: null,
      new_attempted_step: null,
    };
  }

  if (parsed.stage === "resolved" && !parsed.summary) {
    return {
      ...parsed,
      question: null,
      solution: null,
      summary: buildFallbackSummary(parsed, request, "resolved"),
    };
  }

  if (request.interactionType === "request_summary" && !parsed.summary) {
    return {
      ...parsed,
      summary: buildFallbackSummary(
        parsed,
        request,
        parsed.stage === "resolved" ? "resolved" : "unresolved",
      ),
    };
  }

  return parsed;
}

export function parseAndValidateModelOutput(
  rawText: string | undefined,
  request: ChatRequest,
): FixFirstAIResponse {
  if (!rawText || !rawText.trim()) {
    throw new DiagnosticError(
      "AI_INVALID_RESPONSE",
      "I'm having trouble connecting right now. Please try again.",
      502,
    );
  }

  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let jsonValue: unknown;
  try {
    jsonValue = JSON.parse(cleaned);
  } catch {
    throw new DiagnosticError(
      "AI_INVALID_RESPONSE",
      "I'm having trouble connecting right now. Please try again.",
      502,
    );
  }

  const result = FixFirstAIResponseSchema.safeParse(jsonValue);
  if (!result.success) {
    throw new DiagnosticError(
      "AI_INVALID_RESPONSE",
      "I'm having trouble connecting right now. Please try again.",
      502,
    );
  }

  return enforceResponseInvariants(result.data, request);
}

const DEFAULT_MODEL = "gemini-3.5-flash";
const FALLBACK_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-3-flash-preview",
  "gemini-3.7-flash",
] as const;

const PER_MODEL_TIMEOUT_MS = 9_000;
const SHORT_COOLDOWN_MS = 45_000;
const QUOTA_COOLDOWN_MS = 15 * 60_000;
const RETIRED_COOLDOWN_MS = 60 * 60_000;

export type GenerateContentCallable = (params: {
  model: string;
  contents: Content[];
  systemInstruction: string;
  responseJsonSchema: unknown;
  abortSignal: AbortSignal;
}) => Promise<{ text?: string }>;

interface CooldownEntry {
  until: number;
  reason: string;
  permanentUntilRestart?: boolean;
}

export class GeminiDiagnosticEngine implements DiagnosticEngine {
  private readonly getApiKey: () => string | undefined;
  private readonly getConfiguredModel: () => string;
  private readonly perModelTimeoutMs: number;
  private readonly customGenerate?: GenerateContentCallable;
  private readonly cooldowns = new Map<string, CooldownEntry>();
  private activeHealthyModel: string | null = null;

  constructor(options?: {
    apiKey?: string;
    model?: string;
    perModelTimeoutMs?: number;
    generateContent?: GenerateContentCallable;
  }) {
    this.getApiKey = () =>
      options?.apiKey ?? process.env.GEMINI_API_KEY?.trim();
    this.getConfiguredModel = () =>
      options?.model ?? (process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL);
    this.perModelTimeoutMs = options?.perModelTimeoutMs ?? PER_MODEL_TIMEOUT_MS;
    this.customGenerate = options?.generateContent;
  }

  isConfigured(): boolean {
    if (this.customGenerate) return true;
    const key = this.getApiKey();
    return Boolean(key && key !== "your_gemini_api_key_here");
  }

  getModel(): string {
    return this.activeHealthyModel ?? this.getConfiguredModel();
  }

  private getBasePool(): string[] {
    const envExtras = (process.env.GEMINI_FALLBACK_MODELS ?? "")
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);

    const ordered = [
      ...(this.activeHealthyModel ? [this.activeHealthyModel] : []),
      this.getConfiguredModel(),
      ...envExtras,
      ...FALLBACK_MODELS,
    ];

    return Array.from(new Set(ordered));
  }

  private getAvailableCandidates(now = Date.now()): string[] {
    const pool = this.getBasePool();
    const available = pool.filter((model) => {
      const entry = this.cooldowns.get(model);
      if (!entry) return true;
      if (now >= entry.until) {
        this.cooldowns.delete(model);
        return true;
      }
      return false;
    });

    if (available.length > 0) {
      return available;
    }

    // If every model hit a temporary cooldown, retry non-retired models once.
    return pool.filter((model) => !this.cooldowns.get(model)?.permanentUntilRestart);
  }

  private markCooldown(
    model: string,
    durationMs: number,
    reason: string,
    permanentUntilRestart = false,
  ) {
    this.cooldowns.set(model, {
      until: Date.now() + durationMs,
      reason,
      permanentUntilRestart,
    });
    if (this.activeHealthyModel === model) {
      this.activeHealthyModel = null;
    }
  }

  private async invokeModel(
    model: string,
    contents: Content[],
    apiKey: string | undefined,
  ): Promise<{ text?: string }> {
    const abortSignal = AbortSignal.timeout(this.perModelTimeoutMs);

    if (this.customGenerate) {
      return this.customGenerate({
        model,
        contents,
        systemInstruction: FIXFIRST_SYSTEM_PROMPT,
        responseJsonSchema: FIXFIRST_RESPONSE_JSON_SCHEMA,
        abortSignal,
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: this.perModelTimeoutMs },
    });

    return ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: FIXFIRST_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: FIXFIRST_RESPONSE_JSON_SCHEMA,
        temperature: 0.25,
        abortSignal,
      },
    });
  }

  async generateTurn(request: ChatRequest): Promise<FixFirstAIResponse> {
    const apiKey = this.getApiKey();
    if (!this.customGenerate && (!apiKey || apiKey === "your_gemini_api_key_here")) {
      throw new DiagnosticError(
        "AI_NOT_CONFIGURED",
        "I'm having trouble connecting right now. Please try again.",
        503,
      );
    }

    const contents = buildConversationContents(request);
    const candidates = this.getAvailableCandidates();
    let sawInvalidOutput = false;

    for (const model of candidates) {
      try {
        const response = await this.invokeModel(model, contents, apiKey);
        const validated = parseAndValidateModelOutput(response.text, request);

        if (this.activeHealthyModel !== model) {
          console.info(`[FixFirst] Active Gemini model -> "${model}"`);
          this.activeHealthyModel = model;
        }

        return validated;
      } catch (error) {
        if (error instanceof DiagnosticError && error.code === "AI_INVALID_RESPONSE") {
          sawInvalidOutput = true;
          console.warn(
            `[FixFirst] Model "${model}" returned invalid structured JSON; switching to next available model.`,
          );
          this.markCooldown(model, SHORT_COOLDOWN_MS, "invalid_json");
          continue;
        }

        if (error instanceof DiagnosticError) {
          throw error;
        }

        const apiErr = error as { status?: number; message?: string; name?: string };
        const status = apiErr?.status;
        const msg = apiErr?.message ?? "Unknown error";
        console.warn(
          `[FixFirst] Gemini request failed for model "${model}" (status=${status ?? apiErr?.name ?? "unknown"}): ${msg}`,
        );

        const isAuthError =
          status === 401 ||
          status === 403 ||
          /API_KEY_INVALID|API key not valid/i.test(msg);

        if (isAuthError) {
          break;
        }

        if (status === 404) {
          this.markCooldown(model, RETIRED_COOLDOWN_MS, "not_found", true);
          continue;
        }

        if (status === 429) {
          const isDailyQuota = /PerDay|daily|free_tier/i.test(msg);
          this.markCooldown(
            model,
            isDailyQuota ? QUOTA_COOLDOWN_MS : SHORT_COOLDOWN_MS,
            "rate_limited",
          );
          continue;
        }

        const isRetryableTransient =
          status === 500 ||
          status === 503 ||
          status === 504 ||
          status === undefined ||
          apiErr?.name === "AbortError" ||
          apiErr?.name === "TimeoutError";

        if (isRetryableTransient) {
          this.markCooldown(model, SHORT_COOLDOWN_MS, "transient_unavailable");
          continue;
        }

        break;
      }
    }

    if (sawInvalidOutput) {
      throw new DiagnosticError(
        "AI_INVALID_RESPONSE",
        "I'm having trouble connecting right now. Please try again.",
        502,
      );
    }

    throw new DiagnosticError(
      "AI_UNAVAILABLE",
      "I'm having trouble connecting right now. Please try again.",
      503,
    );
  }
}
