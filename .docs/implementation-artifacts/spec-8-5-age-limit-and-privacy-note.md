---
title: "Story 8.5: Age limit and privacy note"
type: 'feature'
created: '2026-12-15'
status: 'in-review'
baseline_commit: '19b358c30dc98fe03f10f58b7a6223e221546387'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-8-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A User cannot read, before trusting the app with training and health data, what is stored, where, who handles it, how long it is kept, and how to download or delete it (NFR-5). The story was blocked on three decisions.

**Approach:** The decisions were taken by the user on 2026-12-14 and override the AC text. **No age limit**: Step 1 gets no age confirmation and nothing about an age is stored (the AC's confirmation and "kept with the account" are dropped). **Data region West EU.** **Four processors** named in the note: Supabase (database), Railway (hosting), OpenRouter (AI; only goals and Hverdagen din answers), Resend (reset mail; the e-mail address). **No contact address** in the note (the AC's contact address is dropped). The note becomes its own page, `/personvern`, linked from Step 1 and from Innstillinger.

## Boundaries & Constraints

**Always:**
- Full note in reviewed bokmål in `content/ui.nb.json` (`personvern.*`): what is stored; where (phone; Supabase West EU once there is an account); who handles it and what each gets; how long it is kept; how to download ("Last ned dataene mine", Konto) and delete ("Slett kontoen"; the phone keeps its copy; "Fjern dataene på denne enheten" removes it). Button names come from the same content keys the buttons use. Short paragraphs, plain words, no legalese.
- `/personvern`: static page outside the tab shell and the onboarding gate, with its own `<h1>` "Personvern" and title "Personvern – RepRoute"; in `PAGE_ROUTES` (precached) and `e2e/views.ts`. Works offline and on a phone that has not onboarded.
- Step 1 has a text link to it. Following it and going back leaves the step and the typed e-mail as they were (not the password; it is never kept).
- Innstillinger keeps a short Personvern section with a link to the full note; the note itself is not duplicated.

**Never:**
- An age field, age checkbox or stored age confirmation; a contact e-mail address; a new dependency, migration or backend change; text claiming more than the app does.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| From Step 1 | e-mail typed, tap "Personvern" link | `/personvern`; Back returns to Step 1 with the same e-mail | N/A |
| Direct or offline | cold load of `/personvern` offline, not onboarded | the note renders from the precache; Back goes to Hjem, which sends an unfinished onboarding to Step 1 | N/A |
| From Innstillinger | tap the link | the note; Back returns to Innstillinger | N/A |
| Accessibility | 320 px | no horizontal scroll, no control under 44 px, no axe violation | N/A |

</frozen-after-approval>

## Code Map

- `frontend/src/app/personvern/page.tsx` (new) -- metadata + `PersonvernView`, like `app/logg-inn/page.tsx`.
- `frontend/src/features/account/StandaloneScreen.tsx` -- reuse (`<h1>`, no tab shell, outside the gate).
- `frontend/src/features/privacy/PersonvernView.tsx`, `PrivacyLink.tsx` (new) -- the note; the link and the Back control (module flag set by the link: Back goes `router.back()` if the User came from inside the app, else to `/`).
- `frontend/src/features/privacy/email-draft.ts` (new) -- in-memory draft of Step 1's e-mail, survives client-side navigation only.
- `frontend/src/features/onboarding/StepAccount.tsx` -- link under the form; e-mail state starts from the draft and writes to it.
- `frontend/src/features/buddy/InnstillingerView.tsx` -- Personvern section shortened to a summary and the link.
- `frontend/src/app/page-routes.ts`, `frontend/e2e/views.ts` -- `/personvern`.
- `content/ui.nb.json` -- `screen.personvern.title`, `personvern.*`, `innstillinger.privacy.*`; `docs/deploy.md` -- Supabase and Railway regions set to West EU.
- Tests: `frontend/src/content/content.test.ts` (note keys), `frontend/src/features/privacy/*.test.ts`, `frontend/e2e/personvern.spec.ts`, `e2e/innstillinger.spec.ts` (old privacy test).

## Tasks & Acceptance

**Execution:**
- [x] `content/ui.nb.json` -- the full note, link texts, title
- [x] `features/privacy/*`, `app/personvern/page.tsx`, `page-routes.ts`, `e2e/views.ts` -- the page, the link, Back, the e-mail draft
- [x] `StepAccount.tsx`, `InnstillingerView.tsx` -- the two links
- [x] `docs/deploy.md` -- region West EU
- [x] Vitest (content: every processor, every button name quoted, no emoji, no e-mail address; draft), Playwright `personvern.spec.ts`, update `innstillinger.spec.ts`

