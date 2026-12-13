---
title: 'Story 5.5: Progression nudge'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
baseline_commit: 'c69e1b1f0b5afb6f9f838a2dd181624f4752c92b'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A User who lifts the same weight week after week gets no prompt to step up, so progress stalls without them noticing.

**Approach:** A pure `rules/` function decides, from logged Sets, when an Exercise has stalled and what the step is. At Set 1 of that Exercise in the next Session, Buddy shows a "!" over himself on arrival. The Logging sheet then opens with his message, the stepped-up kg prefilled with a "ny!" tag, and a one-tap choice between the new weight and "Behold". Logging Set 1 records a `NudgeAnswer` event; XP and reactions are identical either way.

## Boundaries & Constraints

**Always:**
- Rule (pure, Vitest): per calendar (ISO) Week, by `loggedAt` local date in the device time zone, the heaviest live Set of the Exercise from earlier Sessions (the current Session's Sets excluded). Triggers when the latest Week with Sets and the Week right before it have the same heaviest weight (> 0). Step by the Exercise's `weightType`: +2.5 kg barbell, machine, cable; +1 kg dumbbell; never bodyweight.
- Suppressed when, in the latest earlier Session with this Exercise, its heaviest Set (ties: the last logged of them) is rated very hard on its own scale: RPE ≥ 9.5, 1–10 ≥ 9, Lett/middels/tung "heavy". Unrated Sets never suppress.
- At most once per Exercise per Session: active only while no `NudgeAnswer` exists for that Session and Exercise. Set 1's `logSet` writes the answer in the same transaction. Choice `step` when the logged kg equals the suggestion, else `keep`.
- After "Behold" (or any non-step weight) the nudge is gone for this Session and may return next Session if the rule still holds.
- The kg Stepper starts at the suggestion with a "ny!" tag (in the accessible value: "62,5 kilo, ny"); the tag shows only while kg equals the suggestion. The Segmented "62,5 kg · ny!" / "Behold 60 kg" sets kg; its selection follows kg (none for any other value). Caption "Du velger. Begge gir like mye XP."
- The message comes from a new reviewed `buddy.nb.json` category `nudge` with `{kg}` and `{next}` (decimal comma). No medical advice. It is announced once per Session and Exercise; the "!" bubble is never announced separately.
- XP stays +15 per Set and Buddy's reaction is unchanged for both choices.

**Never:**
- No nudge on Set 2+, no stored nudge state other than the `NudgeAnswer` event, no server logic, no sound (Epic 7).
- No change to the Set-logging flow when no nudge is active.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Stalled barbell | Knebøy heaviest 60 in Week N-1 and N-2 | Suggest 62,5 | N/A |
| Stalled dumbbell | Bicepscurl 12 and 12 | Suggest 13 | N/A |
| Went up | 60 then 62,5 | No nudge | N/A |
| Gap Week | 60 in N-3, none in N-2, 60 in N-1 | No nudge | N/A |
| Same Week earlier Session | 60 last Week, 60 earlier this Week | Nudge | N/A |
| Bodyweight / 0 kg | Any | Never | N/A |
| Very hard | Last Session's heaviest rated RPE 9,5 / 9 on 1–10 / Tung | Suppressed | N/A |
| Hard but not very | RPE 9, 8 on 1–10, Middels | Nudge | N/A |
| Unrated | No effort on last heaviest | Nudge | N/A |
| Accept | Log 62,5 | Set 62,5; `NudgeAnswer` choice `step`; no nudge again this Session | Failed write: neither Set nor answer stored |
| Keep | "Behold 60 kg", log | Set 60; answer `keep`; same XP | N/A |
| Other kg | Type 65 | Tag gone, no Segmented selection; log → `keep` | N/A |
| Leave and return | Walk off before logging | Nudge still there on return | N/A |
| Next Session after Keep | Rule still holds | Nudge again | N/A |

</frozen-after-approval>

## Code Map

- `frontend/src/rules/nudge.ts` (new) + test -- `progressionNudge({ exerciseId, weightType, sets, sessionId, timeZone })` → `{ previousKg, suggestedKg } | undefined`; `veryHard(effort)`. Reuse `isoWeek` (`rules/iso-week.ts`), `localDate`, `validEffort` (`rules/effort-scale.ts`); the week loop mirrors `weightSeries` in `rules/progress.ts:45`.
- `frontend/src/data/db.ts` -- `EventType` + `EventDataMap.NudgeAnswer: { sessionId, exerciseId, previousKg, suggestedKg, choice: "step" | "keep" }`.
- `frontend/src/data/sets.ts` -- `logSet` takes optional `nudge` and calls `appendEvent` (`data/events.ts`, joins the transaction; scope already has `events`, `outbox`, `deviceSettings`). Add `useNudgeAnswers(sessionId)` (live). `useLiveSets()` already returns every live Set.
- `content/buddy.nb.json`, `src/content/index.ts` (`BUDDY_LINE_CATEGORIES`), `content.test.ts` (allow `{kg}`, `{next}` on `nudge`) -- the line "Du har tatt {kg} kg to uker på rad. Klar for {next} kg i dag?". `ui.nb.json`: emote name "Buddy har et tips", segment labels, caption, "ny!", value text ", ny".
- `frontend/src/features/rom/RomScreen.tsx` -- compute the active nudge for the shown Exercise (`content.exercises` weightType, `deviceTimeZone()`), pass it to `LoggingSheet`; pass `emoteAt` (station index) to `RoomView` when Buddy is at a station whose current Exercise has an active nudge; announce the message once (ref keyed by Session + Exercise).
- `frontend/src/features/rom/RoomView.tsx:878` -- render a "!" bubble in `.room-buddy` (pattern: `features/hjem/EmoteBubble.tsx`, `--emote-bubble-tip` token). A tap opens the sheet for that Exercise (same as its box). Do not restructure RoomView.
- `frontend/src/features/logging/LoggingSheet.tsx` -- `SetForm`: initial kg = suggestion; `SpeechBox` + Segmented + caption above the Steppers; pass `nudge` to `logSet`. `features/kit/Stepper.tsx` -- optional `tag` ("ny!") shown at the value's corner and appended to the value text.
- E2E: `e2e/nudge.spec.ts` (new), seeding via `e2e/seed.ts` (`seed` + `seedSessionSets`, extend for `loggedAt` in a given Week if needed).

## Tasks & Acceptance

**Execution:**
- [x] `rules/nudge.ts` + test -- every matrix rule row
- [x] `data/db.ts`, `data/sets.ts` + test -- event type, answer in Set 1's transaction, rollback
- [x] content + `ui.nb.json` + content tests
- [x] `kit/Stepper.tsx` tag; `LoggingSheet.tsx` nudge block
- [x] `RomScreen.tsx`, `RoomView.tsx` -- active nudge, "!" bubble, announcement
- [x] `e2e/nudge.spec.ts` -- accept, keep, other kg, no-nudge, 320 px/axe

**Acceptance Criteria:**
- Given seeded 60 kg Knebøy in the two previous Weeks, when Buddy arrives at its station, then a "!" bubble named "Buddy har et tips" shows; the sheet shows the message, kg 62,5 with "ny!" ("62,5 kilo, ny"), the Segmented with "62,5 kg · ny!" selected and the caption
- Given that sheet, when I log at 62,5 or after "Behold 60 kg", then the toast and XP are the same (+15), one `NudgeAnswer` is stored with the matching choice, and Set 2 shows no nudge
- Given the message, then the status region announces it once and nothing for the "!" bubble
- Given 320 px, then LOGG SETT stays visible, no control is under 44 × 44 px, and axe has no violations

## Implementation Notes

- Implemented directly. Rule in `rules/nudge.ts` (14 tests); `NudgeAnswer` written by `logSet` in Set 1's transaction; `useNudgeAnswers`/`listNudgeAnswered` in `data/sets.ts`.
- The nudge block (SpeechBox, Segmented, caption) sits in `SetForm` above the Steppers; `Stepper` got a decorative `tag`, and the kg value text says ", ny".
- The "!" bubble renders in `RoomView`'s `.room-buddy` (pointer events on); a tap opens the sheet for that Exercise.
- The phone Logging sheet can now shrink with an internally scrolling body (see triage).
- Vitest 747, lint and tsc clean; full Playwright on a rebuilt stack 415 passed, then the nudge, logging, stations and rom specs again (79 passed) after the last fixes.

## Spec Change Log

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff and a screenshot check at 375 px:

| Finding | Verdict | Evidence |
|---|---|---|
| With the nudge block the phone sheet grew past the screen at 320 × 568, hiding LOGG SETT | medium | Fixed: the phone sheet may now shrink (`flex: 0 1 auto`), its body scrolls and the foot stays (DESIGN.md: max height = viewport − room header). Covered by the 320 px e2e. |
| On a phone the "!" stayed over Buddy after the sheet opened and was clipped by the shortened room | low | Fixed: hidden on a phone while the sheet is open on that Exercise; docked it stays (e2e for both). |
| Two quick taps on LOGG SETT could write two NudgeAnswers | medium | Fixed: `logSet` writes the answer only if none exists for the Session and Exercise, inside the same transaction (unit test). |
| The prefill could land before the nudge data loads, leaving kg at the old weight | medium | Fixed: `latest` is passed to the sheet only once all Sets and the answers are loaded. |
| "Next Session after Keep" had no test | low | Added `listNudgeAnswered` test: an answer counts only for its own Session. |

## Design Notes

Speech box placement: inside the Logging sheet, above the nudge Segmented, so the message, the choice and the kg are together. On a phone the sheet only opens after the station box is tapped, so a Speech box in the room would sit over the boxes; the "!" bubble in the room is the arrival cue.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `docker compose up -d --build` then `cd frontend && npx playwright test` -- expected: all pass
