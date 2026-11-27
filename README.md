# FixFirst

FixFirst is an AI-powered diagnostic troubleshooting web application built with **React**, **TypeScript**, **Tailwind CSS**, **Express**, and the **Google Gemini API** (`@google/genai`).

Instead of jumping straight to generic advice, FixFirst follows a guided diagnostic workflow:

**Understand -> Investigate -> Identify -> Solve -> Verify**

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a local environment file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Then set your `GEMINI_API_KEY` inside `.env`. Never commit `.env` to version control.

3. Start the frontend and backend together in development mode:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001`

## Scripts

- `npm run dev` — Run Express backend + Vite React frontend concurrently
- `npm run typecheck` — Run strict TypeScript checks on client, server, and shared code
- `npm test` — Run backend API and frontend UI Vitest suites
- `npm run build` — Build frontend bundle and compile server TypeScript into `dist/`
- `npm start` — Run compiled production server (serves built `dist/client` automatically)

## Documentation

See [docs/](docs/) for product brief, system architecture, visual design tokens, and implementation plan.
