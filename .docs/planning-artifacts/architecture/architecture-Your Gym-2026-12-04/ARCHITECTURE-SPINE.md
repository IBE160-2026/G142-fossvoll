---
name: 'RepRoute'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'local-first, facts-only client with a thin sync server'
scope: 'RepRoute IBE160 prototype, built to launch later: web-only responsive PWA (mobile-first) with offline logging; FastAPI sync/AI/push backend'
status: final
created: '2026-12-04'
updated: '2026-12-04'
binds: [FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-26, FR-27, FR-28, NFR-1, NFR-2, NFR-3, NFR-4, NFR-5, NFR-6, NFR-7, NFR-8]
sources:
  - '.docs/planning-artifacts/prds/prd-Your Gym-2026-11-20/prd.md'
  - '.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/EXPERIENCE.md'
  - '.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/DESIGN.md'
  - '.docs/planning-artifacts/architecture/technology.md'
companions: []
---

# Architecture Spine — RepRoute

## Design Paradigm

**Local-first, facts-only.** The device is the working truth. The app stores only what happened and what the User set (events and editable records, AD-15) and *derives* all game state from them with one pure rule module. The server is a thin backbone: identity, sync and backup of records, the AI selector, and push. It never computes game state.

| Layer | Lives in | Does |
| --- | --- | --- |
| Screens | `frontend/src/app`, `frontend/src/features/*` | Client-rendered React views; read through hooks, write through the repository |
| Rules | `frontend/src/rules` | Pure functions: records + content → XP, Level, Mood, Streak, Weekly Goal status, Session state, next Workout, nudge, station layout |
| Repository | `frontend/src/data` | The only code that touches IndexedDB (Dexie); every local write also appends to the outbox |
| Sync client | `frontend/src/sync` | Reads the outbox and applies pulled records, both through the repository |
| API layer | `frontend/src/api` | The only code that makes HTTP calls (identity, sync, ai, push) |
| Content | `content/` | Reviewed static JSON, bundled into the app and read by the server |
| Backend | `backend/app/modules/*` | FastAPI: `identity`, `sync`, `ai`, `push` |

```mermaid
flowchart TD
  Screens --> Rules
  Screens --> Repository
  Screens --> Api[API layer]
  Rules --> Content
  Screens --> Content
  SyncClient[Sync client] --> Repository
  SyncClient --> Api
  Api -->|HTTPS same origin /api| Backend
  Backend --> Content
  Backend --> Postgres[(Postgres)]
  Backend --> OpenRouter[[OpenRouter]]
  Backend --> PushService[[Web Push services]]
```

Arrows are the only allowed dependency directions. `Rules` imports nothing but `content/` types and its own code: no React, no Dexie, no network.

## Invariants & Rules

### AD-1 — Local-first, facts-only [ADOPTED]

- **Binds:** all
- **Prevents:** offline and online showing different numbers; screens that only work with a connection.
- **Rule:** Every feature reads and writes local data first and works with no connection (FR-21). Persist only the events and editable records listed in AD-15. Never persist a derived value (XP, Level, Mood, Streak, Weekly Goal status, next Workout) as truth, locally or on the server. A derived value may be cached for display but is always recomputable.

### AD-2 — One rule module owns all game logic [ADOPTED]

- **Binds:** FR-12, FR-14, FR-17, FR-18, FR-19, FR-23, FR-25, FR-26
- **Prevents:** game rules written twice (Python and TypeScript) or scattered across components and drifting apart.
- **Rule:** XP, Level, Mood, Streak, Weekly Goal status, Session state (AD-18), the next Workout (AD-17), the progression nudge, the Reality Check conflict check and Gym Room station grouping are computed only by pure functions in `frontend/src/rules`. Components and the backend never re-implement them. Every rule has unit tests against the PRD's numbers (e.g. SM-8).

### AD-3 — Device-made ids, last-write-wins, soft delete [ADOPTED]

