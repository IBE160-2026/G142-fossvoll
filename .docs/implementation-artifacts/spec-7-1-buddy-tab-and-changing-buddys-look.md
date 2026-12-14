---
title: "Story 7.1: Buddy tab and changing Buddy's look"
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
baseline_commit: '5b41a2d8826e7670c3e207c2f3b1512e32be6628'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-7-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Buddy tab is a heading plus one Menu row (Innstillinger), and after onboarding the User cannot change how Buddy looks, so he stops being "mine".

**Approach:** Turn the Buddy tab into Buddy at 6× in the home room above four Menu rows (Utseende, Rommet, Innstillinger, Premium). Utseende opens the Story 2.2 creator picks with the current look selected; every tap applies, previews live and saves the `BuddyLook` singleton at once (FR-3, UX-DR36).

## Boundaries & Constraints

**Always:**
- One shared look-picker (live 6× preview + the existing Swatch groups) used by onboarding Step 2 and Utseende; onboarding behaviour (draft in `deviceSettings`, write on NESTE, name field) stays exactly as is.
- Utseende saves through `saveBuddyLook` on each tap (LWW, outbox, no draft, no Save button) and works offline. The look shows identically on Hjem, in the Gym Room and in the finish view.
- Buddy tab: `<h1>` "Buddy" (screen-reader only, as on Hjem), the home room scene at 6× without an Emote bubble, then the four Menu rows as a labelled `nav`; each row is a whole-row link ≥ 44 px. Utseende has its own `<h1>` and document title, and its route is precached.
- **Decision (Jens, 2026-12-14):** Rommet and Premium rows open minimal placeholder screens (`/buddy/rommet`, `/buddy/premium`: own `<h1>`, document title, one "Kommer snart." line, precached) that Stories 7.2 and 7.3 replace.
- All strings bokmål in `content/`; Swatches keep their "Group: Option, valgt" names.

