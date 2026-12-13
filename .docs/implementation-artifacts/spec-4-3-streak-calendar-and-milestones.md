---
title: 'Story 4.3: Streak calendar and milestones'
type: 'feature'
created: '2026-12-13'
baseline_commit: 'dacfb0e32b5d1bcc17d5fdfceb8ee5fc3a8a075d'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Hjem shows this Week's progress only, so John cannot see his last four Weeks, his streak of Weeks with the goal met, or a milestone when he reaches one.

**Approach:** Add pure `rules/` Streak and sign-up Week functions. Extend the Ukemål card with a 4-Week streak calendar (a real `<table>`), a streak line and a "Fremgang ▶" link. After a finish that reaches a milestone, Buddy cheers on Hjem with a milestone line (FR-18, SM-4, UX-DR21, UX-DR24, AR-7, AR-12, AR-14, AR-15, AR-18).

## Boundaries & Constraints

**Always:**
- Streak, best Streak, rest Weeks and the sign-up Week are derived, never stored. A Week is met when counting Sessions reach that Week's goal (via `weeklyGoalForWeek`, extras count). The current Week counts once met and never breaks the Streak while unmet. A past Week that is not met ends the Streak. Counting Sessions are those of Story 4.1 (`countingDates`).
- A rest Week is a past Week with no counting Session, including Weeks with only zero-Set Sessions. Milestones are at 4, 8, 12, 16 … Weeks of current Streak.
- The sign-up Week is the ISO Week of the first `GoalChange`, or of the first `SplitChosen` for a profile without one. The calendar shows the last 4 Weeks Mon–Sun, oldest first, never a Week before the sign-up Week.
- The calendar is a `<table>` inside the Ukemål card. Day headers are `<abbr title="tirsdag">T</abbr>`. Each cell is named with date and state: "Tirsdag 17. nov, trent" / "…, hvile" / "…, i dag" / "…, kommer". The row header reads "Uke 46: 4 av 3, ukemål nådd ★" (visible "Uke 46" plus the count, ★ aria-hidden). Cells: trained = mint + ✓; rest day; today = mustard + ▶ (if trained today, trained styling and the name "…, i dag, trent"); future = hatched. A rest Week is a lavender row with a moon and "Hvile". Never red or ✗, and never colour alone.
- The streak line shows "n uker på rad" ("1 uke på rad"), "Beste rekke: n uker" and "Fremgang ▶" (a ≥ 44 px link to `/fremgang`). When the current Streak is 0 and a best Streak ≥ 1 exists, the line shows "Neste økt starter en ny rekke" instead of "0 uker på rad"; there is never a "streak broken" message. With no Streak yet, only "Fremgang ▶" shows.
- In the sign-up Week the calendar shows only the current Week and Buddy's Speech box says "Første uke! Vi tar det i ditt tempo." (new `content/` line).
- A finish with Sets that moves the current Streak onto a milestone sets a one-shot in-memory notice (like the zero-Set notice, never stored). On the next Hjem, Buddy cheers (cheer pose plus a few non-interactive, `aria-hidden` decorative hearts above him; Story 4.4 may replace them with the Emote bubble) and the Speech box shows the milestone line ("Fire uker på rad, John! Nå er det en vane." for 4; a generic line with the number for 8, 12 …). No push, no other reward. A reload shows the normal Hjem.
- Speech priority: zero-Set notice, Home Screen invite, milestone, first week, greeting. Bokmål in `content/`; 44 px targets, 320 px (no sideways scroll, the table fits), 200 % text, axe clean. START ØKT stays visible at 375 × 812.

**Never:** Mood and the Emote bubble (4.4), Fremgang content (4.5), storing Streak or milestones, push notifications, new event types, changing Weekly Goal rules from 4.1.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Streak | Goal met in W48, W49, current W50 unmet | Streak 2, line "2 uker på rad" | N/A |
| Current met | Same, W50 met | Streak 3 | N/A |
| Ended | W48 met, W49 not met, W50 unmet | Streak 0, best ≥ 1: "Neste økt starter en ny rekke" | N/A |
| Rest Week | W49 has no counting Session (or only zero-Set) | Lavender "Hvile" row; streak ended | N/A |
| Milestone | Fourth met Week reached by this finish | Streak 4; on Hjem Buddy cheers with the 4-Week line | N/A |
| Second finish same Week | Streak already 4, extra Session | No new milestone cheer | N/A |
| First Week | Sign-up Week is the current Week | One calendar row; "Første uke! …" line | N/A |
| Goal changed | Goal 3 → 4 from W50 | Past rows keep 3 | N/A |
| No sign-up data | No `GoalChange` and no `SplitChosen` | No calendar, no streak line | Hidden, no throw |

