# FixFirst — Visual Direction & Design System

## Design Philosophy

FixFirst follows a **quiet repair-bench** aesthetic: clear, trustworthy, and uncluttered, prioritizing legibility and calm forward momentum over SaaS marketing gloss.

## Color Tokens

- `--bg-canvas`: `#F7F8FA` — Soft neutral paper-grey viewport canvas.
- `--bg-surface`: `#FFFFFF` — Elevated message, diagnosis, solution, and composer surfaces.
- `--bg-subtle`: `#EFF2F6` — User message bubble, idle quick-reply surface, and muted tags.
- `--ink-primary`: `#111827` — High-contrast primary copy and headings.
- `--ink-secondary`: `#4B5563` — Explanatory copy, metadata, and helper captions.
- `--accent-primary`: `#1D4ED8` — Restrained diagnostic cobalt for active actions and progress states.
- `--accent-soft`: `#EFF6FF` — Tinted highlight for selected categories and active diagnostic focus.
- `--border-subtle`: `#E5E7EB` — Hairline structural dividers and card framing.
- `--status-danger`: `#B91C1C` — Safety alert warnings and acute hazard stop states.
- `--status-caution`: `#B45309` — Medium/low confidence and caution states.

## Typography & Layout

- **Primary Font:** `Plus Jakarta Sans` (with system UI fallback) for clear, friendly readability.
- **Monospace Font:** `JetBrains Mono` strictly for keyboard shortcuts and technical key combinations inside steps.
- **Line Width:** Centered `740px` max reading column; body copy constrained under `75ch`.
- **Three Single-Page States:**
  1. **Welcome Screen:** Centered prompt hero, multi-line composer, and 5 clean category quick-starters.
  2. **Active Chat:** Compact sticky header (Brand + History drawer trigger + New Chat), 4-step diagnostic progress strip, scrollable thread, pinned bottom composer.
  3. **Diagnosis & Solution Inline Cards:** Embedded directly inside the conversation stream so the user never leaves the thread.

## Motion Principles

- Custom ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`) for UI entrances and drawer slides (`cubic-bezier(0.32, 0.72, 0, 1)`).
- Tactile `:active` press scale (`0.97`, `160ms`) on interactive buttons and quick replies.
- Reduced motion respected via `@media (prefers-reduced-motion: reduce)`.
