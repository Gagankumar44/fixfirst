import type { ChatRequest, FixFirstAIResponse } from "../../../shared/types";

export interface HealthStatus {
  ok: boolean;
  aiConfigured: boolean;
  provider: string;
  model: string;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = "API_ERROR", status = 500) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

export async function checkApiHealth(): Promise<HealthStatus | null> {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) return null;
    return (await res.json()) as HealthStatus;
  } catch {
    return null;
  }
}

export async function sendChatTurn(
  payload: ChatRequest,
  signal?: AbortSignal,
): Promise<FixFirstAIResponse> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 65_000);

  if (signal) {
    signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const fallbackMessage =
        "I'm having trouble connecting right now. Please try again.";
      throw new ApiClientError(
        typeof data?.message === "string" && data.message.trim()
          ? data.message
          : fallbackMessage,
        typeof data?.error === "string" ? data.error : "API_ERROR",
        response.status,
      );
    }

    return data as FixFirstAIResponse;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    throw new ApiClientError(
      "I'm having trouble connecting right now. Please try again.",
      "NETWORK_ERROR",
      0,
    );
  } finally {
    window.clearTimeout(timeout);
  }
}