**Acceptance Criteria:**
- Given Step 1 with an e-mail typed, when I open the note and go back, then I am on Step 1 with the e-mail still typed and no account was made.
- Given the note, then it names Supabase, Railway, OpenRouter and Resend with what each gets, says "West EU" data, how long data is kept, and quotes the real download and delete button names.
- Given a phone that has not onboarded and is offline, then `/personvern` opens from the precache.
- Given CI, then ruff, pytest, lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Implemented directly, without a subagent (standing preference for inline work). No backend change, no migration.
- Found by the e2e: onboarding's `useDocumentTitle` watcher put the old title back in the same commit that mounted `/personvern`, so the note showed "Konto – RepRoute". `PrivacyLink` now calls `releaseDocumentTitle()` (new, in `use-document-title.ts`) before a plain-click navigation; the next onboarding mount sets the step title again. Not unit-tested (Vitest runs in `node`); covered by the title assertion in `personvern.spec.ts`.
- `docs/deploy.md` now says Supabase region West EU (Ireland) and Railway EU West (Amsterdam), so the live projects match the note.

## Spec Change Log

## Review Triage Log

Pass 1, inline self-review.

| Finding | Verdict | Evidence and route |
|---|---|---|
| Title stayed "Konto – RepRoute" on `/personvern` (the onboarding title watcher won the race) | high | Found by `personvern.spec.ts`; fixed with `releaseDocumentTitle()` in `PrivacyLink`. |
| Ctrl/Cmd-click or middle-click would release the title and mark the arrival without navigating | low | Fixed: only a plain primary click does either. |
| A stale e-mail draft could reappear at Step 1 after an account was made or Fjern dataene | low | Draft is cleared when the account or pending e-mail is saved; the saved e-mail wins over the draft. |
| Note claims only what the app does (backups, push service, Railway pass-through) | medium | Backups and the browser push service are named in the note; the retention period of backups is left unsaid and listed as open. |
| Innstillinger test of the old `privacy.stored/ai` keys | low | Replaced by the summary and link test. |

## Handoff

**Verified, on the final code:**
- Backend (no change): ruff and format clean, pytest 229 passed.
- Frontend: eslint and `tsc` clean, Vitest 1127 passed (6 new: 4 content, 2 privacy).
- Playwright against the isolated stack, chromium and webkit-iphone, `--workers=2`: `personvern`, `innstillinger`, `onboarding`, `a11y`, `shell`, `offline`, `account`, `signin` 204 passed. The full suite is run once at the end of Epic 8.

**Unverified:** the note's wording by a lawyer or the real Supabase/Railway regions; backup retention at Supabase; a real phone.

## Design Notes

- **Own route, not a section of Innstillinger.** Innstillinger lives behind the onboarding gate, so a note that must be readable at Step 1 (before an account, on a phone that has not onboarded) cannot be a section there. One canonical page, linked from both places, avoids two copies drifting apart. It follows `/logg-inn` and `/glemt-passord`: static, outside the shell, precached.
- **Typed e-mail kept by a module-level draft**, not by storing it: `saveEmail` would make a pending account, which the User did not ask for. A client-side navigation keeps the module alive; a reload loses the draft (as before). The password is never kept.
- **Back** is a button that uses history only when the User arrived by the app's own link, else a link to `/` (a shared or typed address). Query strings are avoided because the service worker precache ignores them.
- **"How long it is kept"** is the truthful answer for today: on the server until the User deletes the account (then at once and for good); on the phone until the User removes it; a reset link works for 1 hour. The AC asks for a period; there is no retention rule in the app beyond these. Database backups (Story 8.6) may hold a deleted account for a short time; the note says so without a number, because the retention is a Supabase plan setting nobody has fixed.
- **A fifth party is named in one line:** the Monday greeting is delivered by the browser's own push service (Google, Apple or Mozilla). The decision lists four processors; leaving this out would understate. Easy to remove.
- **Open before real users (not in the app):** the minimum age and consent for children under 13 (no age limit was chosen); GDPR contact details; the real Supabase and Railway projects set to a West EU region; Supabase backup retention.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest -q` -- expected: pass (no backend change)
- `BASE_URL=http://localhost:8087 npx playwright test personvern innstillinger onboarding a11y shell --workers=2` -- expected: pass
