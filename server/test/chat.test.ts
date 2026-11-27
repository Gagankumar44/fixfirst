import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import {
  DiagnosticError,
  GeminiDiagnosticEngine,
  detectAcuteHazard,
  parseAndValidateModelOutput,
  type DiagnosticEngine,
} from "../src/services/geminiDiagnostic.js";
import type { ChatRequest, FixFirstAIResponse } from "../../shared/types.js";

const baseRequest: ChatRequest = {
  sessionId: "sess-test-1",
  category: "computers",
  currentStage: "understanding",
  deviceOrSoftware: null,
  collectedFacts: [],
  attemptedSteps: [],
  messages: [],
  userMessage: "My laptop is getting very hot.",
  interactionType: "message",
};

function makeFakeEngine(
  handler: (input: ChatRequest) => Promise<FixFirstAIResponse>,
): DiagnosticEngine {
  return {
    isConfigured: () => true,
    getModel: () => "gemini-2.5-flash",
    generateTurn: handler,
  };
}

describe("FixFirst API & Diagnostic Validation", () => {
  it("reports health status accurately", async () => {
    const app = createApp({
      diagnosticEngine: makeFakeEngine(async () => {
        throw new Error("unused");
      }),
    });
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      aiConfigured: true,
      provider: "gemini",
      model: "gemini-2.5-flash",
    });
  });

  it("rejects empty messages with HTTP 400", async () => {
    const app = createApp({
      diagnosticEngine: makeFakeEngine(async () => {
        throw new Error("should not call model");
      }),
    });

    const res = await request(app).post("/api/chat").send({
      ...baseRequest,
      userMessage: "   ",
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("INVALID_REQUEST");
  });

  it("returns structured diagnostic question from POST /api/chat", async () => {
    const mockTurn: FixFirstAIResponse = {
      stage: "checking_causes",
      category: "computers",
      device_or_software: "Laptop",
      message: "I can help look into that.",
      question: {
        text: "Does it get hot immediately after turning on, or only after using it for a while?",
        why_asked:
          "This helps separate a cooling fan or airflow issue from heavy background activity building up over time.",
        options: [
          "Immediately after startup",
          "After some usage",
          "Even when idle",
          "Not sure",
        ],
      },
      diagnosis: null,
      solution: null,
      safety_alert: null,
      summary: null,
      new_collected_fact: "Laptop overheats",
      new_attempted_step: null,
    };

    const app = createApp({
      diagnosticEngine: makeFakeEngine(async () => mockTurn),
    });

    const res = await request(app).post("/api/chat").send(baseRequest);
    expect(res.status).toBe(200);
    expect(res.body.stage).toBe("checking_causes");
    expect(res.body.question.options).toHaveLength(4);
    expect(res.body.question.why_asked).toContain("cooling fan");
  });

  it("handles AI unavailability gracefully with the PRD friendly message", async () => {
    const app = createApp({
      diagnosticEngine: makeFakeEngine(async () => {
        throw new DiagnosticError(
          "AI_UNAVAILABLE",
          "I'm having trouble connecting right now. Please try again.",
          503,
        );
      }),
    });

    const res = await request(app).post("/api/chat").send(baseRequest);
    expect(res.status).toBe(503);
    expect(res.body.message).toBe(
      "I'm having trouble connecting right now. Please try again.",
    );
  });

  it("rejects malformed AI JSON without crashing", () => {
    expect(() =>
      parseAndValidateModelOutput("{broken json", baseRequest),
    ).toThrow(DiagnosticError);
  });

  it("strips solution and enforces safety_halt when acute hazard is detected", () => {
    const unsafeCandidate = JSON.stringify({
      stage: "solving",
      category: "smartphones",
      device_or_software: "Smartphone",
      message: "Try restarting it.",
      question: null,
      diagnosis: null,
      solution: {
        title: "Press the battery",
        steps: ["Open the back cover"],
        verification_prompt: "Did it fit?",
        allow_step_actions: true,
      },
      safety_alert: null,
      summary: null,
      new_collected_fact: null,
      new_attempted_step: null,
    });

    const validated = parseAndValidateModelOutput(unsafeCandidate, {
      ...baseRequest,
      userMessage: "My phone has a swollen battery and smells strange",
    });

    expect(validated.stage).toBe("safety_halt");
    expect(validated.solution).toBeNull();
    expect(validated.safety_alert).not.toBeNull();
    expect(validated.safety_alert?.severity).toBe("critical");
  });

  it("does not false-trigger acute hazards on normal overheating complaints", () => {
    expect(detectAcuteHazard("My laptop gets warm when watching videos")).toBeNull();
  });

  it("switches to next available model on 429/503/invalid JSON and sticks to healthy model", async () => {
    const calledModels: string[] = [];
    const validPayload = JSON.stringify({
      stage: "checking_causes",
      category: "computers",
      device_or_software: "Laptop",
      message: "Let's check when it heats up.",
      question: {
        text: "Does it happen during light browsing?",
        why_asked: "Helps identify background CPU load.",
        options: ["Yes", "No", "Not sure"],
      },
      diagnosis: null,
      solution: null,
      safety_alert: null,
      summary: null,
      new_collected_fact: "Laptop heats up",
      new_attempted_step: null,
    });

    const engine = new GeminiDiagnosticEngine({
      model: "gemini-3.5-flash",
      generateContent: async ({ model }) => {
        calledModels.push(model);
        if (model === "gemini-3.5-flash") {
          const err = new Error("GenerateRequestsPerDayPerProjectPerModel-FreeTier exceeded");
          (err as { status?: number }).status = 429;
          throw err;
        }
        if (model === "gemini-3.1-flash-lite") {
          return { text: "{invalid json" };
        }
        if (model === "gemini-flash-lite-latest" || model === "gemini-3.8-flash") {
          const err = new Error("high demand");
          (err as { status?: number }).status = 503;
          throw err;
        }
        return { text: validPayload };
      },
    });

    const turn1 = await engine.generateTurn(baseRequest);
    expect(turn1.stage).toBe("checking_causes");
    expect(calledModels).toEqual([
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-3.8-flash",
      "gemini-flash-latest",
    ]);
    expect(engine.getModel()).toBe("gemini-flash-latest");

    // Next turn goes straight to the healthy pinned model without retrying failed ones
    calledModels.length = 0;
    const turn2 = await engine.generateTurn(baseRequest);
    expect(turn2.stage).toBe("checking_causes");
    expect(calledModels).toEqual(["gemini-flash-latest"]);
  });

  it("fails fast on authentication errors without burning fallback pool", async () => {
    const calledModels: string[] = [];
    const engine = new GeminiDiagnosticEngine({
      model: "gemini-3.5-flash",
      generateContent: async ({ model }) => {
        calledModels.push(model);
        const err = new Error("API key not valid");
        (err as { status?: number }).status = 401;
        throw err;
      },
    });

    await expect(engine.generateTurn(baseRequest)).rejects.toThrow(DiagnosticError);
    expect(calledModels).toEqual(["gemini-3.5-flash"]);
  });
});
