# Decisions

One line per decision, with the reason.

- Separate repository from `missedcall-backend` (owner's layout): the spec's single Next.js full-stack app is split, and this repo holds every page from spec §7. API types are duplicated in `src/lib/types.ts`; nothing is shared.
- The spec is at `requirements/PROJECT_REQUIREMENTS.md` (owner's layout).
- Auth.js v5 (`next-auth@5.0.0-beta.32`, pinned) with the credentials provider, as the spec asks. `authorize()` calls the backend's `/api/auth/login` (or `/register`) and receives a short-lived API token that lives only inside the encrypted Auth.js JWT cookie; the session object the browser can read never contains it.
- The browser talks only to this app. `/api/backend/*` is a same-origin Route Handler proxy that reads the token server-side (`getToken`) and forwards it as `Authorization: Bearer`. No CORS, no token in JavaScript.
- The backend URL (`API_INTERNAL_URL`) is read at runtime by the proxy, not baked into rewrites at build time, so one Docker image runs in any environment.
- Middleware protects everything except `/`, `/login`, `/signup`, `/simulator` and `/api/*`; the signed-in layout sends owners without a business to `/onboarding`.
- `/signup` is added beside the spec's pages so a brand-new owner can reach the onboarding wizard; the seeded demo owners skip it.
- Live updates use polling (the spec allows polling or SSE): the open thread every 3 s, the inbox every 5 s, the simulator every 0.6 s while the caller waits for a reply (2.5 s otherwise). Simple, cache-friendly and robust behind proxies.
- All times are rendered in the business's timezone with Luxon, whatever the viewer's browser timezone is (tested).
- The calendar is a small custom grid (week = one column per day, day = one column per staff member) with overlap lanes computed in `src/lib/calendar.ts`, instead of a calendar library: the needs are narrow and the layout logic is unit-tested. Completed appointments stay visible (dimmed).
- Charts use Recharts with the validated categorical palette (`--series-1/2`, checked with the dataviz validator for light and dark surfaces): one y-axis (both series are counts), a legend, a tooltip and a table view. Report breakdowns are single-hue bars, sorted.
- The Phone Simulator is public (no login) so recruiters can try it instantly; the fake caller number is random and remembered per browser in `localStorage` (wrapped in try/catch).
- Dev-inbox emails render in a sandboxed `iframe` (`sandbox=""`), so email HTML can't run scripts or reach the page.
- Manual bookings pick from the backend's real open times (`/api/availability`), so staff can't create a clash either.
- Host port 3040 (API 4040) to avoid clashing with the other portfolio projects; the compose file joins the backend's `missedcall-net`.
- Pinned majors: Next 15.5, React 19, TypeScript 5.9, Zod 3.25, Vitest 3, Tailwind 4 (same as the earlier projects).
- Playwright runs against a seeded stack; every test uses a fresh random caller number, so tests are independent of each other and of the seed.
- Items that need the owner's accounts (live demo, recordings, CI token for cross-repo e2e on private repos) are tracked in the backend's `docs/portfolio.md`.
