---
title: 'Story 4.6: Progress charts with table views'
type: 'feature'
created: '2026-12-13'
baseline_commit: '60ad6be53dd48b1f47c2fbef1d971d50f215a01f'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Fremgang lists past Sessions but never shows John getting stronger or how steadily he trains.

**Approach:** Add two charts to Fremgang, both derived live: a stepped weight line for one Exercise (picked with "Bytt øvelse") and Sessions-per-Week bars with a goal line. Each has an always-visible text summary and a "Vis som tabell" view (FR-20, UX-DR8, UX-DR34).

## Boundaries & Constraints

**Always:**
- Derived, never stored; pure `rules/` functions, Vitest-tested. Weeks are ISO Weeks (Mon–Sun). Both charts show the last 8 Weeks ending this Week, starting no earlier than the first logged Set's Week (weight) or the sign-up Week (Sessions). Chart code never goes in `data/`.
- **Weight chart:** the heaviest live Set of the picked Exercise per Week (by `loggedAt`'s local date in the device time zone, so edits and deletes show at once). A stepped line, one step per Week, with `accent-dark` square markers on Weeks with a Set; a Week without a Set carries the previous value flat, with no marker. First and last values labeled in ink. Default Exercise: the one with the newest live Set, else the first Exercise of the next Workout. Summary: "+10 kg på 6 uker" (last minus first marker; "Uendret på n uker"; a drop reads "−5 kg på 6 uker", plain ink, never red); one point reads "60 kg". "Bytt øvelse" opens a Picker sheet of all library Exercises (focus starts on the current one, returns to the button, Esc or close changes nothing), like "Velg økt" (extract a shared sheet; do not copy it).
- **Sessions chart:** outlined bars of counting Sessions per Week (extras count), a dashed goal line at that Week's goal via `weeklyGoalForWeek`, ★ on goal Weeks, the current Week hatched (as unfinished). Summary: "16 økter på 6 uker." and, when the current Streak is ≥ 2, " Ukemålet nådd 3 uker på rad." A Week with no Session is a plain empty bar, never red or ✗.
- **Interaction:** every marker and bar is focusable. The value tooltip (cream RPG box) opens on focus, tap or hover and stays until Esc or a tap elsewhere; it never times out.
- **Tables:** "Vis som tabell" (text link under each chart) replaces the chart with a real `<table>` (focus kept on the toggle, which reads "Vis som diagram"). Weight: Uke · Tyngste sett · Endring ("–" for a Week without a Set or the first). Sessions: Uke · Økter · Ukemål nådd (★ + "ja", else empty).
- States: one point → one square marker, no line. Exercise never logged → empty frame "Ingen sett for Benkpress ennå. Etter første sett tegner jeg streken." No Sessions at all → Story 4.5's empty frames stay.
- Bokmål in `content/ui.nb.json`; Verdana for all values; no color alone (★, ✓, text); 320 px and 200 % text without sideways page scroll (the chart scales to the width); 44 px targets; axe clean; reduced motion needs nothing (no animation).

**Never:** Row taps or Økt-detalj (4.7), RPE or progression nudge (Epic 5), storing anything, new event types, a chart library dependency.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Climb | Heaviest 60, 62.5, 70 kg over Weeks | Stepped line, "+10 kg på n uker" | N/A |
| Gap Week | No Set in a Week | Line flat, no marker; table "–" | N/A |
| One point | One Week with a Set | One marker, "60 kg" | N/A |
| Never logged | Picked Exercise has no Set | Empty frame text with its name | N/A |
| Deleted Set | Heaviest Set deleted | Chart and table drop to the next heaviest | N/A |
| Goal met | Count ≥ that Week's goal | ★ and "ja" | N/A |
| Goal changed | Goal 3 then 4 from a Week | Each Week's own goal line | N/A |
| Rest Week | 0 Sessions | Empty bar, "0" | N/A |
| Current Week | Not yet met | Hatched bar, no failure mark | N/A |
| Tooltip | Focus, tap, hover; then Esc | Opens, persists, Esc closes | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/src/`.

- `rules/progress.ts` (+ test, new) -- pure `weightSeries(sets, exerciseId, tz, today)`, `sessionsSeries(dates, goals, today, signUp)`, summaries and the default Exercise. Reuse `rules/iso-week.ts`, `rules/streak.ts` (`mondayOf`, `addDays`, `streaks`), `rules/goals.ts:weeklyGoalForWeek`, `rules/weekly-goal.ts:countingDates`, `rules/signup-week.ts`, `rules/local-date.ts`.
- `data/sets.ts` -- `useLiveSets()` (all live Sets, live query); `data/session.ts:useStaleSessions`, `data/goals.ts:useGoalChanges, useFirstSplitChosenAt`.
- `features/fremgang/WeightChart.tsx`, `SessionsChart.tsx`, `ChartTooltip.tsx`, `ChartTable.tsx` (new), `FremgangView.tsx` (place the charts under the Level card; keep 4.5's empty frames when there is no history).
- `features/hjem/WorkoutPickerSheet.tsx` -- extract a generic picker sheet (title, groups, rows) used by it and the new Exercise picker; its Hjem behavior and tests stay unchanged.
- `content/ui.nb.json` -- chart, summary, table and picker strings. `content/content.test.ts` if keys are checked.
- `e2e/progress.spec.ts` (new), `e2e/seed.ts` (seed Sets with weights across Weeks), `e2e/a11y.spec.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `rules/progress.ts` + test -- series, summaries, default Exercise -- the matrix cases
- [x] `data/sets.ts` + test -- live Sets hook
- [ ] picker extraction, `features/fremgang/*`, `content/*` -- charts, tooltip, tables, "Bytt øvelse"
- [x] `e2e/*` -- charts, tooltip persistence and Esc, table toggle, picker, 320 px, a11y

**Acceptance Criteria:**
- Given history with Sets, when I open Fremgang, then I see both charts with summaries, and "Bytt øvelse" changes the weight chart's Exercise.
- Given a chart, when I activate "Vis som tabell", then the table replaces it with the columns above, and back again.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (700) and the full Playwright suite (303) pass. New: `rules/progress.ts` (series, summaries, default Exercise, kg text), `useLiveSets` in `data/sets.ts`, `features/kit/PickerSheet.tsx` (the generic sheet; `WorkoutPickerSheet` is now a thin wrapper), `features/fremgang/{ProgressCharts,WeightChart,SessionsChart,ChartCard,ChartColumns,ChartTable}.tsx` and `fremgang.css`, `e2e/progress.spec.ts`, `seedWeights` in `e2e/seed.ts`. The charts are built from CSS boxes (no SVG, no library): one focusable `<button>` per Week, at least 44 px wide, so on a 320 px screen the chart scrolls inside its own box and never the page. The tooltip sits in a headroom band at the top of the column so it never covers a marker. The weight chart's picker lists every library Exercise in one group, a variant shown as "Benkpress (Stang)".

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | The focus ring on a chart column was clipped by the chart's scroll box | low | Seen in a screenshot; fixed with an inside outline offset | patch (done) |
| 2 | self | Value labels at the first and last Week can clip by a few px in a 44 px column | low | Edge-aligned labels (`data-edge`) keep them inside | reject |
| 3 | self | A user with Sets but no finished Session sees 4.5's empty frames, not the charts | low | Spec: no Sessions at all keeps the empty frames | reject |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass (rebuild the Docker frontend first)
