---
title: 'Story 5.1: Choose my Effort scale'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
baseline_commit: '8cd4c42b626c6899a1ffd9ad0e4b6081fb7d1c7f'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Buddy tab is a placeholder and there is nowhere to choose how effort is rated, so Story 5.2 has no scale to log Sets against.

**Approach:** Add a Menu row "Innstillinger" to the Buddy tab that opens an Innstillinger screen holding one control for now: the "Innsats-skala" Segmented (RPE · Lett/middels/tung · 1–10) with a one-line bokmål explanation per option. The choice is stored in `UserSettings` through the repository.

## Boundaries & Constraints

**Always:**
- The scale is an editable `UserSettings` field written with `updateUserSettings` (LWW + outbox); unset means Lett/middels/tung.
- Scale ids are permanent kebab-case: `rpe`, `light-medium-heavy`, `one-to-ten`. The type, list and default live in `src/rules/` (pure); `data/` and the view import them.
- All strings in `content/ui.nb.json`, bokmål. Hit areas ≥ 44 × 44 px; no horizontal scroll at 320 px; axe clean.
- Changing the scale touches no Set (new Sets only).

**Never:**
- No Innsats control in the Logging sheet, no rating storage on Sets (Story 5.2).
- No other Innstillinger rows (Lyd, Vibrasjon, konto …) and no other Buddy-tab rows (Utseende, Rommet, Premium); they belong to Epic 7.
- No Dexie access from components; no schema version bump (optional field).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Default | `effortScale` unset | Lett/middels/tung selected | N/A |
| Change | Pick "1–10" | Record gets `effortScale: "one-to-ten"`, one outbox entry; selection and a status message update | Write fails → error status, selection reverts |
| Same pick | Pick the selected option | Nothing written (no new outbox entry) | N/A |
| Unknown stored value | `effortScale: "x"` (e.g. newer app version) | Treated as the default | N/A |
| Loading | Settings not read yet | No option shown as selected wrongly: render after load | N/A |
| Reload | After a change | Choice persists across reload and offline | N/A |

</frozen-after-approval>

## Code Map

- `frontend/src/data/db.ts:39` -- `UserSettings`; add optional `effortScale?: EffortScale` (type-only import from rules).
- `frontend/src/data/user-settings.ts` -- `updateUserSettings`/`useUserSettings` already handle patch, no-op and outbox; add `useEffortScale()` returning the normalized scale. Reuse; do not change write logic.
- `frontend/src/rules/` -- new `effort-scale.ts`: `EffortScale`, `EFFORT_SCALES` (ordered), `DEFAULT_EFFORT_SCALE`, `normalizeEffortScale(unknown)`. Model on `rules/buddy-look.ts` (`normalizeLook`).
- `frontend/src/app/(tabs)/buddy/page.tsx` -- keep the placeholder `TabView`; add the Menu row under it. Precedent for a tab sub-route: `(tabs)/fremgang/okt/page.tsx`.
- `frontend/src/app/(tabs)/buddy/innstillinger/page.tsx` -- new; metadata title via `documentTitle`.
- `frontend/src/features/kit/` -- new `MenuRow` (link variant: whole row is the target, ≥ 44 px, trailing ▶ via `RightIcon`, DESIGN.md "Menu row"); export in `index.ts`, styles in `kit.css`; show on `/komponenter` if other kit parts are listed there. `Segmented.tsx` is reused as is.
- `frontend/src/features/buddy/InnstillingerView.tsx` -- new client view: `<h1 tabIndex=-1>` card, Innsats-skala Segmented, explanation list, `useStatus` announcement.
- `frontend/src/app/page-routes.ts` -- add `/buddy/innstillinger` (service worker precache). `TabBar` already marks Buddy active on sub-paths.
- `content/ui.nb.json` (via `@content`) -- `screen.innstillinger.*`, `effort.scale.*` keys.
- `frontend/e2e/views.ts`, `e2e/shell.spec.ts` -- VIEWS list drives h1/title/320 px checks; add the new route.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/rules/effort-scale.ts` + test -- type, ordered list, default, `normalizeEffortScale` (unset/unknown → default)
- [x] `frontend/src/data/db.ts`, `data/user-settings.ts` + `user-settings.test.ts` -- field, `useEffortScale`; test: change writes one outbox entry with the field, same pick writes none, other fields (`activeSplitId`, `name`) kept, no Set touched
- [x] `frontend/src/features/kit/MenuRow.tsx`, `kit.css`, `index.ts` -- link Menu row
- [x] `frontend/src/features/buddy/InnstillingerView.tsx`, `app/(tabs)/buddy/innstillinger/page.tsx`, `buddy/page.tsx`, `page-routes.ts`, `ui.nb.json` -- screen, row, strings, precache
- [x] `frontend/e2e/innstillinger.spec.ts`, `views.ts` -- e2e below; add route to VIEWS

**Acceptance Criteria:**
- Given the Buddy tab, when I look, then a Menu row "Innstillinger" is there and activating it opens `/buddy/innstillinger` with one `<h1>` "Innstillinger" and document title "Innstillinger – RepRoute"
- Given Innstillinger on a fresh install, then "Innsats-skala" shows RPE · Lett/middels/tung · 1–10 with Lett/middels/tung selected, and each option has a one-line explanation (RPE: "RPE: hvor mange reps du hadde igjen")
- Given I pick "RPE", then `UserSettings.effortScale` is `rpe` with one outbox entry, the choice survives reload, and logged Sets are unchanged
- Given 320 px width, then no horizontal scroll, no control under 44 × 44 px and no axe violations; the screen also loads offline after install

## Implementation Notes

- Implemented directly (no subagent). `MenuRow` is a link-only variant; the new route is a tab sub-route, so `e2e/views.ts` lists it with `tab: false` (the tab-cycling specs use `tab: true` entries).
- The e2e suite runs against the Docker stack: `docker compose up -d --build` was needed before the new route existed. Vitest 713, lint and tsc clean; Playwright shell, offline and innstillinger specs pass on the rebuilt stack, and the earlier full run had 394 passed with only the three new-route failures (stale build).

## Spec Change Log

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff:

| Finding | Verdict | Evidence |
|---|---|---|
| Re-picking the selected option still announces "Innsats-skala: X." | low | Harmless repeat of the current state; writes nothing (tested). Not changed. |
| "Loading" matrix row has no dedicated test | low | `useEffortScale` returns `undefined` until settings load and the Segmented is not rendered then, so nothing wrong can show by construction. |
| Failed write reverts selection | false | Selection is read from the live query, so it only changes after a successful write; the error is announced. |

## Design Notes

Explanations are shown for all three options at once (a plain list under the Segmented), not only the selected one, so a new User can compare before choosing. RPE line text is given by the epic; write the other two in the same register.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `cd frontend && npx playwright test` -- expected: all pass (Chromium; WebKit project covers phone-facing specs)
