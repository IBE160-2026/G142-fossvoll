# Epic 8 Context: Launch readiness: limits, reset, export, deletion and operations

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Before real Users arrive: the server limits how fast anyone can try, a User who forgot the password can get back in, can download and delete their data, the age limit and the privacy note are decided, and every deploy is checked and backed up.

## Stories

- Story 8.1: Limit how fast anyone can try
- Story 8.2: Forgot my password
- Story 8.3: Download my data
- Story 8.4: Delete my account
- Story 8.5: Age limit and privacy note
- Story 8.6: Know the deploy worked, and keep a copy

## Requirements & Constraints

- Rate limiting covers login, register, AI advice, and the later password reset, export and account deletion endpoints. Sync is not limited.
- Training and health data belong to the User: it can be downloaded and permanently deleted. Exports never hold a password hash, token or another User's data.
- No email, token or password appears in logs; rate-limit keys are never logged.
- Password reset never reveals whether an email has an account.
- Normal use must never hit a limit.

## Technical Decisions

- JSON over same-origin `/api/*`; errors are `{ "error": { "code", "message" } }`; auth is `Authorization: Bearer <JWT>`.
- A limit reached answers `429 too_many_requests` with `Retry-After` in seconds.
- Rate limiting is in-process sliding windows. Counters reset on restart; Railway runs one instance.
- A Caddy proxy is the single public origin: `/api/*` goes to the backend, the rest to the frontend. Only `frontend/src/api` calls the backend.
- Environments are local Docker Compose (mocks, no secrets) and production (Railway + Supabase). External services have deterministic mocks when no key is set.
- The app is local-first: a server refusal must never block training or lose local data.

## UX & Interaction Patterns

- Copy is calm bokmål. Form errors are shown inline under the form, wired to the fields for screen readers.
- Background work (sync, AI) fails quietly and retries on the next trigger.

## Cross-Story Dependencies

- Story 8.1 comes first so the endpoints of 8.2–8.4 are protected from the start.
- Story 8.4 offers the download from Story 8.3.
- Story 8.5 is blocked until the minimum age, data region and processor list are decided.
- Story 8.6 can run at any time.
