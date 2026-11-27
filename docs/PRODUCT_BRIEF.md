# FixFirst — Product Brief & Requirements

**Status:** Approved to build (MVP v1.0)  
**Target Users:** Everyday consumers, students, and non-technical users troubleshooting laptops, smartphones, Wi-Fi/connectivity, software, and household electronics.

## Core Decisions

- **No authentication for MVP (Confirmed):** Users start immediately; recent sessions persist in browser `localStorage`.
- **AI Provider (Recommended & Active):** Google Gemini API (`@google/genai`) configured via backend environment variables (`GEMINI_API_KEY`, default model `gemini-3.5-flash` with automatic fallback), returning structured JSON validated by Zod.
- **Diagnostic-First Behavior (Confirmed):** Follow `Understand -> Investigate -> Identify -> Solve -> Verify`. Ask strictly one main diagnostic question per turn with clickable quick replies and an inline "Why are you asking?" explanation.
- **Safety & Domain Guardrails (Confirmed):** Strictly reject unrelated non-troubleshooting topics. Immediately halt DIY steps for hazards (smoke, sparks, burning smells, electric shock, exposed wiring, swollen batteries, gas leaks) and direct users to safety actions and qualified professionals.
- **Included Scope (P0 + P1):**
  - **P0:** Welcome screen with 5 quick-start categories, active chat interface, Gemini diagnostic backend (`POST /api/chat`), one-question-at-a-time loop, quick replies, 4-stage diagnostic progress strip, honest Diagnosis card (confidence + evidence + alternatives), step-by-step Solution mode (`Done` / `Didn't work` / `I don't understand`), safety halts, resilient error/retry states.
  - **P1:** Technician-ready Troubleshooting Summary + Copy Summary button, localStorage recent sessions drawer (resume, copy summary, delete, clear all).
  - **Out of Scope:** Login/accounts, billing, human support escalation chat, voice input, image upload, backend database.

## Acceptance Criteria Mapping

1. Start without login via Welcome screen or category selection.
2. Natural-language problem intake + automatic broad category classification.
3. Strictly one diagnostic question per turn with clickable quick replies + free-text input + "Why are you asking?" disclosure.
4. Full session context retention without repeating answered questions.
5. Structured Diagnosis card distinguishing likely cause (Low/Medium/High confidence) from confirmed physical inspection.
6. Actionable numbered Solution steps with `Done`, `Didn't work`, and `I don't understand` adaptation.
7. Acute safety halt card for dangerous hazards.
8. Copyable Troubleshooting Summary and localStorage session history drawer.
9. Responsive mobile/desktop layout and graceful API error recovery without breaking UI.
