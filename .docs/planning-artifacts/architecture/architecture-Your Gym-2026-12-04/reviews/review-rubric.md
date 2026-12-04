---
type: architecture-review
target: ARCHITECTURE-SPINE.md (RepRoute, altitude feature, status draft)
method: good-spine checklist rubric
reviewed: 2026-12-04
inputs: ARCHITECTURE-SPINE.md, .memlog.md, prd-Your Gym-2026-11-20/prd.md
---

# Spine Review: RepRoute (rubric)

## Overall verdict

**Adequate, needs revision before epics.** The paradigm is clear and most of the hard product invariants are fixed: facts-only, one rule module, LWW with tombstones, frozen finish facts, local Weeks, goal history, AI as selector, content by id, DOM rooms. The gaps are in the *seams between units*. The Repository/Sync client dependency contradicts itself. The sync wire record and server storage shape are not fixed. The "same-origin /api" convention conflicts with two separate Railway services. Two devices can each produce a `SessionFinished` for one Session, which breaks the Level rule. Part of the operational envelope (CI, logging/monitoring, abuse limits) is silent.

**Counts:** critical 0 · high 4 · medium 10 · low 8

## Checklist verdicts

| # | Checklist item | Verdict | Note |
|---|---|---|---|
| 1 | Fixes the real divergence points for the level below, misses none | **thin** | Core game invariants are fixed. Missing: the sync record envelope and server storage model (F-2), frontend→backend call ownership and origin (F-3, F-4), Week id format (F-8), content schema contract (F-9), Split rotation ownership (F-10), schema/version skew (F-7). |
| 2 | Every AD's Rule is enforceable and actually prevents its stated divergence | **adequate** | Most Rules are testable or lint-able. AD-4 does not prevent double Level-ups across devices (F-1). AD-1 conflicts with AD-4 on persisting XP (F-6). AD-12 contradicts AD-8 about who calls the backend (F-3). |
| 3 | Nothing under Deferred could let two units diverge | **adequate** | Most items are safe: content, thresholds and the FR-6 rule all have one owner in `rules/` or `content/`. "Dexie schema migrations and Alembic migrations: owned by the code" hides a cross-unit concern, the evolution of the synced record shape (F-7). |
| 4 | Named tech is verified-current | **adequate** | The memlog web-checks Next.js 16.3, FastAPI 0.163, Dexie 4.4, Serwist 9.4 and pywebpush 2.5. TypeScript 5.x, React 19.x, Python 3.12, Tailwind 4.x, SQLAlchemy/Pydantic 2.x have no verification entry. "current"/"pin at scaffold" leaves Vitest, Playwright and pydantic-ai unbound (F-17). The Serwist integration mode (webpack vs `@serwist/turbopack`) is left open, although Next.js 16 builds with Turbopack by default (F-18). |
| 5 | Covers the capabilities of the PRD that drove it | **strong** | All FR-1..28 and NFR-1..8 are bound and mapped. PRD §8 items routed to architecture (Q4, Q11, Q12, FR-1 taken email, FR-6) are resolved or explicitly deferred. Small holes: FR-14 "one open Session" across devices (F-14) and FR-16 effort scale per Set (in F-2). |
| 6 | Every dimension the altitude owns is decided, deferred or open; operational envelope covered | **thin** | Decided: environments (local/production, no staging), provider (Railway + Supabase), secrets (AD-14, Config convention). Deferred: backup, privacy, password reset. **Silent:** CI, logging/monitoring/error tracking, how and when migrations run on deploy, rate limiting/abuse (auth, AI spend), JWT storage (F-11, F-12, F-13, F-19). |
| 7 | Mermaid diagrams valid and consistent with the ADs | **adequate** | All three blocks parse (checked with mermaid 11.4.1: flowchart, flowchart, er). They are inconsistent with the ADs: the Repository→Sync client arrow (F-5), no allowed path for AI/identity/push calls (F-3), and missing ER entities (F-15). |

## Findings

### High

