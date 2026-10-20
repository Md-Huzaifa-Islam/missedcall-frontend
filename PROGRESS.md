# Progress

## Phase 1 — Scaffold & auth (2026-10-21)

- Done: Next.js 15 app, Tailwind 4 theme (teal brand, light/dark), Auth.js v5 credentials against the backend, server-side token proxy (`/api/backend/*`), route-protecting middleware, app shell, health route.

## Phase 2 — Owner app (2026-10-21)

- Done: dashboard (6 KPI tiles with period deltas, missed calls vs bookings chart with table view, needs-you list, activity), conversation inbox (status tabs with counts, search, pagination, live), conversation detail (live thread, missed-call markers, take over / hand back / reply / close, collected details, bookings, agent tool calls with args and results), calendar (week/day per staff, overlap lanes, booking dialog with cancel/complete, manual booking from real availability, deep link from notifications), callbacks, reports (KPIs, intents, top services, outcomes, guardrail blocks, daily summaries + "send today's now"), dev inbox (sandboxed email preview), settings (business + greeting + hours, services, staff with hours, FAQ, integrations with copyable Twilio webhooks and Google connect), onboarding wizard (5 steps, templates per business type), landing page with ROI calculator, Phone Simulator with agent-internals panel.

## Phase 3 — Tests, Docker, CI (2026-10-21)

- Done: 15 unit tests (formatting, timezone labels, ROI, calendar layout, onboarding validation, simulator helpers); 6 Playwright flows (simulator booking → calendar → dashboard KPI +1; takeover/hand-back; no invented price; landing/ROI/auth redirect; onboarding; onboarding validation); Dockerfile (standalone, runtime config), compose on `missedcall-net`, CI (lint, typecheck, unit, build, Docker build, e2e against the real backend when repo access allows).
- Visual review with real screenshots found and fixed: page jumping on auto-scroll, wrapping KPI labels, overflowing status badges, completed bookings missing from the calendar (backend filter), off-brand email button, empty hero.
- Verified: lint, typecheck, 15 unit tests, production build, 6/6 Playwright flows against the Docker image (run twice, stable).

## Final verification (2026-10-21)
- Clean-room run from fresh GitHub clones of both repos: backend compose + seed + `pnpm smoke`, web image built, Playwright 6/6 passed against the fresh stack.
