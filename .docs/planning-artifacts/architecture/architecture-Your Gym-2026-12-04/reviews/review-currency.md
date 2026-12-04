---
review: currency
target: ARCHITECTURE-SPINE.md (RepRoute, 2026-12-04)
lens: Were committed decisions web-checked against current versions, live docs and platform reality?
checked: 2026-12-04 (npm registry, PyPI JSON API, endoflife.date, vendor docs)
summary: 13 confirmed, 5 outdated, 6 gaps/unverified (decisions resting on unstated or unchecked platform behavior)
---

# Currency review: RepRoute Architecture Spine

Method: I pulled live `latest` versions from registry.npmjs.org and pypi.org on 2026-12-04, then checked platform claims against the vendor docs. The memlog `(version)` entries were used as the baseline for what the spine had already checked.

## A. Stack table

| # | Row | Spine says | Live (2026-12-04) | Verdict | Sev |
|---|---|---|---|---|---|
| A1 | Next.js | 16.x (16.3 latest found) | **16.5.0** (published 2026-12-02); 16.4.0 2026-10-06; 16.x is Active LTS, 15.x Maintenance LTS until 2027-01-31; no 17 | Range confirmed; "16.3 latest" is **outdated** | low |
| A2 | React | 19.x | 19.3.1 | Confirmed | — |
| A3 | TypeScript | 5.x | **7.0.2** is `latest` (native Go compiler, 2026-07-08); 6.0.3 is the last 6.x; 5.x is two majors behind | **Outdated / not checked** | medium |
| A4 | Tailwind CSS | 4.x | 4.3.5 | Confirmed | — |
| A5 | Serwist | 9.x (≥ 9.4) | 9.6.0 (`serwist`, `@serwist/next`, `@serwist/turbopack`); 10.0.0-preview.14 under `preview` | Confirmed (but see B1) | low |
| A6 | Dexie / dexie-react-hooks | 4.4.x / 4.x | 4.4.7 / 4.4.0 | Confirmed | — |
| A7 | Vitest, Playwright | "current" | Vitest 5.1.2, @playwright/test 1.65.2 | Unpinned; now confirmed | low |
| A8 | Python | 3.12 (uv) | 3.15 (2026-10-09) and 3.14 are current; 3.12 gets security fixes only (EOL 2028-10) | Works, but **dated** for a greenfield project | low |
| A9 | FastAPI | 0.163.x | **0.165.1** (2026-12-03); 0.164.0 and 0.165.0 came out 2026-11-18 | **Outdated** (0.x minor releases can carry breaking changes) | medium |
| A10 | SQLAlchemy + asyncpg, Alembic | "2.x" for all | SQLAlchemy 2.1.9, asyncpg 0.32.0, Alembic 1.20.1 | SQLAlchemy is confirmed. The row reads as if all three are 2.x, which is **wrong** for asyncpg and Alembic | low |
| A11 | Pydantic | 2.x | 2.14.4 | Confirmed | — |
| A12 | pydantic-ai-slim[openrouter] | current (pin at scaffold) | **2.78.0** (2026-12-02). The `openrouter` extra exists. `OpenRouterModel` and `OpenRouterProvider` are in `pydantic_ai.models/providers.openrouter`; the key comes from `OPENROUTER_API_KEY` | Now confirmed; version was unpinned | low |
| A13 | pywebpush | 2.5.x | 2.5.0 (2026-08-30) is still the latest | Confirmed | — |
| A14 | PostgreSQL / Supabase, Railway | — | See B4 and B3 | Gaps | — |
| A15 | (missing) Node.js runtime | not listed | Next 16 needs Node ≥ 20.9. Node 24 and 26 are LTS; 26.14 is the newest LTS | **Missing row** | low |
| A16 | (missing) UUIDv7 library | not listed | See B6 | **Missing row** | medium |

Suggested Stack corrections:
- Next.js `16.x (16.5 latest, 2026-12-02)`
- TypeScript: pin a version you have checked works with Next 16.5 and Vitest 5. That is either `5.9.x`/`6.0.x`, or `7.x` after checking that Next and typescript-eslint support it.
- FastAPI `0.165.x`
- Split the SQLAlchemy row: `SQLAlchemy 2.1.x`, `asyncpg 0.32.x`, `Alembic 1.20.x`
- `pydantic-ai-slim[openrouter] 2.78.x`
- `Vitest 5.x`, `Playwright 1.65.x`
- Python `3.14` (or keep 3.12 deliberately and say so)
- Add `Node.js 24 LTS` (or 26)
- Add `uuid 14.x (v7)`