**F-1 · AD-4 (and AD-3 "New facts never conflict") · two `SessionFinished` facts for one Session double the Level**
- *Problem:* Level = 1 + count of `SessionFinished` facts. Facts are appended from all devices and never conflict. Device A can stale-close a Session (FR-14) while device B finishes the same Session. Retries of a lost ack are also possible if the fact id is generated freshly on each attempt. Either way, two facts are counted and one Session yields two Levels. The same gap applies to `SessionStarted`.
- *Fix:* Add to AD-4: "At most one `SessionFinished` per Session: its record id equals the `sessionId` (or it is keyed by `sessionId`). If several exist, the earliest wins and the rest are ignored by `rules/`. Level counts distinct `sessionId`s."

**F-2 · AD-3 / AD-7 / Structural Seed ER · sync wire record and server storage model not fixed**
- *Problem:* AD-7 says the server "stores records as received". The ER diagram implies per-entity Postgres tables. The frontend `data/`/`sync/` epic and the backend `sync` epic could each pick a different envelope: field names, how the entity type is named, payload nesting, and whether the server keeps generic JSONB or typed tables with server-side validation. No unit owns the per-entity field list either (e.g. Set needs `exerciseId`, `effortScale` for FR-16, `sessionId`).
- *Fix:* Add a convention row or AD: wire record = `{ id, type, schemaVersion, updatedAt, deviceId, deletedAt?, data }`, with `type` drawn from a fixed enum of the ER entities. The server stores one `records` table (user_id, type, id, server_seq, envelope JSONB) and does not interpret `data`. Name one source of truth for the per-entity shapes (e.g. `frontend/src/data/schema.ts` plus a generated JSON Schema that the backend validates the envelope against).

**F-3 · AD-12 vs AD-8 / Design Paradigm diagram · backend callers incomplete; no allowed path for them**
- *Problem:* AD-12 says the backend is called "only by the sync client, the AI call and push subscription". That omits identity (account creation, sign-in), which AD-8 requires. In the paradigm diagram only `SyncClient` reaches `Backend`, and "arrows are the only allowed dependency directions". So the onboarding, plan/AI and buddy/push epics have no sanctioned way to call the backend. Each will build its own fetch wrapper, with its own auth header, error-shape handling and offline handling.
- *Fix:* Add a frontend `api` layer (e.g. `frontend/src/api`) as the only module that performs HTTP. It attaches the Bearer token, parses the error envelope and maps offline to a typed "needs connection" result (FR-21). Draw `SyncClient --> Api`, `Screens --> Api` (AI, identity, push subscribe) and `Api --> Backend`. List identity in AD-12.

**F-4 · Consistency Conventions "API … same origin" vs Structural Seed (separate `frontend` and `backend` Railway services)**
- *Problem:* Same-origin `/api/*` is impossible with two Railway services unless something routes `/api` to the backend. The frontend epic may call a relative `/api` (expecting a Next.js rewrite) or an absolute `NEXT_PUBLIC_API_URL` (needing CORS). The backend epic then either does or does not enable CORS. A Next.js rewrite also needs a running Next.js server, which conflicts with a pure static export of the "precached app shell" (AD-12).
- *Fix:* Decide the routing. For example: "The Next.js server (Node, not static export) rewrites `/api/*` to the backend's private Railway URL. The browser only ever calls relative `/api`. The backend allows no CORS origins." Or the inverse: an absolute URL plus a CORS allow-list. Add it to AD-12 and to the seed diagram.

### Medium

**F-5 · Design Paradigm diagram + layer table · Repository→Sync client arrow contradicts "Repository is the only code that touches IndexedDB"**
- *Problem:* The sync client must read the outbox and write pulled records into Dexie. Under the table, only the Repository may touch IndexedDB, so the Sync client must depend on the Repository. The arrow points the other way, which forces either a cycle or a sync client that writes Dexie directly. Two epics will settle this differently.
- *Fix:* Reverse the arrow to `SyncClient --> Repository`. State that the Repository exposes `outbox.peek/ack` and `applyRemote(records)`, which applies AD-3 locally. The "sync after each save" trigger is an event the Repository emits and the Sync client subscribes to, not a call from Repository into Sync.

