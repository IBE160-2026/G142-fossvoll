# Epic 4 Context: Buddy at home: Hjem, Mood, streak and progress

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The User returns to a full Hjem: HUD, Buddy's Mood, Weekly Goal pips, a 4-Week streak calendar with milestones and a "Bytt ▶" Workout picker. In Fremgang they see Level, history, charts with table views, and can fix past Sets. Habit and progress are shown warmly: rest Weeks are never failures and Buddy never shames.

## Stories

- Story 4.1: Ukemål card with this Week's progress
- Story 4.2: Pick another Workout with "Bytt ▶"
- Story 4.3: Streak calendar and milestones
- Story 4.4: Buddy's Mood
- Story 4.5: Fremgang overview and history
- Story 4.6: Progress charts with table views
- Story 4.7: Fix a past Session in Økt-detalj

## Requirements & Constraints

- A Week is Mon–Sun, keyed by the ISO week of each Session's `localStartDate`. A Week's goal is met when counting Sessions reach that Week's goal; extra Sessions count ("4/3").
- Counting Sessions: finishes with `loggedSetCount ≥ 1`, plus stale Sessions with ≥ 1 Set in their start Week. Zero-Set Sessions never change Weekly Goal, Streak, Mood or Level.
- A Week without a counting Session is a rest Week, never a failure. There is no "streak broken" message, and nothing red or ✗.
- Buddy is happy by default. It is sad only after a whole previous calendar Week with no counting Session, and never before the first full Week after sign-up. It is happy again once a counting Session is saved.
- Mood shows only in Buddy (pose, eyes, Emote), never in the room or in body size. Messages are warm, in first person, and never repeat the same line twice in a row.
- START ØKT stays available, including when the goal is met. It is fully visible at 375 × 812 without scrolling.
- Fremgang: every chart has an always-visible text summary and a "Vis som tabell" view. Editing or deleting a past Set never lowers Level or XP and never changes Weekly Goal, Streak or Mood.
- Norwegian bokmål UI only. Accessibility is WCAG 2.2 AA: keyboard and screen reader, 320 px, 200 % text, 44 px targets.

## Technical Decisions

- Facts-only: never persist Level, Mood, Streak, Weekly Goal status or the next Workout. Derive them in pure `frontend/src/rules` functions (Vitest-tested), and have components read through live queries, then `rules/`.
- Weekly Goal, Streak and Mood read `SessionFinished.loggedSetCount`, which is frozen at finish. Later Set edits never change it.
- The goal for a Week is the latest `GoalChange` with `effectiveFromWeek` on or before it. Read it only through `rules/goals` `weeklyGoalForWeek` (Epic 3 retro item for 4.1, 4.3 and 4.5).
- The sign-up Week is derived, never stored. It is the ISO Week of the first `GoalChange`, or of the first `SplitChosen` when there is no `GoalChange`.
- Rotation: the next Workout is derived from finished rotation Sessions. A "switch" Session (`source: "switch"`) never advances rotation. A started Session holds an immutable Workout snapshot.
- Set edits and deletes go through the repository (LWW, tombstone delete). `rules/` imports only content types, never `@/data`.
- Buddy lines live in reviewed `content/` sets and are picked by the message engine. Milestone lines are used at 4, 8, 12 … Weeks.

## UX & Interaction Patterns

- Hjem order: HUD (Level badge, XP bar, "til nivå n"), then the 6× scene with Buddy and a sky by local time, then the Speech box, the Ukemål card (pips, 4-Week calendar, streak line, "Fremgang ▶"), START ØKT with the caption strip "Neste: <Workout>" and "Bytt ▶", then the Tab bar.
- Tablet 600–1023 px: scene on the left, Ukemål card and START ØKT on the right.
- Streak calendar is a real `<table>`: `<abbr>` day headers, cells named by date and state, and a row header like "Uke 46: 4 av 3, ukemål nådd ★". Cells are trained (mint + ✓), rest, today (mustard + ▶) or future (hatched). A rest Week is a lavender row with a moon and "Hvile". Never use color alone.
- Speech box: one message at a time, becoming a `<button>` "Neste melding" while ▼ shows. The Emote bubble is a 44 px button named by its message. One polite status region per screen.
- Picker sheet "Velg økt" groups rows under "Fra planen" and "Dine økter". Focus starts on the current choice and returns to the invoker, and Esc changes nothing.
- Charts: focusable markers and bars with a persistent tooltip (Esc dismisses), plus empty, single-point and never-logged states. History rows are ≥ 44 px, and a zero-Set row shows "Ingen sett" in neutral ink.

## Cross-Story Dependencies

- 4.1 builds the Weekly Goal rules that 4.3 (streak), 4.4 (Mood) and 4.6 (Sessions chart) reuse. 4.3 provides the sign-up Week function used by 4.4.
- 4.2 consumes the own Workouts from Epic 3 and the rotation rules from Story 1.4.
- 4.5 is the base for 4.6 and 4.7. 4.7 depends on the frozen finish counts (AR-14).
- Epic 1 supplies Hjem, HUD, XP/Level and Session finish. Epic 2 supplies the first `GoalChange` and `SplitChosen`. Epic 3 supplies `GoalChange` history and own Workouts.
- Epic 7 Story 7.5 (weekly greeting) and 7.6 (per-Set reaction) extend Buddy's message engine.