## B. Technical claims in the ADs

### B1 — AD-12: Next.js 16 + Serwist build mode, an open choice (high)
- **Status:** unverified. The memlog lists both options, but the spine does not pick one.
- **Facts:** Next.js 16 uses Turbopack by default for both `next dev` and `next build`. Webpack is now opt-in with `next build --webpack`, and a project with a custom webpack config fails a default build. Serwist's `@serwist/next` guide says it "is meant for webpack". Turbopack uses a separate package, `@serwist/turbopack` (with `esbuild` or `esbuild-wasm`). That package serves the SW from a route handler `app/serwist/[path]/route.ts` via `createSerwistRoute` and registers it with `SerwistProvider` at `/serwist/sw.js`. The spine's `src/sw.ts` seed assumes the webpack layout.
- **Fix:** Pick one path in AD-12 or the Stack:
  - (a) `@serwist/turbopack` 9.6.x with the route-handler SW, or
  - (b) `@serwist/next` 9.6.x with `"build": "next build --webpack"`.
  Either way, add an offline Playwright run against a production build, because the SW is only active in production builds.
- Sources: https://nextjs.org/docs/app/guides/upgrading/version-16 · https://nextjs.org/docs/app/api-reference/turbopack · https://serwist.pages.dev/docs/next/getting-started · https://serwist.pages.dev/docs/next/turbo

### B2 — AD-12: "fully client-rendered app shell" on the App Router (low)
- **Status:** feasible, not reality-checked. The App Router still prerenders routes on the server or at build time. A precached shell only works offline if every route is statically prerendered: no `cookies()` or `headers()`, no dynamic server data, and dynamic segments either resolved on the client or given `generateStaticParams`.
- **Fix:** Add one line to AD-12: "All routes are static (prerendered at build); data is loaded in client components; no route reads request-time data." Optionally consider `output: 'export'`.
- Sources: https://nextjs.org/docs/app/guides/upgrading/version-16 (Turbopack default); general App Router rendering docs.

### B3 — AD-13: weekly greeting at Monday 08:00 local via Railway cron (medium)
- **Status:** partly confirmed. Railway has cron services, but the schedule is **UTC only**, runs must be **at least 5 minutes apart**, timing is approximate ("can vary by a few minutes"), and the process **must exit**, otherwise the next run is skipped.
- **Impact:** "08:00 in each User's time zone" cannot be a single cron expression.
- **Fix:** Run the cron every 15 minutes (or hourly) in UTC. The job sends to users whose local Monday 08:00 has passed and who have no greeting recorded for that ISO week, which makes it idempotent. The job then exits. 15 minutes also covers :30 and :45 offset zones.
- Source: https://docs.railway.com/reference/cron-jobs

### B4 — Supabase Postgres from Railway with asyncpg (high)
- **Status:** not addressed in the spine, and the default setup fails.
  - Supabase's direct connection (5432) is **IPv6-only** unless you buy the IPv4 add-on.
  - Railway's **outbound IPv6 is opt-in per service and disabled by default**. Without it the error is `ENETUNREACH` / "Network is unreachable". There are several Railway Station threads about exactly this failure.
  - The transaction pooler (6543) **does not support prepared statements**. asyncpg needs `statement_cache_size=0`. With SQLAlchemy's asyncpg dialect you also need `prepared_statement_cache_size=0`, plus unique prepared-statement names or `NullPool`. Session-level state does not persist in transaction mode either.
- **Fix:** Add a Stack or Deployment note. Recommended: the Supabase **session pooler** (`aws-…pooler.supabase.com:5432`, IPv4, supports prepared statements) for the long-running FastAPI service and for Alembic. Alternative: enable Railway "Outbound IPv6" on the backend and cron services and use the direct connection. Avoid the transaction pooler, or set the asyncpg flags above.
- Sources: https://supabase.com/docs/guides/database/connecting-to-postgres · https://supabase.com/docs/guides/troubleshooting/supabase--your-network-ipv4-and-ipv6-compatibility-cHe3BP · https://docs.railway.com/reference/outbound-networking · https://station.railway.com/questions/i-pv6-feature-flag-can-t-connect-to-sup-38b41ca1