**F-6 · AD-1 vs AD-4 · `xpTotal` persisted in `SessionFinished` contradicts "never persist XP as truth"**
- *Problem:* AD-1 forbids persisting XP as truth. AD-4 freezes `xpTotal` into a fact. Progress and finish-screen epics may show the frozen value or recompute it from the current Sets. They differ after an edit or delete.
- *Fix:* Make the exception explicit. In AD-1, say that `SessionFinished` snapshot fields (`loggedSetCount`, `xpTotal`) are facts by definition (what was awarded at finish). State which one Progress shows. Recommended: the frozen `xpTotal`, consistent with "XP never taken away".

**F-7 · Deferred "Dexie schema migrations and Alembic migrations" · no rule for synced-record evolution or client/server version skew**
- *Problem:* PWAs keep old precached bundles. An old client may push records in an older shape, pull newer shapes it cannot read, or receive AI-chosen content ids missing from its bundled `content/`. Local migration is safely per-unit. Cross-device and cross-version compatibility is not.
- *Fix:* Add a Rule. Synced record shapes evolve additively only (new optional fields, never rename or remove). Each record carries `schemaVersion` (see F-2). The client sends `X-App-Version` / content version, and the AI endpoint only returns ids present in that version. A client that receives an unknown `type`/version keeps the record and does not drop it. The server may answer `426` to force an SW update.

**F-8 · AD-5 / AD-6 · Week identifier format unfixed**
- *Problem:* `effectiveFromWeek` (goal-change writer) and Week grouping (rules) need one representation. ISO week `2026-W49` and Monday's date `2026-11-30` are both plausible. It is also unstated which of several goal changes in the same Week applies.
- *Fix:* Add to the Time convention: "Week id = local date of that Week's Monday, `YYYY-MM-DD`; computed only by `rules/week.ts`. Several goal changes with the same `effectiveFromWeek`: the latest `updatedAt` applies."

**F-9 · AD-9 / AD-10 · `content/` JSON schemas not owned, though both TypeScript and Python read them**
- *Problem:* Split templates, "allowed template adaptations", message sets and the Exercise→Equipment mapping are consumed by `rules/`, features and the backend `ai` validator. Without a schema contract, the plan epic and the ai epic will each shape templates and adaptation operations their own way.
- *Fix:* Add to AD-10: "Each content file has a JSON Schema in `content/schema/`. TS types and Pydantic models are generated from it, and CI validates content against it. The adaptation vocabulary (e.g. `swapExercise`, `changeSetCount`, `dropExercise`) is an enum in the template schema."

**F-10 · AD-2 · Split rotation ("next Workout") not assigned**
- *Problem:* FR-18 rotation and FR-14 ("zero-Set Session does not advance the rotation") can be done two ways: a stored pointer written at finish, or a value derived from finished Sessions. The Dashboard epic and the finish epic may each choose.
- *Fix:* Add "next Workout in the Split rotation (FR-18, FR-14)" and "Split option generation (FR-8)" to AD-2's list. Derive the rotation from `SessionFinished` facts with `loggedSetCount ≥ 1` on the active Split. Never store a pointer.

**F-11 · Operational envelope · CI is silent**
- *Problem:* The Tests convention names Vitest, Playwright (incl. offline) and pytest, but says nothing about where they run, what gates a merge, whether content schema validation runs, or what triggers a Railway deploy.
- *Fix:* One line: "GitHub Actions on PR: lint, Vitest, pytest, content-schema check, Playwright incl. offline run against Docker Compose. Railway deploys `main` automatically." Or move it explicitly to Deferred.

**F-12 · Operational envelope · logging, monitoring and error tracking are silent**
- *Problem:* Sync failures, AI fallbacks and push send failures happen on users' devices and in a cron job. Without a decision, each module logs differently and client errors are invisible.
- *Fix:* Decide or defer. For example: "Backend logs structured JSON to stdout (Railway logs) with `requestId`, `userId`, `module`; never log Set data or AI payloads (NFR-5). Client errors: none in prototype; Sentry before launch (Deferred)."

