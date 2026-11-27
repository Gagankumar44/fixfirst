import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { formatSummaryClipboardText } from "../src/lib/storage";
import type {
  FixFirstAIResponse,
  TroubleshootingSession,
} from "../../shared/types";

describe("FixFirst UI Flow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Welcome screen with 5 quick-start categories and disables empty submit", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ok: true,
          aiConfigured: true,
          provider: "gemini",
          model: "gemini-2.5-flash",
        }),
      }),
    );

    render(<App />);

    expect(
      screen.getByText("What's troubling your device today?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Computers & Laptops")).toBeInTheDocument();
    expect(screen.getByText("Smartphones")).toBeInTheDocument();
    expect(screen.getByText("Internet & Connectivity")).toBeInTheDocument();
    expect(screen.getByText("Software & Apps")).toBeInTheDocument();
    expect(screen.getByText("Other Devices")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", {
      name: "Start troubleshooting",
    });
    expect(submitBtn).toBeDisabled();

    // Selecting a category displays clickable starter symptoms
    fireEvent.click(screen.getByRole("button", { name: "Smartphones" }));
    expect(
      screen.getByText("My phone battery is draining very quickly"),
    ).toBeInTheDocument();
  });

  it("runs a diagnostic conversation with quick replies, Why are you asking?, Diagnosis, Solution, and Retry on error", async () => {
    const firstTurn: FixFirstAIResponse = {
      stage: "checking_causes",
      category: "computers",
      device_or_software: "Laptop",
      message: "I can help investigate that.",
      question: {
        text: "Does it get hot right after startup or after using it for a while?",
        why_asked:
          "This helps separate hardware airflow from heavy background software.",
        options: ["Immediately after startup", "After some usage", "Not sure"],
      },
      diagnosis: null,
      solution: null,
      safety_alert: null,
      summary: null,
      new_collected_fact: "Laptop overheating reported",
      new_attempted_step: null,
    };

    const secondTurn: FixFirstAIResponse = {
      stage: "solving",
      category: "computers",
      device_or_software: "Windows Laptop",
      message: "I have narrowed down a likely cause.",
      question: null,
      diagnosis: {
        problem: "Laptop overheating",
        most_likely_cause: "High CPU usage from background applications",
        confidence: "medium",
        explanation:
          "Warmth during normal usage can point to background apps using excessive CPU.",
        evidence: ["Gets hot after some usage"],
        other_causes: ["Blocked air vents", "Dust buildup"],
      },
      solution: {
        title: "Check Task Manager CPU usage",
        steps: [
          "Press Ctrl + Shift + Esc to open Task Manager.",
          "Check the Processes tab for high CPU usage.",
        ],
        verification_prompt: "Did closing unnecessary high-CPU apps help?",
        allow_step_actions: true,
      },
      safety_alert: null,
      summary: null,
      new_collected_fact: "Heats up after some usage",
      new_attempted_step: null,
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          aiConfigured: true,
          provider: "gemini",
          model: "gemini-2.5-flash",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => firstTurn,
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({
          error: "AI_UNAVAILABLE",
          message: "I'm having trouble connecting right now. Please try again.",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => secondTurn,
      });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const input = screen.getByPlaceholderText(
      "Describe your technical problem...",
    );
    fireEvent.change(input, {
      target: { value: "My laptop is getting very hot" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Start troubleshooting" }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(
          "Does it get hot right after startup or after using it for a while?",
        ),
      ).toBeInTheDocument();
    });

    // Test "Why are you asking?" disclosure
    fireEvent.click(screen.getByText("Why are you asking?"));
    expect(
      screen.getByText(
        "This helps separate hardware airflow from heavy background software.",
      ),
    ).toBeInTheDocument();

    // Click a quick reply which triggers a simulated 503 error
    fireEvent.click(screen.getByRole("button", { name: "After some usage" }));

    await waitFor(() => {
      expect(
        screen.getByText(
          "I'm having trouble connecting right now. Please try again.",
        ),
      ).toBeInTheDocument();
    });

    // Retry without duplicating the message
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(screen.getByText("Diagnosis complete")).toBeInTheDocument();
    });

    expect(
      screen.getByText("High CPU usage from background applications"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Didn't work" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "I don't understand" }),
    ).toBeInTheDocument();

    // Verify session was persisted to localStorage and appears in History drawer
    fireEvent.click(screen.getByRole("button", { name: /History/i }));
    expect(screen.getByText("Recent sessions")).toBeInTheDocument();
    expect(
      screen.getAllByText("My laptop is getting very hot").length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("renders SafetyAlertCard and resets session on New Chat", async () => {
    const safetyTurn: FixFirstAIResponse = {
      stage: "safety_halt",
      category: "smartphones",
      device_or_software: "Smartphone",
      message: "Please stop troubleshooting right away.",
      question: null,
      diagnosis: null,
      solution: null,
      safety_alert: {
        severity: "critical",
        hazard_type: "Damaged Lithium Battery Hazard",
        title: "Stop using and do not charge — swollen or damaged battery risk",
        immediate_actions: [
          "Unplug the charger immediately and power off if safe.",
          "Do NOT press or puncture the battery.",
        ],
        professional_referral: "Take the phone to an authorized repair center.",
      },
      summary: null,
      new_collected_fact: null,
      new_attempted_step: null,
    };

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            ok: true,
            aiConfigured: true,
            provider: "gemini",
            model: "gemini-2.5-flash",
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => safetyTurn,
        }),
    );

    render(<App />);

    const input = screen.getByPlaceholderText(
      "Describe your technical problem...",
    );
    fireEvent.change(input, {
      target: { value: "My phone battery is swollen and hot" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Start troubleshooting" }),
    );

    await waitFor(() => {
      expect(
        screen.getByText("Damaged Lithium Battery Hazard"),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("Safety stop — ordinary troubleshooting halted"),
    ).toBeInTheDocument();

    // New Chat resets back to welcome screen
    fireEvent.click(screen.getByRole("button", { name: "New Chat" }));
    expect(
      screen.getByText("What's troubling your device today?"),
    ).toBeInTheDocument();
  });

  it("formats technician-ready clipboard summary text", () => {
    const sampleSession: TroubleshootingSession = {
      id: "sess-1",
      createdAt: "2026-11-27T10:00:00.000Z",
      updatedAt: "2026-11-27T10:05:00.000Z",
      originalProblem: "Wi-Fi keeps dropping",
      category: "internet",
      deviceOrSoftware: "Home Wi-Fi Router",
      stage: "resolved",
      collectedFacts: ["Drops every 10 minutes on 5GHz band"],
      attemptedSteps: ["Restarted router and switched to 2.4GHz — resolved"],
      diagnosis: {
        problem: "Frequent Wi-Fi disconnects",
        most_likely_cause: "Weak 5GHz signal range through thick walls",
        confidence: "high",
        explanation: "5GHz drops at distance.",
        evidence: ["Drops every 10 minutes"],
        other_causes: ["Outdated router firmware"],
      },
      summary: null,
      safetyAlert: null,
      messages: [],
    };

    const text = formatSummaryClipboardText(sampleSession);
    expect(text).toContain("Original Problem: Wi-Fi keeps dropping");
    expect(text).toContain("Device / Software: Home Wi-Fi Router");
    expect(text).toContain("Resolution Status: Resolved");
    expect(text).toContain("Weak 5GHz signal range through thick walls");
  });
});