### B5 — AD-13: iOS Web Push only for Home Screen web apps (confirmed)
- **Status:** confirmed. Push works on iOS/iPadOS 16.4+ only in a web app added to the Home Screen. The same limit applies to Chrome, Edge and Firefox on iOS. Since iOS 26, any site added to the Home Screen opens as a web app by default, which makes the install path easier. The permission request must come from a user gesture. If the user taps "Don't Allow", iOS does not prompt again. I found no 2026 change that lifts the Home Screen requirement.
- **Suggestion (low):** add "permission requested only from a tap in settings/onboarding" to AD-13 or FR-27 stories.
- Sources: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ · https://documentation.onesignal.com/docs/web-push-for-ios · https://heise.de/-10749652

### B6 — AD-3: UUIDv7 generated on the device (medium)
- **Status:** the claim is feasible, but the means is not stated. Browsers have **no native UUIDv7**. `crypto.randomUUID()` is v4 only and needs a secure context (`crypto.randomUUIDv7` exists only in Bun). Libraries: `uuid` 14.0.3 exports `v7()` (ESM-only package), and `uuidv7` 1.2.1 is a smaller alternative. On the server side, Python 3.14+ has `uuid.uuid7()`, but 3.12 does not, which is one more reason to move to 3.14 if the backend ever mints ids.
- **Fix:** Add `uuid 14.x (v7)` to Stack and to the Ids convention: "generated with `uuid.v7()`; never `crypto.randomUUID()`."
- Sources: https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID · https://unpkg.com/uuid@14.0.3/README.md · https://www.npmjs.com/package/uuidv7

### B7 — AD-7: Background Sync is Chromium-only (confirmed)
- **Status:** confirmed on current caniuse data. Supported in Chrome 161, Edge 158 and Chrome Android. Not supported in Safari (including TP) or iOS Safari 27.2. Firefox: not supported, and the latest entry is unknown or unshipped. The decision to never rely on it still holds.
- Source: https://caniuse.com/background-sync (raw: https://github.com/Fyrd/caniuse/blob/main/features-json/background-sync.json)

### B8 — AD-9: pydantic-ai → OpenRouter (confirmed)
- **Status:** confirmed. `uv add "pydantic-ai-slim[openrouter]"` works, and both `Agent('openrouter:<model>')` and `OpenRouterModel(..., provider=OpenRouterProvider(api_key=...))` are documented. Latest version is 2.78.0. The spine should pin the version and name the model id, since OpenRouter model slugs change.
- Source: https://pydantic.dev/docs/ai/models/openrouter/ · https://pypi.org/project/pydantic-ai-slim/

### B9 — AD-13: pywebpush (confirmed)
- **Status:** confirmed. 2.5.0 is the latest release (2026-08-30). Its `webpush_async` matches FastAPI. Low risk.
- Source: https://pypi.org/project/pywebpush/

### B10 — AD-8: bcrypt + JWT (low; not in Stack)
- **Status:** unverified in the spine. The libraries are not named. Current versions: `bcrypt` 5.1.0, `pwdlib` 0.4.2, `PyJWT` 2.15.1, `passlib` 1.9.6. All are maintained.
- **Fix:** Name the hashing and JWT libraries in Stack, e.g. `pwdlib[bcrypt]` or `bcrypt` 5.x, plus `PyJWT` 2.x.

## Counts

- Confirmed: 13 (A2, A4, A5, A6, A11, A13; B5, B7, B8, B9; A12, A7 after this check; Next 16.x LTS range)
- Outdated: 5 (A1 "16.3 latest", A3 TypeScript 5.x, A9 FastAPI 0.163, A10 Alembic/asyncpg "2.x", A8 Python 3.12 dated)
- Gaps / unverified decisions: 6 (B1 Serwist build mode, B4 Supabase↔Railway connection, B3 cron UTC/5-min, B6 UUIDv7 library, B2 static-route requirement, A15/B10 missing rows)
- By severity: high 2 (B1, B4) · medium 4 (A3, A9, B3, B6) · low the rest
