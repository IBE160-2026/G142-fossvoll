---
title: 'Story 6.2: Sync my data in the background of normal use'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
baseline_commit: 'ff3840b9663574c5bacb2b79bacad350c2c80b60'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Everything a User logs lives only on the phone: the outbox fills but nothing reads it, and the server has no place to keep it, so a lost phone loses the history.

**Approach:** A backend `sync` module (the generic `records` table, `POST /api/sync/push`, `GET /api/sync/pull`) and a client `sync/` engine that, when the app opens, goes online or a save completes, pushes the outbox in batches and then pulls from its stored cursor into `applyRemote()`. Status shows only in Innstillinger → Konto.

## Boundaries & Constraints

**Always:**
- A record is identified by `(type, id)`. The table is unique on `(user_id, type, id)`; `user_id` always comes from the JWT, never from the client. Every stored change gets a per-User server sequence number `seq`, allocated under a lock on the User's row so pulls never skip a change.
- Editables: last-write-wins per whole record (later `updatedAt`, ties by the larger `deviceId`); the same `(updatedAt, deviceId)` is a duplicate and changes nothing; an older write is `stale` and is not stored. Events are never overwritten; a second `SessionFinished` for a Session is `rejected`. Unknown types are stored like editables (a newer app version).
- The outbox entry is removed once the server has answered for it (`stored`, `duplicate`, `stale` or `rejected`). A failed or unreachable push removes nothing.
- `applyRemote()` writes records without any outbox entry, applies editables only if they win over the local one, adds an event only if absent, and ignores types it does not know. Echoes of this device's own pushes change nothing.
- Sync starts on app open, on the `online` event and after a save; one run at a time, a trigger during a run asks for one more. It never runs in the background (no Background Sync), and logging never waits for it. Without a token, or on `401`, it stops quietly. Nothing is announced; failures retry on the next trigger.
- Cursor and last sync time are device-local (`deviceSettings`), never in the outbox. Konto shows "Synket kl. HH:MM" (device time zone) after a sync and "Venter på nett" while offline or before the first one.

**Never:**
- No sign-in, token refresh or expiry prompt (6.3, 6.4); no merge of a second device's profile; no deletes on the server; no push of device-local rows (`deviceSettings`, the outbox itself).
- No Dexie outside `src/data`; no HTTP outside `src/api`; no other server table.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Push new | Editable or event the server lacks | `stored`, new `seq` | N/A |
| Push twice | Same `(type, id, updatedAt, deviceId)` | `duplicate`, no new `seq` | N/A |
| Newer edit | Same `(type, id)`, later `updatedAt` | `stored`, row replaced, new `seq` | N/A |
| Older edit | Same `(type, id)`, earlier `updatedAt` | `stale`, row kept | N/A |
| Tie | Same `updatedAt`, other `deviceId` | the larger `deviceId` wins | N/A |
| Start and Finish | `SessionStarted` and `SessionFinished`, same id | Both stored, both pulled back | N/A |
| Second finish | Another `SessionFinished` for the Session | `rejected`; the first is kept | Client drops its entry |
| No / bad token | No `Authorization`, bad or expired JWT | 401 `unauthorized` | Client stops, keeps the outbox |
| Pull | `cursor=N` | Records with `seq > N` in order, `more`, new cursor | Failed pull keeps the old cursor |
| Offline mid-Session | Sets logged offline | Pushed after reconnect, none lost | Silent retry |
| applyRemote | Remote older than local / event present | Skipped | N/A |
| Own echo | Pull returns this device's own writes | No change, no outbox entry | N/A |

</frozen-after-approval>

## Code Map

- `backend/app/modules/identity/service.py` -- `read_token`; add a `current_user` dependency in `identity/deps.py` (Bearer, 401 `unauthorized`, user must exist). Reuse `settings_of`, `get_session`, `ApiError`.
- `backend/app/modules/sync/` -- new `models.py` (`Record`), `schemas.py` (envelope, push/pull bodies), `service.py` (LWW, event rules, seq under a row lock), `router.py` (`/sync/push`, `/sync/pull`); stub `__init__.py` exists. Include the router in `app/main.py` like identity; import the model in `alembic/env.py` and tests.
- `backend/alembic/versions/0003_records.py` -- new; only `records` (unique `(user_id, type, id)`, index `(user_id, seq)`).
- `backend/tests/test_sync.py` -- new, on SQLite like `test_identity.py`: every matrix row, auth, user isolation, batch limits.
- `frontend/src/api/client.ts`, `api/sync.ts` -- add `getJson`; `pushRecords`, `pullRecords` with the Bearer token.
- `frontend/src/data/sync-store.ts` -- new: `takeOutboxBatch(n)`, `ackOutbox(seqs)`, `applyRemote(records)`, cursor and `lastSyncedAt` get/set, `useOutboxCount`, `useSyncStatus`. Table by type: `UserSettings`→`userSettings`, `BuddyLook`→`buddyLook`, `Split`→`splits`, `Workout`→`workouts`, `Set`→`sets`; events → `events` (key `[type+id]`). `device-settings.ts` gets `syncCursor`, `lastSyncedAt`.
- `frontend/src/sync/engine.ts` -- new: `createSyncEngine(deps)` single-flight with rerun; `sync/SyncRunner.tsx` -- mounted in `app/layout.tsx` inside `ConnectivityProvider`; triggers on mount, `online`, and outbox growth.
- `frontend/src/features/buddy/KontoSection.tsx` -- add the sync line for an account; `content/ui.nb.json` strings.
- `frontend/e2e/fixtures.ts` -- `mockRegister` also answers `/api/sync/*` with 401 so fake-token specs make no real sync traffic; `e2e/sync.spec.ts` -- new, real backend.

## Tasks & Acceptance

**Execution:**
- [x] `backend/` -- `records` migration, sync module, auth dependency -- pytest for the whole matrix
- [x] `frontend/src/data`, `src/api` -- store, `applyRemote`, calls -- Vitest: LWW, events, unknown types, no outbox from `applyRemote`
- [x] `frontend/src/sync` -- engine and runner -- Vitest with fakes: batches, ack, 401, offline, rerun, cursor
- [x] `KontoSection`, strings -- sync status line
- [x] `e2e/` -- fixtures, `sync.spec.ts` (real stack: log offline, reconnect, server has the Sets; Konto status)

**Acceptance Criteria:**
- Given an account and Sets logged while offline, when the connection returns, then every Set reaches the server and the outbox empties.
- Given the server holds records this device lacks, when a sync runs, then they are applied locally with no outbox entry and the cursor advances.
- Given sync fails or I am offline, then nothing is announced and the next trigger retries; Konto shows the status.

## Implementation Notes

Implemented directly (no subagent). Backend: `modules/sync/{models,schemas,service,router}.py`, `modules/identity/deps.py` (`current_user_id`), migration `0003_records.py` (only `records`, unique `(user_id, type, id)`, index `(user_id, seq)`; a surrogate integer `pk` is the primary key because an id alone is not unique), `tests/conftest.py` (`db_client` on SQLite). Push answers per record `stored | duplicate | stale | rejected`; events are never overwritten (a differing event is `rejected`, which is how a second `SessionFinished` is refused); `seq` is per User, allocated as `max+1` under `SELECT … FOR UPDATE` on the User row. Pull is `GET /api/sync/pull?cursor=&limit=` with `more`.

Client: `api/sync.ts`, `data/sync-store.ts` (`applyRemote`, outbox batch and ack, cursor, `useOutboxCount`, `useLastSyncedAt`), `sync/engine.ts` (single-flight with rerun, injected deps), `sync/SyncRunner.tsx` (mounted in the root layout; app open, `online`, outbox growth), `rules/clock-time.ts`, the sync line in `KontoSection`. `mockRegister` also answers `/api/sync/*` with 401 so fake-token specs make no sync traffic.

Known limits: a record the server rejects with 422 would stop the whole batch (nothing the app writes can trigger it); on a 401 the engine stops quietly and the expiry prompt comes in 6.4; the cursor is not tied to an account (6.3 resets it on sign-in); Konto keeps showing the last sync time while online even if the server keeps failing.

## Spec Change Log

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff:

| Finding | Verdict | Evidence |
|---|---|---|
| `seq` could repeat or skip under two concurrent pushes | false | `push` takes `SELECT … FOR UPDATE` on the User row before it reads `max(seq)`, so pushes per User are serial; a pull reads only committed rows and cursors only move forward. SQLite (pytest) cannot show the lock; the Compose e2e ran the real path on Postgres. |
| Acknowledging an entry the server `rejected` or called `stale` loses data | false | `stale` means the server holds a newer write; `rejected` means it already holds that event (never overwritten). Keeping them would block the outbox for ever. |
| A crash between push and ack, or between apply and cursor, repeats work | false | Both are idempotent: the same `(type, id, updatedAt, deviceId)` is a `duplicate`; `applyRemote` skips equal writes and existing events. |
| `applyRemote` could write the outbox or echo a local write back | false | It never touches `db.outbox` (Vitest asserts an empty outbox); an equal write does not win. |
| One record the server answers 422 blocks every newer change | low | Nothing the app writes can fail validation (ids 36 chars, aware ISO times, small data, known types). Recorded as a known limit; would need a per-entry fallback. |
| Konto shows a stale "Synket kl." while online with a failing server | low | Shows the last successful sync time, which is true; "Venter på nett" shows offline or before the first sync. |
| A pull for a different account would reuse the old cursor | low | No sign-in exists yet; Story 6.3 resets the cursor on sign-in. |
| Sync traffic in every fixtures-based e2e with the fake token | medium (test infra) | Fixed: `mockRegister` also answers `/api/sync/*` with 401, which the engine treats as a quiet stop. |
| The SQLite pytest backend hides Postgres differences (JSON, timestamps, locks) | maybe-false | `0003` ran on Postgres in the Compose stack and `sync.spec.ts` pushes, pulls and checks the server's records through it. |

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: clean, all pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `docker compose up -d --build` then `cd frontend && npx playwright test` -- expected: all pass
