# MissedCall AI Frontend — Checklist

Spec: `requirements/PROJECT_REQUIREMENTS.md` (§7 pages). Companion repo: `missedcall-backend`.
Legend: `[ ]` pending · `[x]` done & verified · `[!]` blocked.

### Foundation

- [x] Next.js 15 + Tailwind 4, light/dark theme, accessible base components
- [x] Auth.js credentials; API token kept server-side; `/api/backend/*` proxy; middleware
- [x] Signed-in shell with badges (needs-you, open callbacks); onboarding redirect

### Pages (spec §7)

- [x] `/` landing: hero, how it works, ROI calculator, guardrails
- [x] `/login` (+ `/signup`)
- [x] `/onboarding` wizard: business, hours, staff, services (type templates), FAQ & greeting → mock number
- [x] `/dashboard`: KPIs 7/30 d with deltas, daily chart (+ table view), needs-you, activity
- [x] `/conversations`: status tabs, search, live list
- [x] `/conversations/[id]`: live thread (3 s), take over / hand back / reply, intent + slots side panel, tool calls
- [x] `/calendar`: week and day views per staff, booking details, manual booking
- [x] `/callbacks`: done/undone
- [x] `/settings/business`, `/services`, `/staff`, `/faq`, `/integrations`
- [x] `/reports`: summary + daily summaries
- [x] `/simulator`: pick business, "Call & miss", phone UI, agent internals
- [x] `/dev/inbox`: mock emails incl. the daily summary

### Quality

- [x] Unit tests (format, timezone labels, ROI, calendar layout, onboarding validation, simulator)
- [x] Playwright: simulator booking → calendar → dashboard KPIs update (spec §10) + takeover, pricing guardrail, onboarding, landing
- [x] Docker image (standalone, runtime config), compose on `missedcall-net`
- [x] CI: lint, typecheck, tests, build, Docker, e2e job (needs repo access, see backend `docs/portfolio.md`)
- [x] README with real screenshots
- [ ] Hero GIF / Loom (owner TODO)