</frozen-after-approval>

## Code Map

Paths under `frontend/src/`.

- `rules/weekly-goal.ts:countingDates, weeklyProgress`, `rules/goals.ts:weeklyGoalForWeek`, `rules/iso-week.ts`, `rules/local-date.ts` -- reuse. New `rules/streak.ts` (+ test): week list, met per Week, `currentStreak`, `bestStreak`, rest Weeks, `milestoneOf`, `reachedMilestone(before, after)`, 4-Week window with day states. New `rules/signup-week.ts` (+ test): from the first `GoalChange` week or the first `SplitChosen` `occurredAt`.
- `data/goals.ts` -- add `useSignUpSource()` live hook (first `GoalChange` and first `SplitChosen` times) or extend `useGoalChanges`; `data/events.ts:listEvents`.
- `features/hjem/UkemalCard.tsx` -- extend with the calendar table, streak line and link (extract `StreakCalendar.tsx`). `features/hjem/notices.ts` -- add a milestone notice (`setMilestoneNotice(sessionId)` / peek / clear). `features/rom/RomScreen.tsx:finishWithSets` -- set it after a finish with Sets. `features/hjem/HjemView.tsx` and `RoomScene.tsx` -- speech priority, first-week line, cheer pose. `features/hjem/Buddy.tsx` -- `pose="cheer"` exists.
- `content/buddy.nb.json`, `content/index.ts:BUDDY_LINE_CATEGORIES`, `content/content.test.ts` -- add `first-week`, `milestone-4`, `milestone` (with `{weeks}`, allowed in the placeholder test). `content/ui.nb.json` -- `streak.*`, day names and short month names for cell names.
- `app/(tabs)/fremgang` -- link target only; do not change. `hjem.css` -- calendar cell styles. `e2e/hjem.spec.ts`, `e2e/a11y.spec.ts` -- seeded events through IndexedDB.

## Tasks & Acceptance

**Execution:**
- [x] `rules/streak.ts`, `rules/signup-week.ts` + tests -- Streak, rest Weeks, milestones, window, sign-up Week -- matrix rules tests
- [x] `data/goals.ts` -- live sign-up source hook -- feeds the sign-up Week
- [x] `content/*` -- Buddy lines, categories, UI strings -- bokmål, content tests
- [x] `StreakCalendar.tsx`, `UkemalCard.tsx`, `hjem.css` -- calendar table, streak line, link
- [x] `notices.ts`, `RomScreen.tsx`, `HjemView.tsx`, `RoomScene.tsx` -- milestone cheer and first-week line
- [x] `e2e/hjem.spec.ts`, `e2e/a11y.spec.ts` -- calendar semantics, first Week, milestone cheer, 320 px, axe

**Acceptance Criteria:**
- Given seeded finishes over several Weeks, when I open Hjem, then the table, row headers and streak line match the rules and a rest Week reads "Hvile".
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (651) and the full Playwright suite (285) pass; one `rom.spec.ts` timing test flaked once and passed on rerun. New: `rules/streak.ts`, `rules/signup-week.ts`, `StreakCalendar.tsx`, `useFirstSplitChosenAt`, `MoonIcon`/`HeartIcon`, the Buddy lines `first-week`, `milestone-4`, `milestone`, and `e2e/streak.spec.ts`. The calendar made the card tall, so the Ukemål title and line share a row and week headers are single-line to keep START ØKT above the fold at 375 × 812. A fresh install is in its first Week, so its Speech box now shows the first-week line instead of the greeting; the e2e specs that expected the greeting on a fresh install (`hjem`, `offline`, `onboarding`) now expect it. The onboarding test that checked the name in the greeting no longer shows the name on Hjem, and the first-week line has none. The milestone cheer is in memory only (`setMilestoneCheck` after a finish with Sets; Hjem compares the Streak with and without that Session).

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | The Streak can be wrong across a time-zone change (dates are local dates stored at start) | low | Local dates are frozen per Session by design (AR-12) | reject |
| 2 | self | A milestone cheer is missed if the app is closed between finish and Hjem | low | Same trade-off as the zero-Set notice; nothing is stored by design | reject |
| 3 | self | The calendar made START ØKT fall below the fold at 375 × 812 | high | Found by the e2e; fixed with a compact header row and single-line week headers | patch (done) |
| 4 | self | A fresh install's greeting is replaced by the first-week line, breaking three existing e2e specs | medium | Required by the story; specs updated | patch (done) |

## Design Notes

The milestone notice stores only a Session id in memory. Hjem derives the Streak with and without that Session (`reachedMilestone`), so a reload never replays the cheer and nothing new is persisted (AR-7).

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass (rebuild the Docker frontend first)
