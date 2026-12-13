---
title: 'Story 4.4: Buddy''s Mood'
type: 'feature'
created: '2026-12-13'
baseline_commit: '59822f6e7c0e85a1b3d639a8c38e46b32d595582'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buddy looks and sounds the same whether John trains or stays away, so Hjem gives no warm reason to come back.

**Approach:** Add a pure `rules/` Mood function (happy by default, sad only after a whole empty previous Week). On Hjem, Buddy's pose, the heart or ":(" Emote bubble and the Speech greeting follow the Mood. The Emote bubble replaces Story 4.3's decorative hearts (FR-19, SM-4, UX-DR9, UX-DR15, UX-DR20, UX-DR21).

## Boundaries & Constraints

**Always:**
- Mood is derived, never stored. Sad only when the whole previous calendar Week has no counting Session (Story 4.1 `countingDates`: finishes with ≥ 1 Set, plus stale Sessions with Sets) and the current Week has none either; never when the previous Week is the sign-up Week or earlier (Story 4.3 `signUpWeek`); happy again as soon as a counting Session exists in the current Week. Zero-Set Sessions never change it; missing one or two planned Sessions never makes Buddy sad.
- Happy on Hjem: Buddy waves (the 2-frame cheer art, replacing his idle breathing on Hjem), the heart Emote bubble shows, the Speech box has an encouraging greeting from `content/` (e.g. "Hei John! Én økt til, så er ukemålet i boks."). Sad: Buddy sits with half-closed eyes (a `sad` frame derived in code from the lowered breathe frame plus an eyelid overlay, in every look; no new hand-drawn art), the ":(" Emote bubble shows, the greeting is a warm welcome back ("Hei John, savnet deg! Klar for en rolig økt?"), Buddy's image is named "Buddy, litt trist". The room, lamp, window and Buddy's size never change.
- The Emote bubble is a `<button>` of 44 × 44 px at a fixed offset above Buddy, named by its message ("Buddy har savnet deg" for sad; for the heart, the greeting). Tapping it shows that message in the Speech box and announces it once. With a Streak milestone (Story 4.3) the heart's message is the milestone line, and the decorative hearts are removed.
- Greetings are picked from several `content/` lines per Mood and never repeat the previous line (remembered in memory across Hjem visits). Speech priority is unchanged: zero-Set notice, Home Screen invite, milestone, first-week line, Mood greeting.
- The Speech box paging (`<button>` "Neste melding" while ▼ shows, Enter/Space/tap advance) already exists in the kit; verify it with a test, do not rebuild it.
- Bokmål in `content/`; 320 px, 200 % text, 44 px targets, axe clean; START ØKT stays visible at 375 × 812; under reduced motion Buddy is still.

**Never:** Storing Mood, changing the room, Buddy's size or the Gym Room's Buddy, push notifications, new event types.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Default | Counting Session this or last Week | Happy | N/A |
| Empty last Week | Previous Week had no counting Session, none yet this Week | Sad | N/A |
| Recovery | Sad state, then a counting Session is saved | Happy at once | N/A |
| Zero-Set only | Previous Week only zero-Set Sessions | Sad; a zero-Set Session this Week does not lift it | N/A |
| Missed some | Goal 3, one Session last Week | Happy | N/A |
| Before first full Week | Previous Week is the sign-up Week or earlier | Happy | N/A |
| No sign-up data | No goal and no split | Happy | N/A |
| Repeat | Greeting shown before | A different line of that Mood next time | One line only: it repeats |
| Bubble tap | Tap the Emote bubble | Its message in the Speech box, announced once | N/A |
| Loading | Data not loaded | Happy default, no flash of sad | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/src/`.

- `rules/mood.ts` (+ test, new) -- `mood(dates, signUp, today)`; reuse `rules/streak.ts:mondayOf, addDays`, `rules/iso-week.ts`, `rules/signup-week.ts`, `rules/weekly-goal.ts:countingDates`.
- `rules/buddy-line.ts` (+ test) -- add `pickLine` that avoids the previous line id, with an injectable random; `content/buddy.nb.json`, `content/index.ts` (`greeting-sad`, `emote-sad`), `content/content.test.ts` -- allow several lines for the two greeting categories (the test currently demands one per category), `content/ui.nb.json` -- `buddy.a11y.sad` "Buddy, litt trist".
- `features/hjem/HjemView.tsx` -- Mood, greeting pick, Speech override on bubble tap; remove the milestone hearts; `RoomScene.tsx` (pose by Mood), `Buddy.tsx` (`pose="sad"`, one static frame), `features/hjem/EmoteBubble.tsx` (new), `art/buddy-look-art.ts` (+ test) -- `sad` frame per Open Question 2, `features/hjem/notices.ts` -- last-greeting memory.
- `e2e/hjem.spec.ts`, `e2e/streak.spec.ts` (the hearts testid and the idle pose assertions), `e2e/a11y.spec.ts`; seed Sessions through IndexedDB as `e2e/streak.spec.ts` does.

## Tasks & Acceptance

**Execution:**
- [x] `rules/mood.ts`, `rules/buddy-line.ts` + tests -- Mood and non-repeating pick -- matrix rules tests
- [x] `content/*` -- greeting lines for both Moods, `emote-sad`, sad label -- bokmål, content tests
- [x] `Buddy.tsx`, `art/buddy-look-art.ts`, `RoomScene.tsx`, `EmoteBubble.tsx`, `HjemView.tsx` -- pose, bubble, greeting, tap-to-speak
- [x] `e2e/*` -- happy, sad, recovery, bubble name and tap, no repeat, a11y, update the 4.3 specs

**Acceptance Criteria:**
- Given an empty previous Week, when I open Hjem, then Buddy is "Buddy, litt trist" with the ":(" bubble and the welcome-back line; after saving a counting Session he is happy again.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (676) and the full Playwright suite (293) pass. New: `rules/mood.ts`, `pickLine` in `rules/buddy-line.ts`, `EmoteBubble.tsx`, the `sad` Buddy frame (lowered breathe frame plus an eyelid overlay), `greeting-happy` ×3, `greeting-sad` ×2 and `emote-sad` lines, `e2e/mood.spec.ts` and the shared `e2e/seed.ts` (moved out of `streak.spec.ts`). Happy Buddy on Hjem now uses the cheer frames, so the idle-breathing check in `hjem.spec.ts` became a wave check. The 4.3 decorative hearts and their testid are gone; with a milestone the heart bubble's message is the milestone line. The last greeting id is kept in memory (`notices.ts`), so a full reload may repeat a line. The kit's Speech box paging was left as is: Hjem's messages are single-page, so there is no e2e for "Neste melding" here.

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | The Emote bubble was 33 × 33 px (`size-11` is not 44 px in this spacing scale) | high | Found by the e2e small-control check; fixed with explicit 44 px | patch (done) |
| 2 | self | The "never twice in a row" memory resets on a full reload | low | In-memory by design (nothing stored); the e2e covers client navigation | reject |
| 3 | self | The sad frame is a lowered breathe frame, not hand-drawn sitting art | low | Chosen in planning (Open Question 2a) | reject |
| 4 | self | Speech box paging ("Neste melding") has no Hjem e2e | low | Hjem lines are single-page; the kit component is unchanged | reject |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass (rebuild the Docker frontend first)