**Never:**
- Clothes or any Premium item (Story 7.3), room colors (Story 7.2) or any real content on the two placeholder screens, the name field, a server call, or changes to Buddy's art, body or poses.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open Utseende | saved look | Picker shows it selected at once (no flash of defaults) | N/A |
| Tap an option | "Hud: Lavendel" | Preview recolors; look saved; survives reload; same on Hjem and `/rom` | save fails → picker returns to the saved look, status line says it could not save |
| Same option again | already selected | Nothing written | N/A |
| Fast taps | several options in a row | Last tap wins; none lost | N/A |
| Old install | no `BuddyLook` row | Defaults selected; first tap creates the row | N/A |
| Onboarding Step 2 | unchanged flow | Draft, resume and NESTE work as before | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/app/(tabs)/buddy/page.tsx` -- placeholder `TabView` + one `MenuRow`; becomes the Buddy tab. `buddy/innstillinger/page.tsx` + `features/buddy/InnstillingerView.tsx` are the pattern for a sub-screen (own `<h1>`, `useStatus` for failures).
- `src/features/hjem/RoomScene.tsx` -- Hjem's 6× room; `emoteMessage` and `onEmoteTap` are required, make them optional so the Buddy tab can reuse it (`mood="happy"`). `HjemView.tsx:216` shows the sr-only `<h1>` pattern.
- `src/features/onboarding/StepBuddy.tsx` -- holds `SwatchGroup`, the `choice`/`toggle` helpers and the preview; extract them into `src/features/buddy/LookPicker.tsx` (controlled: `look`, `onChange`), leaving the form, draft, name and NESTE in StepBuddy.
- `src/data/buddy-look.ts` -- `saveBuddyLook` (no-op when unchanged), `loadBuddyLook` (async, use it to avoid the default flash), `useBuddyLook`. Do not change.
- `src/app/page-routes.ts` -- add `/buddy/utseende`, `/buddy/rommet`, `/buddy/premium` (service worker precache).
- `content/ui.nb.json` -- `screen.buddy.placeholder` goes; add menu labels, screen titles, the Kommer snart line, save-failed line. `src/content/content.test.ts` checks content.
- `e2e/views.ts`, `e2e/shell.spec.ts` (`PLACEHOLDERS["/buddy"]`, line 157), `e2e/innstillinger.spec.ts`, `e2e/onboarding.spec.ts` -- update for the new Buddy tab and add Utseende specs.

## Tasks & Acceptance

**Execution:**
- [x] `src/features/buddy/LookPicker.tsx`, `StepBuddy.tsx` -- extract the picker; Step 2 behaves as before
- [x] `src/features/buddy/UtseendeView.tsx`, `src/app/(tabs)/buddy/utseende/page.tsx` -- load the saved look, save each tap via `saveBuddyLook`, revert and announce on failure
- [x] `src/features/hjem/RoomScene.tsx`, `src/app/(tabs)/buddy/page.tsx`, `buddy/rommet/page.tsx`, `buddy/premium/page.tsx` -- room scene, four Menu rows, two placeholder screens
- [x] `src/app/page-routes.ts`, `content/ui.nb.json`, content test -- route and strings
- [x] `look-saver.test.ts` (Vitest) for save order, revert on failure and dropped queued picks; `e2e/utseende.spec.ts` -- Buddy tab rows, tap and reload, same look on `/` and `/rom`, 320 px, axe

**Acceptance Criteria:**
- Given the Buddy tab, then Buddy shows at 6× in the home room above the four rows in the order Utseende, Rommet, Innstillinger, Premium.
- Given a changed look, when I open Hjem or the Gym Room, then Buddy is identical there.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- New `src/features/buddy/LookPicker.tsx` (controlled; preview + all groups, renders a fragment) is used by `StepBuddy.tsx` and the new `UtseendeView.tsx`. `look-saver.ts` (`createLookSaver`) shows a pick at once, saves in order, and on a failed save restores the saved look, drops the picks queued behind it and calls `onFail` (status line `utseende.failed`). It has no React or Dexie imports, so Vitest (node) covers it.
- Utseende renders the picker only after `loadBuddyLook()` resolves, so the defaults never flash; it does not follow a pull that changes the look while the screen is open.
- Buddy tab: sr-only `<h1>`, `RoomScene mood="happy"` (emote props now optional), four `MenuRow`s. `/buddy/rommet` and `/buddy/premium` are `TabView` placeholders ("Kommer snart."). `screen.buddy.placeholder` removed. `PAGE_ROUTES` and `e2e/views.ts` list the three new routes.
- Verified: lint, `tsc`, Vitest 945, new `e2e/utseende.spec.ts` (9), `shell`, `innstillinger`, `onboarding` specs on Chromium; full Playwright run below.
- The axe check of the picker at 320 px hides the sticky Tab bar: it covers the bottom edge and axe's target-size rule counts a half-covered swatch as small.
- Not done: the failed-save line is covered by the Vitest test only (no e2e can fail an IndexedDB write); the 6× preview is not sticky while scrolling the groups (as in Story 2.2); no phone test.

## Spec Change Log

## Review Triage Log

Pass 1: inline self-review of the diff (no review subagents were launched, per Jens's standing choice).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | Utseende does not follow a sync pull that changes the look while the screen is open | low | The screen reads the look once; a pull during the few seconds on Utseende is unlikely, and the next tap writes a newer look that wins by last-write-wins | reject |
| 2 | self | The Buddy tab always shows the happy Buddy, while Hjem shows the sad one after a missed Week | low | The AC says only "Buddy at 6× in the home room"; following Mood needs a data hook for a cosmetic difference | reject |
| 3 | self | The failed-save line has no e2e test | low | An IndexedDB write cannot be made to fail from Playwright; `look-saver.test.ts` covers the revert and `onFail` call | reject |
| 4 | self | The axe check hides the sticky Tab bar | false | The Tab bar is checked on every tab view by `shell.spec.ts` and `a11y.spec.ts`; only the picker's target-size result changes | reject |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `cd frontend && npx playwright test` -- expected: all specs pass
