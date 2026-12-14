# Epic 6 Context: Online: account, sync and AI

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The User gets a real account (email and password), signs in on another device, and their data syncs between devices. With a connection, Buddy personalizes the Reality Check wording and the Split choice. Everything keeps working offline and without a valid login; only sync and AI need a token.

## Stories

- Story 6.1: Create my account
- Story 6.2: Sync my data in the background of normal use
- Story 6.3: Sign in on another device and merge
- Story 6.4: Stay usable when my login expires
- Story 6.5: Buddy's personal touch with AI

## Requirements & Constraints

- Onboarding works fully offline. An offline-created profile keeps only the email (a pending account, `deviceSettings.pendingEmail`); the password is never written to device storage. On reconnect Buddy asks once for the password and the backend creates the account. If account creation fails (e.g. email taken) no local data is lost.
- Password managers and paste always work in the login fields (`new-password` / `current-password`). Signing in to an existing account needs a connection.
- Email taken: the User picks "Bruk en annen e-post" or "Logg inn på den kontoen" (sign-in arrives in 6.3). On sign-in all local events merge into the account; the account's existing Split and goal history are kept; singletons (`buddy-look`, `room-colors`, `user-settings`) resolve by last-write-wins.
- The app works without a valid token. On expiry sync pauses and Buddy asks once to sign in again; local data is kept.
- Sync never runs in the background (no Background Sync) and logging never waits for it. Sync status shows only in Innstillinger → Konto; nothing is announced.
- AI never authors text: it returns only ids (Split templates, allowed adaptations, message lines) validated against `content/`; rule-based result always shown first; the request carries only goals and Reality Check answers (never name, email or history).
- Never log passwords, tokens or training data. Secrets only in environment variables; production refuses to start with a missing or default `JWT_SECRET`. Integrations (OpenRouter) have deterministic mocks and `FEATURE_AI` / `NEXT_PUBLIC_FEATURE_AI` flags.
- All UI strings bokmål, from `content/` / `ui.nb.json`. Hit areas ≥ 44 × 44 px.

## Technical Decisions

- Backend modules `identity`, `sync`, `ai`, `push` live under `backend/app/modules/` (currently empty stubs). FastAPI, async SQLAlchemy, Alembic migrations (each story's migration creates only its own tables), pytest. Passwords hashed with bcrypt; app JWT valid 30 days, sent as `Authorization: Bearer`. API is JSON over same-origin `/api/*`; errors are `{ "error": { "code", "message" } }`.
- The client JWT is kept in `deviceSettings` (IndexedDB, never in the outbox, never synced).
- Sync contract: wire envelope `{ id, type, schemaVersion, userId, updatedAt, deviceId, deletedAt, data }`, `userId` always from the JWT. One generic `records` table keyed unique on `(user_id, type, id)` with a server sequence number; last-write-wins per `(type, id)`; push idempotent on `(type, id, updatedAt, deviceId)`; events are never overwritten and a second `SessionFinished` for a Session is rejected; a `SessionStarted` and `SessionFinished` share the Session id. Pull is by cursor; pulled records go through `applyRemote()`, which never writes to the outbox.
- Client writes go only through `frontend/src/data` repositories (local write plus outbox entry in one Dexie transaction); events are keyed `[type+id]` locally. New client code: `src/sync/` (sync client) and `src/api/` (all HTTP calls).
- Derived state stays facts-only; `rules/` imports no `@/data`.

## UX & Interaction Patterns

- Pending account: Buddy asks for the password once in the Speech box with a password field; submitting creates the account. Errors use an ink error line with "!" under the field, focus moved there.
- Innstillinger gets a "Konto" section: the account email, or "Kontoen lages når du er på nett igjen." for a pending account; later stories add sync status ("Synket kl. 14:02" / "Venter på nett"), "Logg inn" and "Logg ut".
- One polite status region per screen; sync is never announced. Offline: no blocking banner. The AI-needs-connection Buddy line shows once, never failing silently.

## Status and decisions after 6.1–6.4

- Built: register and login (bcrypt, 30-day JWT in `deviceSettings`), sync (`records` unique on `(user_id, type, id)`, per-user `seq`, LWW, `applyRemote`, single-flight engine), sign-in on another device (a fresh device adopts the account), expiry (`authExpired`, Buddy asks on Hjem, `Logg ut`, in-place data removal). The app token comes from `usableToken()`; AI needs it like sync does.
- AI (Story 6.5) is a selector of ids only. Decided: three adaptations (`adaptation.fewer-sets`, `adaptation.shorter-workouts`, `adaptation.focus-first`, at most two per option, deterministic in `rules/`), Reality Check lines keyed by topic, three `plan-why` lines, the caption "Tilpasset av Buddy"; the AI may reorder the rule-based options (down to two) but never add a template the rules left out. See `.docs/planning-artifacts/epic-6-5-ai-content-draft.md`.
- The backend deploys with `backend/` as its root, so it cannot read `content/`: the AI module keeps an id snapshot that a test holds equal to `content/`.

## Cross-Story Dependencies

- 6.1 builds the Konto section and the token storage that 6.2–6.4 extend; 6.2 needs the account (JWT) from 6.1; 6.3 and 6.4 need 6.1 and 6.2.
- 6.3's "Logg inn på den kontoen" completes 6.1's email-taken path.
- 6.5 builds on the Step 5 and Step 6 screens (also reused by Endre mål) and on the token from 6.1–6.4; its content decisions are made.
- Depends on Story 2.1 (pending email, onboarding Step 1) and Story 5.1 (Innstillinger).