- **Binds:** FR-15, FR-20, FR-21, all synced records
- **Prevents:** id collisions between devices; units inventing different merge or delete semantics.
- **Rule:** Every record gets its permanent id on the device when created (UUIDv7), except singletons (AD-8). Editable records carry `updatedAt` (UTC) and `deviceId`; a write sets `updatedAt = max(now, previous updatedAt + 1 ms)`. On conflict the later `updatedAt` wins, ties broken by `deviceId`, per whole record. Deletes set `deletedAt` (tombstone) and sync like edits; nothing is hard-deleted in the prototype. Events (AD-15) are never edited. A record is identified by `(type, id)`: ids are unique per type, not across types, so a Session's `SessionStarted` and `SessionFinished` share the Session's id (AD-4) without colliding. Local keys, the outbox and the server all use `(type, id)`.

### AD-4 — One frozen finish per Session [ADOPTED]

- **Binds:** FR-14, FR-18, FR-19, FR-20, FR-26
- **Prevents:** a Session finished twice (two Levels); Level, Weekly Goal or Streak changing when history is edited.
- **Rule:** `SessionFinished` uses the Session's id as its own id, so there is at most one per Session; the first one stored wins and client and server reject a second. It freezes `loggedSetCount` at that moment. Level = 1 + finishes with `loggedSetCount ≥ 1`. Weekly Goal status, Streak and Mood also count only finishes with `loggedSetCount ≥ 1` (plus stale Sessions per AD-18). Session XP = `loggedSetCount × 15 + 50` (FR-26), computed, never stored. Later Set edits or deletes never change a finish.

### AD-5 — Time and Weeks [ADOPTED]

- **Binds:** FR-14, FR-18, FR-19, FR-23, FR-27
- **Prevents:** a Session counting in different Weeks on different devices or in the server's time zone.
- **Rule:** Timestamps are UTC ISO 8601. `SessionStarted` also stores `localStartDate` (YYYY-MM-DD) and the IANA time zone at start. A Week is Monday–Sunday and is keyed by the ISO week of `localStartDate`. The User's current time zone lives in `UserSettings` (used by AD-13).

### AD-6 — Goals are kept as history [ADOPTED]

- **Binds:** FR-2, FR-5, FR-18
- **Prevents:** a Weekly Goal change rewriting past Weeks' status and Streak.
- **Rule:** Each goal change is a `GoalChange` event with `effectiveFromWeek` (the current Week). For a given Week, the latest `GoalChange` effective on or before it applies. Onboarding writes the first `GoalChange`.

### AD-7 — Sync protocol [ADOPTED]

- **Binds:** FR-1, FR-21, NFR-3
- **Prevents:** reliance on Background Sync (Chromium-only); dropped edits; echo loops; frontend and backend choosing different record shapes.
- **Rule:**
  - Wire envelope: `{ id, type, schemaVersion, userId, updatedAt, deviceId, deletedAt, data }`. `userId` is set by the server from the JWT, never trusted from the client.
  - The server stores one generic `records` table, keeps only the last-write-wins winner per `(type, id)` (AD-3), enforced by a unique key on `(user_id, type, id)`, and gives every stored change a per-User server sequence number. The table's own primary key is a surrogate integer `pk`, since an id alone is not unique. An event is never overwritten: a second event with the same `(type, id)` is rejected, which is how a second `SessionFinished` for a Session is refused (AD-4).
  - `POST /api/sync/push`: a batch from the outbox, idempotent on `(type, id, updatedAt, deviceId)`. `GET /api/sync/pull?cursor=`: records with a sequence number above the cursor, plus the new cursor.
  - Pulled records are applied through the repository's `applyRemote()`, which never writes to the outbox.
  - Sync runs on app open, on the `online` event and after each save; never in the background. Logging never waits for sync.

### AD-8 — Identity works offline; ownership is server-assigned [ADOPTED]

