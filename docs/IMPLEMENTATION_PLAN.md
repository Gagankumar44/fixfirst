# FixFirst — Implementation Plan

1. **Workspace & Tooling Setup**
   - Root `package.json` with React, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React, Express 5, `@google/genai`, Zod, `dotenv`, `tsx`, `concurrently`, and `vitest`.
   - Separate `tsconfig` setup for strict TypeScript checking on server, shared, and client code.
   - `.env.example` and `.gitignore`.

2. **Shared Contract (`shared/types.ts`)**
   - Define `CategoryId`, `DiagnosticStage`, `ChatRequestSchema`, `FixFirstAIResponseSchema`, and `TroubleshootingSession` types.

3. **Backend Diagnostic Engine (`server/`)**
   - Strict FixFirst system prompt encoding domain restrictions, 5-stage diagnostic flow, honesty rules, and safety halts.
   - `@google/genai` service enforcing JSON Schema output, Zod validation, and safety invariants.
   - Express app (`GET /api/health`, `POST /api/chat`) with error-handling middleware and unit/integration tests.

4. **Frontend Application (`client/`)**
   - Welcome Screen with category quick-start and composer.
   - Active Chat UI with sticky header, 4-stage Diagnostic Progress indicator, Message bubbles, inline "Why are you asking?" disclosure, Quick Replies, Safety Alert card, Diagnosis card, Solution card (`Done` / `Didn't work` / `I don't understand`), Summary card with Copy button, and History slide-over drawer backed by `localStorage`.

5. **Verification**
   - Run TypeScript typechecks (`tsc --noEmit`), backend & frontend tests (`vitest`), production Vite build (`vite build`), and live UI verification via browser/DevTools.
