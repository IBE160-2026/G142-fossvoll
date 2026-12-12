---
title: 'Story 3.1: See my plan'
type: 'feature'
created: '2026-12-12'
status: 'done'
baseline_commit: '9c02f8172530c0a7fe4b70773bb6c82795cc1119'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Plan tab is a placeholder. John cannot see his Split, its Workouts or what comes next, and START ØKT on a Hjem with no Workout goes nowhere.

**Approach:** A read-only Plan view of the active Split (name, "Endre mål" entry, Workouts with Exercise rows, "Neste" tag, "Dine økter" section), an empty state with Buddy, and START ØKT on Hjem opening Plan when there is no Workout (FR-9, UX-DR23, UX-DR32).

## Boundaries & Constraints

**Always:**
- Plan reads `usePlan()` and the Session events; the "Neste" Workout comes from `nextWorkout` + `toRotationHistory` exactly as Hjem does. Workout name via `workoutName`; Exercise row: name, Equipment name (machine/variation) and "{n} sett" (planned Sets). Names come from `content/` by id; strings in `content/ui.nb.json` (bokmål).
- Split name from the Split's content template. "Neste" is a visible tag on one Workout, also exposed to screen readers.
- "Dine økter": heading always shown; own Workouts do not exist until Story 3.4, so it holds a short empty line ("Du har ingen egne økter ennå.").
- No Split chosen (plan `null`, or a Split with no live Workouts): Buddy Speech box "Skal vi lage en plan?" (Buddy line from `content/`, no-name variant not needed) and an "Endre mål" button. While loading (`undefined`) render nothing but the heading.
- "Endre mål" is rendered but disabled (`disabled`, still ≥ 44 px, readable) until Story 3.6 wires it; no navigation.
- Hjem: when there is no next Workout (no plan or no Workouts), START ØKT routes to `/plan` instead of doing nothing; with a Workout it behaves as today.
- One `<h1 tabIndex=-1>` (focus target on tab switch), hit areas ≥ 44 px, 320 px, 200 % text, axe clean, keyboard and screen reader.

**Never:**
- Any start action, START ØKT, Bytt or session link in Plan (FR-9); editing, reorder, add/remove (Stories 3.2–3.4); a server call; new data writes or records.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Typical | Split with 2 Workouts, no finished Session | Both listed in position order, first tagged "Neste" | N/A |
| Rotation | Workout A finished with ≥ 1 Set | Workout B tagged "Neste" | N/A |
| No Split | `activeSplitId` unset | "Skal vi lage en plan?" + "Endre mål" | N/A |
| Unknown ids | Exercise or template id missing in content | Row falls back to the id / empty name, no crash | N/A |
| Hjem, no Workout | no plan | START ØKT opens `/plan` | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/app/(tabs)/plan/page.tsx` -- placeholder `TabView`; render `PlanView`.
- `src/features/plan/PlanView.tsx` (new) -- the view; `src/features/plan/plan.css` only if needed.
- `src/data/plan.ts` -- `usePlan`, `Plan`; reuse, no change. `src/data/session.ts` -- `useSessionEvents`; `src/rules/rotation.ts` `nextWorkout`, `src/rules/session.ts` `toRotationHistory`, `src/rules/workout-name.ts`.
- `src/features/hjem/HjemView.tsx` -- `start()`: no `next` → `router.push("/plan")`.
- `src/features/onboarding/PlanEditor.tsx` -- Exercise row / Workout card patterns to mirror (do not import its edit logic). `src/features/kit/` `RpgBox`, `SpeechBox`, `ButtonSecondary`.
- `content/ui.nb.json`, `content/buddy.nb.json` -- strings and Buddy line.
- `e2e/hjem.spec.ts`, new `e2e/plan.spec.ts`, `e2e/a11y.spec.ts`, `e2e/views.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `content/ui.nb.json`, `content/buddy.nb.json` -- Plan strings, "Neste", "Dine økter" empty line, "Skal vi lage en plan?"
- [x] `src/features/plan/PlanView.tsx`, `plan/page.tsx` -- Plan view and empty state
- [x] `src/features/hjem/HjemView.tsx` -- START ØKT opens Plan without a Workout
- [x] `e2e/plan.spec.ts`, `hjem.spec.ts`, `a11y.spec.ts` -- matrix rows, no start action, axe, 320 px, Vitest for any pure helper

**Acceptance Criteria:**
- Given a chosen Split, when I open Plan, then I see the Split name, "Endre mål", each Workout with Exercise rows (name, Equipment, "n sett"), "Neste" on the rotation Workout and "Dine økter".
- Given Plan, then no START ØKT or other start action exists anywhere in it.
- Given no Split, then Buddy says "Skal vi lage en plan?" with an "Endre mål" button.
- Given Hjem with no Workout, when I tap START ØKT, then `/plan` opens.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

## Spec Change Log

## Review Triage Log

Pass 1: Blind Hunter, Edge Case Hunter, Verification Gap.

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | gap/edge/blind | START ØKT during plan/history load routes to /plan | medium | `next` is undefined while `plan`/`sessionEvents` are undefined, so an early tap left Hjem | patch (guard on loading, applied) |
| 2 | edge/blind | "Endre mål" disabled: dead end in the empty state | low | Spec decision (wired in Story 3.6); empty state is unreachable through onboarding | reject |
| 3 | blind | "Dine økter" hard-coded empty line | false | Spec: own Workouts do not exist until Story 3.4 | reject |
| 4 | edge/blind | Empty Buddy line / Split name / Workout name / raw id fallbacks | low | Needs content drift; the spec matrix requires no crash, and none occurs | reject |
| 5 | edge | Empty Exercise list, 0 / 1 "sett", load error forever blank | low | Data layer forbids empty Workouts; no singular needed (planned ≥ 2 in content); error state same as other tabs | reject |
| 6 | edge | Neste tag appears after sessionEvents load | low | No layout shift beyond a tag; mirrors Hjem | reject |
| 7 | edge | Rapid taps push /plan twice | low | Same route, Next dedupes | reject |
| 8 | blind/gap | No Vitest, hjem.spec/a11y.spec not changed | false | No pure helper added; a11y.spec loops over /plan, hjem path covered in plan.spec | reject |
| 9 | blind/edge | e2e helper/string/ordering nits, ui key placement, shell.spec | low | Cosmetic; no named harm | reject |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass
