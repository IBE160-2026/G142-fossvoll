---
title: "Story 8.6: Know the deploy worked, and keep a copy"
type: 'feature'
created: '2026-12-14'
status: 'in-progress'
baseline_commit: '1a753e2'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-8-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A green deploy job only means the code was uploaded, `/api/health` says ok even when the database is gone, and nothing records that the data can be got back.

**Approach:** Health also checks the database and reports the Alembic revision, the deploy job waits for the live app to report both, and `docs/ops.md` lists the backup, restore and uptime checks for Jens (AR-30).

## Boundaries & Constraints

**Always:**
- `GET /api/health` answers `200 {"status":"ok","db":"ok","revision":"<alembic revision>"}`. If the database cannot be reached, or does not answer within 2 s, it answers `503` in the API's error shape. It stays public and unlimited.
- The deploy job polls `<APP_URL>/api/health` after the three Railway deploys for up to 5 minutes and fails unless it sees `db: "ok"` and the newest revision in `backend/alembic/versions`. It prints the last response.
- The newest revision is worked out from the repo at run time, never written down.
- No database URL, password or host appears in the health answer or its log line.
- Items in `docs/ops.md` are unchecked, with blank date and evidence. Only Jens fills them in.

**Never:**
- Pushing, deploying, Railway commands, setting repository variables or secrets, or calling the live app; backup scripts or scheduled dumps; a migration; anything beyond `status`, `db` and `revision` in the answer.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Healthy | database migrated | 200 with `db: "ok"` and the revision | N/A |
| Not migrated | no `alembic_version` table | 200, `revision: null` | The deploy check fails |
| Database down | connection refused | 503 `database_unavailable` | Logs the exception type only |
| Database hung | accepts, never answers | 503 after 2 s; the check itself is given up after 15 s | Same |
| Slow to connect | over 2 s to open a connection | 503 until the connection is open, then 200 | Same |
| Deploy, old app first | old `{"status":"ok"}`, then the new answer | Keeps polling, passes | N/A |
| Deploy, never right | 503, 502 page, no connection or another revision for 5 min | Job fails | Prints the last response |
| `APP_URL` missing or without `https://` | variable not set | Job fails at once | Says what to set |
| Two heads | parallel migrations not merged | The check fails | Alembic's own error |

</frozen-after-approval>

## Code Map

- `backend/app/db.py` -- new `database_revision(engine)`: `SELECT 1`, then `alembic_version` if the table exists. `DatabaseProbe` runs one at a time.
- `backend/app/main.py` -- `health` waits 2 s for the probe (on `app.state`) and raises `ApiError(503, ...)`.
- `backend/scripts/check_deploy.py` -- new: newest revision through Alembic's `ScriptDirectory`; polling with injected fetch, clock and sleep; URL from `APP_URL`.
- `.github/workflows/ci.yml` -- `deploy`: run the script after the deploys. `e2e`: run it against the Compose stack, so it is proven before it gates a deploy.
- `docs/deploy.md`, `.docs/phone-test-checklist.md` -- `APP_URL`, the new answer, what a red check means.
- `docs/ops.md` -- new: backups, restore trial, uptime monitor.
- `frontend/e2e/smoke.spec.ts` -- asserts the old body exactly.
- `docker-compose.yml`, Railway healthchecks -- already call `/api/health`; no change.

## Tasks & Acceptance

**Execution:**
- [x] `backend/app/db.py`, `main.py` -- health checks the database
- [x] `backend/scripts/check_deploy.py`, `.github/workflows/ci.yml` -- wait for the deploy
- [x] `backend/tests/test_health.py`, `test_check_deploy.py` -- the matrix rows
- [x] `frontend/e2e/smoke.spec.ts` -- the new answer
- [x] `docs/deploy.md`, `docs/ops.md`, `.docs/phone-test-checklist.md`
- [ ] Jens: the three items in `docs/ops.md`

**Acceptance Criteria:**
- Given `docs/ops.md`, then Supabase backups, the restore trial and the uptime monitor each have a date and named evidence, filled in and checked off by Jens. **Open.**
- Given CI, then ruff, pytest, lint, `tsc`, Vitest and the full Playwright suite pass.

## Decisions for Jens

1. **A missing `APP_URL` fails the deploy job** instead of skipping the check. Set it before merging.
2. **The check does not prove that the new code is serving.** It asks for what the story asks: the live app answers, reaches the database and is at the newest revision. After a deploy without a migration the old backend passes it at once, and Alembic runs before the new backend takes over, so the old one can report the new revision too. Proving it needs a build id in the health answer; not added.
3. **A `503` uses the API's usual error shape** (`database_unavailable`) after 2 s. A check that is still running is left running and shared, never cancelled, so health holds at most one database connection.
4. **Backups may cost money.** As far as is known, Supabase's free plan has no automatic backups. Nothing was bought or worked around; `docs/ops.md` asks you to check the plan first.
5. **The story stays `in-progress`** until the three checks in `docs/ops.md` are done.

## Implementation Notes

- Implemented directly, without a subagent.
- The `docs/ops.md` restore commands were rehearsed against the local stack's database (revision and both accounts came through). No Supabase project was touched.
- Verified 2026-12-14: ruff, pytest 152, lint, `tsc`, Vitest 947. Playwright on port 8086: the full run gave 469 passed, 1 skipped and 18 failed while another session's tests loaded the machine; all 18 passed when rerun with one worker. The workflow change itself runs first on GitHub.

## Spec Change Log

## Review Triage Log

Pass 1, 2026-12-14, inline self-review of the diff and the runs against the stack.

| Finding | Verdict | Evidence and route |
|---|---|---|
| The last polling attempt had 1 s, so with a hung database the job printed a client timeout instead of the app's 503 | medium | Seen with the database paused; patched (at least 5 s), with a test. |
| Cancelling the check at 2 s threw away a connection still being opened, so health stayed at 503 while sign-in worked | high | Seen on a loaded machine (40 failed Compose healthchecks in a row). Patched: the check is left running and shared; reproduced with a relay adding 3 s per connect, which now gives 503, 503, 200, with two tests. |
| The check can pass against the old backend | medium | Follows from the story's own criterion; Decision 2, deferred. |
| After a restore, devices neither resend nor reliably receive records | medium | Read in `sync/service.py` and `sync/engine.ts`, not tried; noted in `docs/ops.md`, deferred. |
| `HEAD /api/health` answers 405, which some uptime monitors send | low | Confirmed; the story asks for `GET`. `docs/ops.md` says to use a keyword monitor. |
| Health now reaches the database for anyone, without a limit | low | One check at a time, so one connection; Story 8.1 keeps health unlimited. Rejected. |
| The proxy's Railway healthcheck now fails a proxy deploy while the database is down | low | `/api/health` goes through the proxy. Accepted: nothing works without the database anyway. |

## Design Notes

The head is read through Alembic rather than from file names, so a migration added by another story is picked up and two unmerged heads fail the check. `railway up` uploads are unchanged: `uv` is set up in the deploy job only after them.

## Verification

**Commands:**
- `cd backend && uv sync --frozen && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: pass
- `docker compose -p reproute86 -f docker-compose.yml -f <override mapping the proxy to 8086:80> up -d --build --wait`, then `APP_URL=http://localhost:8086 uv run python scripts/check_deploy.py` in `backend/` -- expected: passes; fails with the database stopped or paused and with another revision
- `BASE_URL=http://localhost:8086 npx playwright test` in `frontend/` -- expected: all pass

**Manual checks (if no CLI):**
- After merge: the deploy job's last step is green and shows the live answer.
