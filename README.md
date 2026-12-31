# MissedCall AI — web app

The owner dashboard and Phone Simulator for **MissedCall AI**, an AI receptionist that texts back
missed callers within seconds, answers their questions from the business's own data and books
appointments without double-booking.

This repo is the Next.js front end. The API, worker, booking agent and guardrails live in
[`missedcall-backend`](https://github.com/Md-Huzaifa-Islam/missedcall-backend), whose README has
the architecture, sequence diagram, guardrails and real-Twilio setup.

> **Demo:** live URL and walkthrough video: TODO (owner). Run it locally in two commands below.

![Phone Simulator: a missed caller books a haircut while the agent's tool calls are shown](docs/screenshots/simulator.png)

## What's in it

| Page                     | What it does                                                                                                                                                                                                                                                                                         |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                      | Landing page with a missed-call ROI calculator                                                                                                                                                                                                                                                       |
| `/simulator`             | **Try it without an account.** Pick a business, "Call & miss", then text as the customer. Or switch to **Voice call** and talk to the AI receptionist (browser speech, or type). The side panel shows the agent's detected intent, collected details and every tool call with arguments and results. |
| `/dashboard`             | Missed calls, conversations, response rate, bookings recovered, recovered revenue, first-response time (7/30 days, vs the previous period)                                                                                                                                                           |
| `/conversations`         | Live inbox (SMS and **Call** conversations, with call summary and recording); open a thread to **take over** (pauses the AI), reply as staff, and **hand back**                                                                                                                                      |
| `/calendar`              | Week and day views per staff member; booking details; manual booking from real open times                                                                                                                                                                                                            |
| `/callbacks`, `/reports` | Callback list; outcome reports and the 7 PM daily summaries                                                                                                                                                                                                                                          |
| `/settings/*`            | Business, greeting, opening hours, services, staff hours, FAQ, integrations (Twilio webhooks, Vapi voice agent, Google Calendar)                                                                                                                                                                     |
| `/onboarding`            | Five-step setup wizard for a new business; assigns a phone number                                                                                                                                                                                                                                    |
| `/dev/inbox`             | Emails the mock provider "sent" (booking alerts, hand-offs, daily summaries)                                                                                                                                                                                                                         |

| Dashboard                                           | Conversation with takeover                             |
| --------------------------------------------------- | ------------------------------------------------------ |
| ![Dashboard](docs/screenshots/dashboard.png)        | ![Conversation](docs/screenshots/conversation.png)     |
| **Calendar**                                        | **Reports**                                            |
| ![Calendar](docs/screenshots/calendar.png)          | ![Reports](docs/screenshots/reports.png)               |
| **Voice call in the simulator**                     | **The call in the owner inbox**                        |
| ![Voice call](docs/screenshots/voice-simulator.png) | ![Call in the inbox](docs/screenshots/voice-inbox.png) |
| **Daily summary in the dev inbox**                  | **Landing page**                                       |
| ![Dev inbox](docs/screenshots/dev-inbox.png)        | ![Landing](docs/screenshots/landing.png)               |

## Run it (Docker, zero API keys)

```bash
# 1. Backend (creates the missedcall-net network), then demo data
git clone https://github.com/Md-Huzaifa-Islam/missedcall-backend && cd missedcall-backend
docker compose up -d --build --wait && pnpm seed && cd ..

# 2. This app
git clone https://github.com/Md-Huzaifa-Islam/missedcall-frontend && cd missedcall-frontend
docker compose up -d --build --wait
```

Open <http://localhost:3040>. Demo logins (also one click on the sign-in page):
`owner@glowstudio.dev` / `Demo1234!` (salon) and `owner@brightsmile.dev` / `Demo1234!` (dental).
The simulator needs no login.

Local development instead of Docker: `cp .env.example .env`, `pnpm install`, `pnpm dev` (needs
the backend on `localhost:4040`).

## How it's built

- **Next.js 15** (App Router), React 19, Tailwind 4, Radix primitives, TanStack Query, Recharts, Luxon.
- **Auth.js (credentials).** The backend checks the password and returns a short-lived API token. It
  is stored only inside the encrypted Auth.js cookie. The browser calls `/api/backend/*`, a
  same-origin Route Handler that adds the token server-side. No token in JavaScript, no CORS.
- **Live updates by polling** (thread 3 s, inbox 5 s, simulator 0.6 s while a reply is pending).
- **Business timezone everywhere**: every time is rendered in the business's zone, not the viewer's.
- Decisions and their reasons: [`DECISIONS.md`](DECISIONS.md).

## Tests

```bash
pnpm lint && pnpm typecheck && pnpm test   # 15 unit tests
pnpm test:e2e                              # 6 Playwright flows against a running, seeded stack
```

The Playwright suite covers the spec's acceptance flow: **a simulator conversation becomes a
booking, the booking appears in the calendar and the dashboard's "bookings recovered" goes up by
one**, plus owner takeover and hand-back, the no-invented-price guardrail, onboarding and auth
redirects. Each test uses a fresh caller number, so runs don't depend on each other.

CI runs lint, typecheck, unit tests, the production build and the Docker build. The e2e job
checks out the backend repo, boots and seeds it, and runs Playwright; on private repos it needs a
`BACKEND_REPO_TOKEN` secret and the `E2E_WITH_TOKEN=true` variable.

`node scripts/screenshots.mjs` regenerates the screenshots above from a running stack.