- **Binds:** FR-1, FR-3, FR-24
- **Prevents:** data loss at deferred sign-up; duplicated singletons after a profile merge; features blocked by an expired login.
- **Rule:**
  - Onboarding offline creates a local profile and stores the email, never the password. On reconnect, Buddy asks the User to type the password once more, and the backend creates the account (bcrypt, app JWT valid 30 days). A password is never written to device storage.
  - Singleton records (`BuddyLook`, `RoomColors`, `UserSettings`) have fixed per-kind ids, so a merge resolves them by last-write-wins.
  - If the email is taken, the User chooses "sign in to that account" or "use another email". On sign-in, all events (Sessions, Sets, finishes, nudge answers) merge into the account; the account's existing Split and goal history are kept.
  - The app works fully without a valid token; only sync and AI need one. On expiry, sync pauses and Buddy asks the User to sign in again; local data is kept.

### AD-9 — AI is a selector, never an author [ADOPTED]

- **Binds:** FR-6, FR-8, NFR-4, NFR-5, NFR-6
- **Prevents:** unreviewed text reaching the User; AI as a single point of failure; health data leaking to the AI provider.
- **Rule:** AI runs only in the backend (`ai` module, pydantic-ai → OpenRouter) and returns structured choices only: Split template ids, allowed template adaptations and message-line ids from `content/`. The backend validates every choice against `content/`. The client always computes the rule-based result first and shows it; a valid AI result arriving within the timeout replaces it before the User picks. Invalid output, timeout, no connection or no API key → the rule-based result stands. The request carries only goals and Reality Check answers: never name, email or history.

### AD-10 — Content is reviewed, bundled, referenced by id [ADOPTED]

