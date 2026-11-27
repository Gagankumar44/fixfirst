# FixFirst — System Architecture & API Contract

## Workspace Layout

- `shared/types.ts` — Shared Zod schemas and TypeScript contracts for requests, structured AI responses, and session storage.
- `server/` — Express 5 TypeScript backend (`POST /api/chat`, `GET /api/health`) integrating `@google/genai`.
- `client/` — Vite + React 19 + TypeScript + Tailwind CSS v4 SPA with `localStorage` persistence.

## Data Flow

```text
User Input / Quick Reply / Step Feedback
  -> React Chat State + Session Context
  -> POST /api/chat (validated by Zod)
  -> Gemini API (@google/genai, responseMimeType: application/json + responseJsonSchema)
  -> Server Zod Validation & Safety Invariant Check
  -> Structured FixFirstAIResponse JSON
  -> React UI renders Question / Diagnosis / Solution / Safety Alert / Summary
  -> Persisted to localStorage
```

## API Endpoints

### `GET /api/health`
Returns `{ ok: true, aiConfigured: boolean, provider: "gemini", model: string }`.

### `POST /api/chat`
Request body:
- `sessionId`: string
- `category`: `"computers" | "smartphones" | "internet" | "software" | "other" | "unknown"`
- `currentStage`: current diagnostic stage
- `deviceOrSoftware`: optional string
- `collectedFacts`: string[] (key answers gathered so far)
- `attemptedSteps`: string[] (steps tried so far)
- `messages`: recent `{ role: "user" | "assistant", content: string }[]`
- `userMessage`: non-empty trimmed user message
- `interactionType`: `"message" | "quick_reply" | "step_done" | "step_failed" | "step_confused" | "request_summary"`

Response body:
Validated `FixFirstAIResponse` containing `stage`, `category`, `device_or_software`, `message`, optional `question` (with `why_asked` and `options`), optional `diagnosis`, optional `solution`, optional `safety_alert`, optional `summary`, and `collected_fact` / `attempted_step` updates.

## Security & Resilience

- `GEMINI_API_KEY` stays strictly server-side in `.env` (never bundled into `client/`).
- Request bodies are bounded and validated via Zod before calling Gemini.
- Malformed or unavailable model responses return clean HTTP `502`/`503` JSON errors with the friendly retry message; the client preserves the user's message for one-click retry.
- If `safety_alert` is returned, the server enforces `stage: "safety_halt"` and clears `solution` so unsafe DIY instructions are never shown.
