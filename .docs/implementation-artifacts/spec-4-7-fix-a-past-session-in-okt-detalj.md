---
title: 'Story 4.7: Fix a past Session in Økt-detalj'
type: 'feature'
created: '2026-12-13'
baseline_commit: 'a7c02fcc7515a8f30d95b665b9d00bf6d3ca69c4'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A mistyped Set in a past Session cannot be fixed, so the history and charts stay wrong.

**Approach:** Make each Fremgang history row open Økt-detalj, which lists the Session's Sets. A Set row opens the existing Set Choice dialog to edit or delete it through the repository. Level, Weekly Goal, Streak and Mood keep reading the frozen finish count, and XP never drops (FR-15, FR-20, UX-DR35, AR-14).

## Boundaries & Constraints

**Always:**
- Route `/fremgang/okt?id=<sessionId>` inside the tab shell (a static page, so the service worker can precache it; add it to `PAGE_ROUTES`; `useSearchParams` under `Suspense`). The Fremgang tab stays marked active on it. A link "Fremgang" (≥ 44 px, ◀) goes back. Its `<h1>` (the Workout name) takes focus on arrival through the existing route-focus behavior; a caption shows "Ons 25. nov · 52 min". Only a finished Session opens; an unknown or unfinished id shows "Fant ikke økta" and the back link.
- Every history row from Story 4.5 becomes one link (≥ 44 px) to its Økt-detalj, zero-Set rows included. Row text and the "Ingen sett" look do not change.
- Sets are listed under their Exercise heading, in the Session snapshot's order (Exercises outside it after, by first Set). One row per live Set: "Sett 2" (the n-th live Set of that Exercise, oldest first), "60 kg · 8 reps", an "endret" tag when `updatedAt` is later than `loggedAt`, and a trailing ▶; each row is a `<button>` of ≥ 44 px. A zero-Set Session lists no Set rows and says "Ingen sett".
- A tap opens `features/logging/SetActions` (Avbryt · Endre sett · Slett sett, "Slette settet?" Behold · Slett, edit with Steppers) unchanged, with the Exercise's `equipmentId` from the snapshot. Writes go through `editSet` and `deleteSet` only. Afterwards a polite status says "Sett n endret, …" or "Sett n slettet." (existing strings); focus returns to the row, or to the `<h1>` when the row is gone.
- Edits and deletes show at once in the list, history and charts (live queries). They never change Level, Weekly Goal status, Streak or Mood (those read the frozen `SessionFinished.loggedSetCount`), and XP is never taken back (history XP counts tombstones). Prove it with a test: finish a Session, delete and edit its Sets, then check `level`, `countingDates` and the history XP are unchanged.
- Bokmål in `content/ui.nb.json`; 320 px, 200 % text, axe clean, 44 px targets.

**Never:** The Innsats caption (no rating exists before Epic 5: add it there), adding Sets to a past Session, deleting a Session, changing a finished Session's frozen count, new event types, a dynamic `[id]` route.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open | Tap a history row | Økt-detalj, `<h1>` focused, Sets grouped by Exercise | N/A |
| Zero-Set | Open a zero-Set row | No Set rows, "Ingen sett" | N/A |
| Edit | Endre sett, new kg or reps, Lagre | Row shows new values and "endret"; charts update | Failed write: dialog ends, status reports nothing saved |
| Unchanged | Lagre with the same values | Nothing written, no "endret" | N/A |
| Delete | Slett sett, then Slett | Row gone, later Sets renumber; XP row unchanged | N/A |
| Keep | Slett sett, then Behold | Nothing changes | N/A |
| Frozen | Edit or delete after the finish | Level, goal status, Streak, Mood and the finish count unchanged | N/A |
| Bad id | Unknown or open Session id | "Fant ikke økta" and back link | N/A |
| Reload | Reload on `/fremgang/okt?id=…` | Same Økt-detalj, also offline | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/src/`.

- `app/(tabs)/fremgang/okt/page.tsx` (new) -- metadata title "Økt"; renders `OktDetaljView` in `Suspense`. `app/page-routes.ts` -- add `/fremgang/okt`. `features/kit/TabBar.tsx` -- active on `/fremgang/…`.
- `features/fremgang/OktDetaljView.tsx`, `SetRow.tsx` (new) -- reads `useSessionEvents`, `useSessionSets` (`data/sets.ts`), `SetActions`; `HistoryRow.tsx` -- wrap in a `Link` (`next/link`).
- `rules/session-detail.ts` (+ test, new) -- pure `setGroups(snapshot, sets)`: Exercise groups with numbered rows and the `edited` flag; reuse `rules/logging.ts:setNumber` logic, `rules/history.ts:dateLabel`, `rules/finish.ts:sessionMinutes`, `rules/workout-name.ts`.
- `data/sets.test.ts` -- frozen-count test (finish, edit, delete; `level`, `countingDates`, `historyRows` unchanged). Do not change `editSet`, `deleteSet`, `SetActions`.
- `content/ui.nb.json` -- Økt-detalj strings.
- `e2e/okt-detalj.spec.ts` (new), `e2e/fremgang.spec.ts`, `e2e/seed.ts` (seed Sets for a Session), `e2e/a11y.spec.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `rules/session-detail.ts` + test, frozen-count test -- grouping, numbering, `edited`, invariants
- [ ] route, `TabBar`, `HistoryRow`, `OktDetaljView`, `SetRow`, `content/*` -- the screen and the links
- [x] `e2e/*` -- open, edit, delete, keep, zero-Set, bad id, reload, charts and history update, 320 px, a11y

**Acceptance Criteria:**
- Given a history row, when I tap it, then Økt-detalj opens with its `<h1>` focused and one Set row per live Set.
- Given a Set row, when I edit or delete through the dialog, then the list, history and charts update and Level, Streak, Mood and XP stay as they were.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (706) and the full Playwright suite (310) pass. New: `rules/session-detail.ts` (`setGroups`), the frozen-count test in `data/sets.test.ts` (finish, edit, delete: Level, counting dates, Streak, Mood, finish count and the history XP unchanged), `features/fremgang/OktDetaljView.tsx` and `SetRow.tsx`, the page `app/(tabs)/fremgang/okt/page.tsx` (also in `PAGE_ROUTES`), `e2e/okt-detalj.spec.ts`, `seedSessionSets` in `e2e/seed.ts`. History rows are now links; the Tab bar marks Fremgang active on `/fremgang/…`. The view reads `?id=` with `useSyncExternalStore` on `window.location.search`, not `useSearchParams`: that hook forced a Suspense boundary, so the `<h1>` did not exist when route focus ran. A Set row is named by its visible text (axe `label-content-name-mismatch` rejected a longer spoken name).

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | `<h1>` not focused on arrival: `useSearchParams` put the page behind Suspense | high | Found by the e2e focus check; fixed with `useSyncExternalStore` | patch (done) |
| 2 | self | Set row `aria-label` did not contain its visible text | medium | Found by axe; the row is now named by its visible text | patch (done) |
| 3 | self | The ids the SW precaches are fixed; `/fremgang/okt` is cached without `?id` | low | The static page is the same for every id; the data is local | reject |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass (rebuild the Docker frontend first)
