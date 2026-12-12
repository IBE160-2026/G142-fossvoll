---
title: 'Story 2.1: Onboarding frame and account step'
type: 'feature'
created: '2026-12-12'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'a948f2fbab2fbbe6645a596e75ba95fa5379ec8d'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A first launch seeds a temporary plan and lands on Hjem. There is no onboarding, so a new User never gives an email and cannot be led step by step with progress that survives a closed app.

**Approach:** Add a full-screen `/onboarding` flow with the frame (header "Steg n av 6", Back, focus and title per step, resume) and Step 1 Konto (email only, kept locally as a pending account). New installs go to onboarding instead of getting the seed plan at start (FR-1, AR-20, UX-DR16, UX-DR22).

## Boundaries & Constraints

**Always:**
- Onboarding state is device-local (`deviceSettings`, no outbox): current step, the pending email, and a completed flag. It never syncs in this epic. No password field and no password is ever stored.
- A device whose `user-settings.activeSplitId` is already set counts as onboarded (existing installs keep Hjem).
- While onboarding is incomplete, every app route (Hjem, tabs, `/rom`) redirects to `/onboarding`; no Tab bar or rail there. Once complete, `/onboarding` redirects to Hjem. Nothing renders until the state has loaded, so there is no flash of Hjem.
- Header: `HeaderBar` with the read-only "Steg n av 6" and a Back icon (hidden on Step 1) that goes back one step and keeps all answers. On every step change focus goes to the step's `<h1>` and the document title changes ("Konto – RepRoute"). Each question is a `fieldset` with a visible `legend`.
- Step 1: a Text field (new kit component: visible label, 16 px, `autocomplete="email"`, paste and password managers allowed) validated on blur: ink error line with "!", `aria-invalid`, `aria-describedby`. NESTE is never disabled; with the email missing or invalid it focuses the field and shows the line. A valid NESTE stores the email, announces Buddy's "Jeg lager kontoen din så fort vi har nett." once, and moves on. A caption "Kontoen lages når du er på nett igjen." shows on the step.
- All strings in `content/` (bokmål); the Buddy line is a reviewed `content/` line.
- **Decision (Jens, 2026-12-12):** Steps 2–6 are minimal placeholders for now: each has its own `<h1>` and document title, Back and NESTE. NESTE on Step 6 writes the seed plan (`ensureSeedPlan`), marks onboarding complete and goes to Hjem. Stories 2.2–2.6 replace one placeholder each, and 2.6 retires the interim seed.

**Never:**
- Account creation, sign-in, email-taken handling or any network call (Epic 6). Real content for Steps 2–6 (Stories 2.2–2.6). Changing `ensureSeedPlan` itself or the Story 1.4 seed tests.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First launch | fresh install | `/onboarding`, Step 1, no seed plan written, no Tab bar | N/A |
| Valid email | "john@example.no", NESTE | email stored locally, Buddy line announced, Step 2 | write fails → stay, error logged |
| Missing | empty, NESTE | focus on the field, line "Skriv inn e-posten din" | N/A |
| Invalid | "john@", blur or NESTE | line "Sjekk e-posten din", `aria-invalid` | N/A |
| Back | Step 3 → Back | Step 2 with answers kept; no Back on Step 1 | N/A |
| Resume | reload on Step 3 | Step 3, email prefilled on Step 1 | N/A |
| Existing install | `activeSplitId` set | Hjem as before, `/onboarding` redirects to Hjem | N/A |
| Finish (interim) | NESTE on Step 6 | seed plan written, flag set, Hjem | write fails → stay, error logged |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/features/app/AppStart.tsx` -- `startApp()` calls `ensureSeedPlan()`; remove that call (new installs get onboarding). `ensureUserSettings()` stays.
- `src/data/plan.ts` -- `ensureSeedPlan()` stays as is; the interim finish and Epic-1-era tests reuse it. Story 2.6 retires the interim use.
- `src/data/device-settings.ts` -- `DeviceSettings` keys (`getDeviceSetting`, `setDeviceSetting`, `useDeviceSetting`). Add `onboardingStep`, `onboardingCompleted`, `pendingEmail`. Never in the outbox.
- New `src/data/onboarding.ts` -- `useOnboarding()` (loading / step / email / completed, treating `activeSplitId` as completed), `saveEmail`, `goToStep`, `completeOnboardingInterim`. Test in `onboarding.test.ts` (use `test-db.ts`).
- New `src/rules/email.ts` -- pure `validateEmail(text)` → `"missing" | "invalid" | null`. Vitest.
- `src/app/(tabs)/layout.tsx`, `src/app/rom/page.tsx` -- wrap in a new client `OnboardingGate` (`src/features/onboarding/OnboardingGate.tsx`): renders nothing until loaded, redirects with `router.replace`.
- New `src/app/onboarding/page.tsx` + `src/features/onboarding/OnboardingView.tsx` -- the frame and steps; `StepAccount.tsx`; placeholder step component (if A). Reuse `kit/HeaderBar` (`onBack`, `sub`, `titleAs="h1"`), `ButtonPrimary`, `SpeechBox`, `RpgBox`, `useStatus`.
- New `src/features/kit/TextField.tsx` (+ `kit.css`, `index.ts`, demo in `app/komponenter/kit-demo.tsx`) -- tokens `--text-field-*` exist; model the error line and "!" on `Stepper`.
- `src/app/page-routes.ts`, `src/app/document-title.ts` -- add `/onboarding` to the precached routes. `RouteFocus` already focuses `main h1` on pathname change; onboarding changes step without a route change, so focus the `<h1>` in the view's own effect (skip the first load).
- `content/ui.nb.json`, `content/buddy.nb.json`, `src/content/content.test.ts`, `src/content/index.ts` -- onboarding strings and the new Buddy line category (`account-pending`).
- `e2e/room.ts`, `e2e/views.ts`, specs that call `page.goto("/")` -- a shared helper that gets a fresh install past onboarding; new `e2e/onboarding.spec.ts` (matrix rows, axe, offline).

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/email.ts` + test -- validation rule: missing, invalid, valid (paste with spaces trimmed)
- [x] `src/data/device-settings.ts`, `src/data/onboarding.ts` + test -- state, resume, existing install is complete, interim finish seeds once
- [x] `src/features/kit/TextField.tsx` + CSS + demo -- accessible field with blur validation
- [x] `content/*`, `content.test.ts`, `src/content/index.ts` -- strings and the Buddy line
- [x] `src/features/onboarding/*`, `src/app/onboarding/page.tsx`, `OnboardingGate`, layouts, `AppStart`, `page-routes.ts` -- the frame, Step 1, redirects, no seed at start
- [x] `e2e/*` -- helper for the existing specs; `onboarding.spec.ts` for the matrix, focus and title per step, resume after reload, 320 px / 200 % and axe

**Acceptance Criteria:**
- Given a fresh install, when the app opens, then onboarding Step 1 shows full-screen with no Tab bar and `splits` and `workouts` are empty.
- Given any step, when it changes, then focus is on its `<h1>` and the document title changes.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Onboarding state lives in `deviceSettings` (`onboardingStep`, `onboardingCompleted`, `pendingEmail`); `data/onboarding.ts` derives "completed" from the flag or an existing `activeSplitId`. `useOnboarding()` starts later mounts from the last known state (module cache), so a view reached by a route change has its `<h1>` for the focus move. `AppStart` primes it on every page.
- `OnboardingGate` wraps the tab layout and `/rom`; `/onboarding` leaves for Hjem once completed.
- Steps 2–6 are `StepPlaceholder`s; Step 6 runs `completeOnboardingInterim()` (seed plan, then the flag).
- The step title is kept by `useDocumentTitle` (a `MutationObserver` on `<head>`): Next sets its own title after the redirect from Hjem, after the view's first effect.
- e2e: `e2e/fixtures.ts` wraps `page.goto` so a fresh install is onboarded through the UI, then the requested page loads as a first load. All specs except `onboarding.spec.ts` use it. The Toast tests onboard before installing their fake clock.
- Prettier at `--print-width 120` matches the repo's existing style.
- Verified: lint, `tsc`, Vitest 373, Playwright 200 (12 new). Three tests are known to flake under `--workers=4` (the Edge chip, Joystick first-move and hold-repeat stepper timing) and passed on rerun.

## Spec Change Log

## Review Triage Log

Pass 1: inline self-review of the diff (no review subagents were launched; none were requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | A typed but unsubmitted email is lost on reload | low | The AC resumes "earlier answers"; an answer is saved on NESTE. Saving per keystroke would write the email on every change | reject |
| 2 | self | `OnboardingView` and the gate can both call `router.replace("/")` after Step 6 | low | Same target, idempotent; the e2e finish test lands on Hjem once | reject |
| 3 | self | The "write fails → stay" matrix cases (email save, interim finish) have no test | low | Both paths only log and leave the step; the repository transaction is covered by Vitest. Forcing an IndexedDB failure in e2e adds fragile hooks | reject |
| 4 | self | An existing install whose seed failed earlier (no `activeSplitId`) now meets onboarding | low | Intended: it has no plan, and onboarding ends in the same seed | reject |

## Design Notes

- **Why `deviceSettings`, not `UserSettings`:** the pending email and progress must never reach the outbox in this epic (AR-20); `UserSettings` is synced last-write-wins.
- **Existing installs:** `activeSplitId` set means onboarded, so no migration and no new Dexie version.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