**F-13 · AD-13 · weekly greeting scheduling, idempotency and time-zone source unspecified**
- *Problem:* "Monday 08:00 in each User's time zone" needs a cron cadence that hits every zone, including :30/:45 offsets. It needs a sent-log so retries and overlapping runs never send twice (FR-27 "at most one per Week"). And the server needs a source for the User's *current* zone: AD-5 stores the zone only per Session. The cron and push epics will each invent these.
- *Fix:* Add to AD-13: "The push subscription stores the User's IANA zone, updated on app open. The cron runs every 15 min and calls an authenticated internal `POST /internal/push/weekly`. A `greeting_sent(user_id, week_id)` unique row makes sends idempotent." Add `GREETING_SENT` to the ER diagram.

**F-14 · AD-8 / AD-3 · fact ownership and re-keying from local profile to account unspecified; FR-14 one-open-Session across devices**
- *Problem:* When an offline profile becomes an account, or the user chooses "sign in to that account", do facts carry a `userId`/`profileId` that must be rewritten? Is ownership taken only from the JWT? Two devices can also each hold an open Session (FR-14 says one).
- *Fix:* State that facts carry no user id on the device and the server assigns ownership from the token on push. State the multi-device rule: e.g. "On pull, if two open Sessions exist, `rules/` treats the later-started one as open and the other as stale (closed per AD-4)."

### Low

**F-15 · Structural Seed ER diagram · missing entities.** The diagram has no SPLIT (chosen template + adaptations, owning Workouts), REALITY_CHECK answers, ROOM_COLORS (or a note that they live in SETTINGS), onboarding progress (FR-1 resume), or GREETING_SENT. *Fix:* add them so the data/sync epic and the feature epics share one entity list (pairs with F-2).

**F-16 · Capability map vs Structural Seed tree.** The map uses `features/hjem`, but the tree's features list has no `hjem` (and Norwegian identifiers break the English-identifiers convention). Settings (FR-16, FR-28) has no route or feature folder. *Fix:* rename to `features/dashboard` and add `features/settings`. Keep Norwegian only in route paths if desired, and say so in the Language convention.

**F-17 · Stack · unpinned / unverified entries.** "current" for Vitest/Playwright and "pin at scaffold" for pydantic-ai-slim leave the versions unbound. TypeScript 5.x, React 19.x, Python 3.12 and Tailwind 4.x have no verification entry in the memlog (Python 3.12 is supported but not the newest line). *Fix:* verify and pin major.minor for each, or state "latest at scaffold, recorded in lockfiles" as the explicit rule.

**F-18 · Stack / AD-12 · Serwist integration mode open.** The memlog notes that the classic Serwist plugin needs webpack, while Next.js 16 defaults to Turbopack. *Fix:* fix one of them, e.g. "`@serwist/turbopack`" or "build with `--webpack`".

**F-19 · Operational envelope · auth/AI abuse and token storage silent.** There is no rate limit on login, sign-up or `/api/ai/*`, so OpenRouter spend is unbounded, and JWT storage (localStorage vs IndexedDB) is not stated. *Fix:* one line each, or Deferred with a "before launch" trigger.

**F-20 · Stack · Supabase pooler + asyncpg.** The Supabase transaction pooler does not support asyncpg prepared-statement caching. *Fix:* state a direct/session-pooler connection, or `statement_cache_size=0`, in the Stack or Config row.

**F-21 · AD-4 · stale zero-Set finish time.** "Finish time at the last logged Set" is undefined when no Set exists. *Fix:* "…or at Session start if none."

**F-22 · Design Paradigm · Rules→Content import ambiguity.** The text says Rules imports only content *types*, but station grouping and the nudge step need content *data* (Exercise→Equipment, step per Equipment). *Fix:* say whether content data is passed in as arguments (keeps rules pure and testable) or imported directly.

## What is strong

- The facts-only paradigm with one rule module (AD-1, AD-2) removes the biggest classic divergence: game rules in both Python and TypeScript.
- AD-4 makes "Level never drops" true by construction (once F-1 is closed).
- AD-9 settles the AI-vs-reviewed-content tension cleanly and adds data minimization.
- AD-14 lets the app run locally with zero secrets and refuses a default `JWT_SECRET` in production.
- All diagrams parse.