- **Binds:** FR-6, FR-8, FR-11, FR-17, FR-23, FR-27, NFR-4, NFR-6, NFR-7
- **Prevents:** text written in code or generated at runtime; records that break when content changes.
- **Rule:** All User-facing Buddy lines, Split templates, the Exercise library, the Exercise → Equipment mapping and How-To metadata live as JSON in `content/`, reviewed through git and bundled into the frontend build. Records store content ids (`exerciseId`, `templateId`, `messageId`), never copied text. Ids are permanent: a change may add or retire ids, never reuse them. UI strings are bokmål only. The backend deploys with `backend/` as its root and cannot read `content/`, so the ids it must accept (the AI's allowed Split templates, adaptations, why lines and Reality Check lines) are kept as a snapshot in `backend/app/modules/ai/content_ids.json`; `backend/scripts/sync_ai_ids.py` rewrites it and `backend/tests/test_ai_ids.py` fails when it differs from `content/`.

### AD-11 — Rooms are HTML/CSS, not canvas [ADOPTED]

- **Binds:** FR-12, FR-13, FR-24, FR-25, NFR-1, NFR-8
- **Prevents:** a parallel accessibility layer drifting from a canvas; two rendering techniques for the Dashboard room and the Gym Room.
- **Rule:** Both rooms are DOM: sprite images (`image-rendering: pixelated`, whole-number scaling), focusable HTML station tags and live HTML text, movement by CSS transforms. No canvas or game engine. Animations never block input: a tap is handled within 100 ms (NFR-1), and reduced motion is honored (FR-28).

### AD-12 — Client-rendered app shell behind one origin [ADOPTED]

- **Binds:** NFR-2, NFR-3, FR-21
- **Prevents:** screens that need a server round-trip to render; CORS and cookie mismatches between two hosts.
- **Rule:** Next.js serves a precached app shell (Serwist service worker). Screens render on the client from local data; no screen fetches its data on the server. A Caddy proxy is the single public origin: `/api/*` → backend, everything else → frontend. Only `frontend/src/api` calls the backend.

### AD-13 — Weekly greeting is server-sent Web Push [ADOPTED]

- **Binds:** FR-27
- **Prevents:** reminder-style notifications creeping in; greetings sent twice or at the wrong local time.
- **Rule:** The backend `push` module stores opt-in subscriptions (VAPID). A Railway cron job runs every 15 minutes (UTC), sends the weekly greeting from `content/` to each opted-in User whose local Monday 08:00 has passed and who has not had this Week's greeting, records the send, and exits. It sends no other message type. On iOS it works only for a Home Screen install; without it there is no greeting and nothing else changes.

### AD-14 — Every integration falls back to a mock [ADOPTED]

- **Binds:** all backend modules
- **Prevents:** the app failing hard when a key is missing locally or a provider is down.
- **Rule:** OpenRouter and Web Push each have a deterministic mock used when their key is unset; the app runs locally with zero secrets. Features can be switched off with `FEATURE_*` (backend) and `NEXT_PUBLIC_FEATURE_*` (frontend) flags. Production refuses to start with a missing or default `JWT_SECRET`.

### AD-15 — Every entity has one class [ADOPTED]

- **Binds:** all records
- **Prevents:** one unit storing an entity as an append-only event while another edits it in place.
- **Rule:**

| Class | Entities | Behavior |
| --- | --- | --- |
| Event (immutable) | `SessionStarted`, `SessionFinished`, `GoalChange`, `SplitChosen`, `NudgeAnswer`, `SessionFeedback` | Written once, never edited; synced and merged by id |
| Editable record (last-write-wins) | `Set`, `Workout`, `Split`, `BuddyLook`, `RoomColors`, `UserSettings` (Effort scale, `activeSplitId`, time zone, notification opt-in) | Edited in place per AD-3; tombstoned on delete |
| Device-local (not synced) | Sound, vibration, animations, joystick side, sync cursor, outbox | Never leaves the device |

### AD-16 — A Session snapshots its Workout [ADOPTED]

- **Binds:** FR-9, FR-12, FR-14, FR-20, FR-25, FR-26
- **Prevents:** Plan edits reshuffling an open Session's stations or XP bar, or rewriting past Sessions in Progress.
- **Rule:** `SessionStarted` stores an immutable copy of the Workout: Exercise ids, order, planned Set counts and Equipment types. The Gym Room, mini-map, XP bar and history read the snapshot, never the live Workout.

### AD-17 — The rules own the Split rotation [ADOPTED]

- **Binds:** FR-8, FR-18
- **Prevents:** two owners of "next Workout"; Switch Sessions advancing the rotation in one unit but not another.
- **Rule:** The active Split is `UserSettings.activeSplitId`. The next Workout is derived in `rules/` from finished Sessions started from the rotation with `loggedSetCount ≥ 1`. A Session started via "Switch" is marked `source: "switch"` and never advances the rotation.

### AD-18 — Session state is derived [ADOPTED]

- **Binds:** FR-14, FR-18, FR-19
- **Prevents:** devices disagreeing on whether a Session is open, stale or finished, or on whether it counts this Week.
- **Rule:** A Session is *finished* when its `SessionFinished` exists, *stale* when unfinished with no activity for 4 hours, otherwise *open*. Stale writes nothing. `SessionFinished` is written only at the Garderobe, on "finish and save", or by the silent close of a stale zero-Set Session. A stale Session with ≥ 1 Set counts in its start Week before the User answers. At most one Session is open: the newest unfinished Session; any older unfinished one is treated as stale, also across devices after sync.

### AD-19 — No logged Set is lost [ADOPTED]

- **Binds:** FR-15, FR-21, NFR-3
- **Prevents:** a Set acknowledged on screen but lost when the app is closed or storage is evicted.
- **Rule:** A Set and its outbox entry are written in one Dexie transaction before the UI acknowledges the log. The app requests `navigator.storage.persist()` and, on iPhone, invites the User to add the app to the Home Screen.

### AD-20 — Everything needed offline is precached [ADOPTED]

- **Binds:** FR-1, FR-17, FR-21, FR-28, NFR-7
- **Prevents:** a screen working offline but missing its sprites, How-To animation, sound or font.
- **Rule:** The service worker precaches the app shell, `content/` JSON, sprites, How-To animations, sounds and fonts on install. The app version is the content version. The server accepts content ids from any app version (ids are never reused, AD-10).

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Language | Code, identifiers, API and content keys in English; User-facing text only in `content/`, in bokmål. Entities use PRD glossary names (`Session`, `Set`, `Workout`, `MachineStation`). |
| Ids | UUIDv7 from the `uuid` package; singleton ids are the kind name (`buddy-look`, `room-colors`, `user-settings`). Content ids are kebab-case slugs (`exercise.bench-press-barbell`). |
| Time | UTC ISO 8601 timestamps; `localStartDate` as `YYYY-MM-DD`; time zones as IANA names. |
| Units | Weight in kg as a decimal number; XP and counts as integers. |
| Writes | Only through `frontend/src/data` repositories: local writes set `updatedAt`/`deviceId` and append to the outbox; remote ones go through `applyRemote()`. |
| Reads in UI | Dexie live queries via hooks, then `rules/` for anything derived. |
| API | JSON over `/api/*`, same origin. Errors: `{ "error": { "code": "...", "message": "..." } }`. Auth: `Authorization: Bearer <JWT>`. |
| Config and secrets | Environment variables; secrets only in Railway variables, never in `NEXT_PUBLIC_*` or git. |
| Logging | Backend logs structured JSON to stdout (Railway logs); never log passwords, tokens or training data. |
| Tests and CI | Rules: Vitest with PRD numbers. Flows: Playwright, including an offline run. Backend: pytest. GitHub Actions runs all of them; deploy only from a green `main`. |

## Stack

| Name | Version |
| --- | --- |
| Next.js (App Router, Turbopack build) | 16.5.x |
| React | 19.3.x |
| TypeScript | the version Next.js 16.5 supports (pin at scaffold) |
| Tailwind CSS | 4.3.x |
| @serwist/turbopack | 9.6.x |
| Dexie + dexie-react-hooks | 4.4.x / 4.x |
| uuid (v7) | 14.x |
| Vitest, Playwright | current at scaffold |
| Python (uv) | 3.14 |
| FastAPI | 0.165.x |
| SQLAlchemy (async) / asyncpg / Alembic | 2.x / 0.32.x / 1.20.x |
| Pydantic | 2.x |
| pydantic-ai-slim[openrouter] | 2.78.x |
| pywebpush | 2.5.x |
| PostgreSQL | Supabase, session pooler (IPv4, port 5432) |
| Caddy | 2.x |
| Hosting | Railway (proxy, frontend, backend, cron) |

## Structural Seed

```mermaid
flowchart LR
  subgraph Phone["Browser / installed PWA"]
    UI[Next.js client app] --> IDB[(IndexedDB via Dexie)]
    SW[Service worker] -.precache.-> UI
  end
  subgraph Railway
    PX[Caddy proxy]
    FE[frontend: Next.js app shell]
    BE[backend: FastAPI]
    CRON[cron: weekly greeting]
  end
  UI -->|HTTPS| PX
  PX -->|everything else| FE
  PX -->|/api| BE
  CRON --> BE
  BE -->|session pooler| PG[(Supabase Postgres)]
  BE --> OR[[OpenRouter]]
  BE --> WP[[Web Push services]]
```

**Environments:** `local` (Docker Compose: proxy, frontend, backend, Postgres; mocks, no secrets) and `production` (Railway + Supabase). Alembic migrations run as Railway pre-deploy. No staging for the prototype.

```mermaid
erDiagram
  USER ||--o{ RECORD : owns
  USER ||--o{ PUSH_SUBSCRIPTION : opts_in
  USER ||--o{ GREETING_SENT : receives
```

The server stores every synced entity in the generic `RECORD` table (AD-7); its kinds and their relations live on the device:

```mermaid
erDiagram
  USER_SETTINGS ||--o| SPLIT : active
  SPLIT ||--o{ WORKOUT : rotates
  WORKOUT ||--o{ SESSION_STARTED : snapshotted_by
  SESSION_STARTED ||--o{ SET : logs
  SESSION_STARTED ||--o| SESSION_FINISHED : ends
  SESSION_STARTED ||--o| SESSION_FEEDBACK : rated_by
  SET ||--o| NUDGE_ANSWER : answers
  GOAL_CHANGE }o--|| USER_SETTINGS : applies_to
  BUDDY_LOOK ||--|| USER_SETTINGS : belongs_with
  ROOM_COLORS ||--|| USER_SETTINGS : belongs_with
```

```text
reproute/
  content/              # reviewed JSON: messages, split templates, exercises, equipment, how-to
  frontend/
    src/app/            # routes: onboarding, hjem, rom, plan, fremgang, buddy; serwist route
    src/features/       # gym-room, logging, plan, progress, buddy, onboarding
    src/rules/          # pure game rules + tests
    src/data/           # Dexie schema, repositories, outbox, applyRemote
    src/sync/           # sync client
    src/api/            # all HTTP calls
    src/sw.ts           # service worker source
  backend/
    app/modules/        # identity, sync, ai, push
    alembic/
  proxy/Caddyfile
  docker-compose.yml
  .github/workflows/    # CI
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Account, onboarding (FR-1) | `features/onboarding`, `backend identity` | AD-8, AD-7, AD-20 |
| Goals, Reality Check, Splits (FR-2, FR-5–FR-11) | `features/onboarding`, `features/plan`, `rules/`, `backend ai` | AD-6, AD-9, AD-10, AD-17 |
| Buddy, room colors, Premium mock (FR-3, FR-4, FR-22, FR-24) | `features/buddy` | AD-8, AD-11, AD-15 |
| Gym Room, mini-map, finish (FR-12–FR-14, FR-25) | `features/gym-room`, `rules/` | AD-2, AD-4, AD-11, AD-16, AD-18 |
| Set logging, Effort, nudge, How-To (FR-15–FR-17, FR-23) | `features/logging`, `rules/` | AD-2, AD-3, AD-10, AD-19 |
| XP and Level (FR-26) | `rules/` | AD-2, AD-4 |
| Dashboard, Mood, Streak, Progress (FR-18–FR-20) | `features/hjem`, `features/progress`, `rules/` | AD-2, AD-4, AD-5, AD-6, AD-17 |
| Offline and sync (FR-21, NFR-3) | `data/`, `sync/`, `api/`, `backend sync`, `sw.ts` | AD-1, AD-3, AD-7, AD-12, AD-19, AD-20 |
| Weekly greeting, settings (FR-27, FR-28) | `features/buddy`, `backend push`, cron | AD-13, AD-14, AD-15 |
| Speed, accessibility, language (NFR-1, NFR-7, NFR-8) | all screens | AD-10, AD-11 |

## Deferred

- **Privacy and compliance** (NFR-5): GDPR, under-18 Users, account deletion and data export. Before launch. *Planned in Epic 8 (Stories 8.3 to 8.5); the age limit and the privacy note wait for a decision.*
- **Backup** of Supabase to offsite storage (R2) and **uptime monitoring**. Before launch. *Planned in Epic 8 (Story 8.6).*
- **Password reset email** (provider such as Resend). Before launch; the prototype resets manually. *Planned in Epic 8 (Story 8.2): a single-use emailed link through Resend, with a mock without a key. Rate limiting of the sensitive endpoints is Story 8.1.*
- **Admin content editing.** Content changes ship as app versions until then.
- **Staging environment.** Not needed for the prototype.
- **Server trust in client data.** Records are accepted as sent; revisit if XP ever becomes social or paid.
- **Content decisions inside AD-10 / AD-2:** Exercise library and Exercise → Equipment mapping (PRD Q1), default Effort scale (Q13; the UX spine proposes Light/medium/heavy), nudge thresholds (Q10), the FR-6 conflict function.
- **Dexie and Alembic schema migrations:** owned by the code from the first scaffold; every record carries `schemaVersion` (AD-7).
