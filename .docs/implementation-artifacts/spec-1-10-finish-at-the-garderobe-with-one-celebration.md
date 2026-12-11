---
title: 'Story 1.10: Finish at the Garderobe with one celebration'
type: 'feature'
created: '2026-12-11'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '311dcf64abb913e3806733336d8e88680f2c757f'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A Session with logged Sets cannot be finished. The Garderobe and Back only handle the zero-Set case, so there is no XP total, no Level-up and no rotation advance. Hjem always shows "Nivå 1".

**Approach:** Add a repository finish that freezes `loggedSetCount`, then a ≤ 2 s Garderobe animation, and a Finish view rendered in place by `RomScreen`. The view has one Level-up card, two skippable questions that write `SessionFeedback`, Buddy's feedback line, and FERDIG → Hjem. Hjem derives the Level from the finishes (FR-4, FR-14, FR-26, AR-14, UX-DR20, UX-DR31).

## Boundaries & Constraints

**Always:**
- **Finish write (`data/session.ts` `finishSession`):** one `rw` transaction. It rejects a missing Session, a second finish, or 0 live Sets (the zero-Set path stays `finishZeroSetSession`). It writes `SessionFinished` (id = Session id, `loggedSetCount` = live Sets, `finishedAt`) and its outbox entry. It is written **before** the animation, so a skip or an app close never loses it.
- **When it triggers:** on a phone, the Garderobe box "Avslutt økta"; when docked, arriving at the Garderobe; and Back (see Decisions). All Exercises done → finish at once. Stations unlogged and ≥ 1 Set → Choice dialog "Avslutte økta nå? Det du har logget blir lagret og teller på ukemålet." [Fortsett økta] [Avslutt og lagre] (Fortsett first, with focus). Avslutt og lagre gives the same finish. Skipped = an Exercise with no live Set, derived and never stored as a failure.
- **Animation (≤ 2 s, any tap or key skips):** on the rug, Buddy cheers with a 1 px `xp` golden glow, and the room's XP bar fills to `total`; then he walks out through the opening. Under reduced motion it is a static cheer frame for a short beat with no walk. The tap that skips does nothing else in the room.
- **Finish view** (full screen, no Tab bar, title "Økt fullført – RepRoute"):
  - **Level-up card** (`xp-light` box with bevel): headline "Økt fullført!" / "Nivå n!" as `<h1>` (`pixel-hero`, CSS uppercase, numerals in Verdana).
  - **Summary line:** "<Workout> · n øvelser · s sett · m min". Use the singular "øvelse"/"sett" where it applies. s = `loggedSetCount`. m = whole minutes from start to `finishedAt`, at least 1.
  - **XP:** a full `XpBar` (value = max = total, `aria-valuetext` "320 av 320 XP"), and "+X XP" in `value-lg` with X = `sessionXp(earned)`. One twinkle burst (≤ 2 Hz, 1.2 s, then static; none under reduced motion).
  - **Glowing Buddy** stays in view.
  - **Focus and status:** focus goes to the heading, with exactly one status message: "Økt fullført. Nivå n! Pluss X XP."
- **Finish questions card:** "To raske spørsmål" with "Hopp over", and two kit `Segmented` radio groups (`aria-checked`, arrow keys, ▶ on the selected one, ≥ 44 px). Questions: "Hvordan føltes økta?" Lett · Passe · Tung, and "Hvordan var energien?" Lav · Grei · Høy. Buddy's Speech box line follows the answers (see Decisions). "Hopp over" hides both questions and shows the skip line. FERDIG (the one primary) writes one `SessionFeedback` event `{ sessionId, feeling?, energy? }` (UUIDv7 id, with outbox) when at least one answer was given, then replaces to Hjem.
- **Level (`rules/level.ts`, pure):** 1 + finishes with `loggedSetCount ≥ 1`. It is never stored. Hjem's `Hud` reads it from the live Session events. Hjem has no glow, and its XP bar stays empty.
- **Content:** all strings go in `content/ui.nb.json`, and the feedback lines go in `content/buddy.nb.json` as new categories (`content.test.ts` stays green). Glow and twinkle use tokens.

**Never:**
- Ukemål line (Epic 4), jingle or vibration (Epic 7), never-repeat line engine (UX-DR21 later), Buddy's lift/heart (1.7b), stale Sessions (1.11).
- Storing XP, Level or skipped Exercises. Changing a finish after later Set edits. A new route or Dexie schema version.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Full | Helkropp A, 18 Sets, first finish | "Nivå 2!", "… 6 øvelser · 18 sett …", "+320 XP" | N/A |
| Extras | 20 Sets | "20 sett", "+350 XP", Level +1 only | N/A |
| Early | 5 Sets, 4 Exercises unlogged, Avslutt og lagre | dialog first; then "5 sett", "+125 XP", Nivå +1 | N/A |
| Fortsett | same, Fortsett / Esc | dialog closes, nothing written, Buddy stays | N/A |
| Double | Avslutt tapped twice / finished in other tab | one `SessionFinished`; second rejected | room leaves to Hjem, error logged |
| Deleted | 8 Sets logged, 1 deleted | "7 sett", "+170 XP" (earned 8, 1.9 decision) | N/A |
| Skip anim | tap during animation | Finish view at once | N/A |
| FERDIG | answers Passe + Høy | one `SessionFeedback`; Hjem "Nivå 2", START ØKT "Neste: Helkropp B" | write fails → still go Hjem, error logged |
| Hopp over | FERDIG after Hopp over | no `SessionFeedback` | N/A |

**Decisions (human, 2026-12-11):**
- **XP vs Set count after a delete** (carried over from 1.9): `loggedSetCount` freezes the live Sets, and the XP total uses the earned count (tombstones included).
- **Cheer art:** port `a-cheer0/1` from `mockups/buddy-1.html` into `hjem/art/buddy-cheer.tsx`, recoloured to the Kanelhøst skin by role like `buddy-idle.tsx`. It is a 2-frame cheer at ≤ 2 Hz.
- **Feedback rule and copy (accepted):** a Lav energy answer wins. Otherwise the feeling answer picks the line, and one answer alone is enough. No answer, or Hopp over, gives the skip line. Lett "Lett i dag? Fint – da har du krefter til neste gang." · Passe "Passe tungt er helt perfekt. Godt jobba – vi ses neste økt!" · Tung "Tungt i dag, og du fullførte likevel. Det er sterkt." · Lav "Lite energi, og du kom deg likevel hit. Hvil godt i kveld." · skip "Godt jobba i dag! Vi ses neste økt." The Speech box shows the skip line until an answer is given.
- **Back:** with ≥ 1 Set and every Exercise done, Back finishes at once (the same as the Garderobe). With stations left it shows the end-early dialog, and with 0 Sets the zero-Set dialog. Back never leaves a Session with Sets silently open.
- **Size:** keep the full spec (about 2,700 tokens). The questions card shares the Finish view, the content and the e2e setup.

</frozen-after-approval>

## Code Map

Paths under `frontend/` unless noted.

- `src/data/session.ts` -- `finishZeroSetSession` is the template for `finishSession` (same guards, live-Set count). `useSessionEvents` feeds the Level. Tests in `session.test.ts`.
- `src/data/db.ts` -- add `SessionFeedback` to `EventType`/`EventDataMap`. The `events` table is generic, so no new version is needed. `appendEvent` (`events.ts`) writes the event and the outbox entry.
- `src/rules/level.ts` -- `level()` exists. Add `finishesOf(events)` (or reuse `toRotationHistory`) and `finishFeedbackCategory(feeling?, energy?)` in `rules/` + tests. `xp.ts` has `xpTotal`, `sessionXp`.
- `src/features/rom/RomScreen.tsx` -- `finish()`/`handleBack`/`handleArrive` (garderobe)/`handleChooseFinish` route to the new finish. Keep `leaving` so `session === null` doesn't redirect. Add a `phase` (`room` → `animating` → `done`) with the captured `{ snapshot, startedAt, finishedAt, loggedSetCount, earned, level }`. The header XP bar shows `total` while animating.
- `src/features/rom/RoomView.tsx` -- Buddy render (`:840`), Garderobe slot (`:904`). Add a `finishing` prop: cheer pose + glow on the rug, then walk out (`walkTo` style transform). Use `reducedMotion()` (`:95`).
- `src/features/hjem/Buddy.tsx` -- add `pose="cheer"` and `glow`. Art goes in `hjem/art/buddy-cheer.tsx`.
- New `src/features/finish/FinishView.tsx`, `finish.css`. New kit `Segmented.tsx` (export in `kit/index.ts`, demo in `komponenter/kit-demo.tsx`).
- `src/features/hjem/Hud.tsx` -- `level([])` → live finishes.
- `src/content/index.ts` -- `BUDDY_LINE_CATEGORIES` += `finish-lett`, `finish-passe`, `finish-tung`, `finish-lav`, `finish-skip`.
- `e2e/room.ts` -- helpers for logging and walking. `e2e/rom.spec.ts`, `logging.spec.ts` may assert today's "Back with Sets → Hjem". Update them.

## Tasks & Acceptance

**Execution:**
- [x] `src/data/db.ts`, `src/data/session.ts` (+ tests) -- `SessionFeedback` type, `finishSession`, `recordSessionFeedback`.
- [x] `src/rules/level.ts`, new feedback rule (+ tests) -- Level from events, feedback category.
- [x] `content/ui.nb.json`, `content/buddy.nb.json`, `src/content/index.ts` -- strings and lines.
- [x] `src/features/kit/Segmented.tsx`, kit index and demo -- radio group.
- [x] `src/features/hjem/Buddy.tsx` (+ cheer art), `hjem/Hud.tsx` -- cheer and glow, live Level.
- [x] `src/features/rom/RoomView.tsx`, `RomScreen.tsx`, new `src/features/finish/*` -- dialog, animation, Finish view.
- [x] New `e2e/finish.spec.ts`; update older specs -- the matrix rows end to end, plus focus, status text, keyboard-only finish, axe on the Finish view, no sideways scroll at 320 px / 200 % text / 812 × 375, and reduced motion.

**Acceptance Criteria:**
- Given 18 Sets logged at 375 × 812, when John taps "Avslutt økta" under the Garderobe, then within 2 s (or at once on a tap) the Finish view shows with focus on "Økt fullført!" and the status reads "Økt fullført. Nivå 2! Pluss 320 XP."
- Given the Finish view, when John picks Passe and Høy and taps FERDIG, then Hjem shows "Nivå 2", an empty XP bar, "Neste: Helkropp B" and no glow, and a reload keeps them.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- `finishSession` returns a `FinishResult` (frozen finish + `earnedSetCount` + the new `level`), all read inside the same `rw` transaction, so the Finish view never depends on a live query that is about to drop the Session. `recordSessionFeedback` rejects no answer and an unfinished Session.
- `RomScreen` keeps the captured `{ session, result, phase }` in state; while `animating` the room renders from it (the header bar shows `total`), a fixed `.finish-skip` overlay takes taps and a capture-phase `keydown` listener takes keys, so a skip does nothing else. `done` renders `FinishView` in place.
- Timings: cheer 1200 ms + walk out 600 ms (≤ 2 s); reduced motion: static cheer for 800 ms. The walk out is a 6-step CSS move up into the opening with a fade (no back-facing art exists yet).
- Cheer art: the mock's `a-cheer0/1` already use the Kanelhøst default palette by role, so the port is a reorder to the idle palette plus `buddy-mouth` (`#D9566A`).
- Summary "n øvelser" counts the snapshot's Exercises (6 also on an early finish).
- `stations.spec.ts` (docked, all done) now asserts the finish at the Garderobe instead of an idle arrival; `logging.spec.ts` resume leaves the room by URL (Back now asks).

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | BH, EC | Hjem shows "Nivå 1" while the Session events load, then jumps | low | `Hud` uses `events ?? []`. This is hit on every Hjem open after a first finish | patch |
| 2 | BH, VG | Docked axe check on the Garderobe panel was dropped; no docked axe check of the Finish view | low | `stations.spec.ts` lost `axeViolations`, and `finish.spec.ts` has no docked axe | patch |
| 3 | BH, VG | Segmented Home/End are untested | low | Only ArrowRight/ArrowLeft are pressed in e2e | patch |
| 4 | VG | The rejected-finish recovery (`setLeaving(false)` in the catch) has no test | low | Pre-verified gap. The data layer already blocks a second write. It needs a timing-sensitive cross-tab setup | defer |
| 5 | BH | The patch leaves out `buddy-cheer.tsx`, the spec and sprint-status | false | Generated art and docs were excluded on purpose. The art is pinned by `buddy-art.test.ts` (palette, bounds) | reject |
| 6 | BH | A full bar next to "+125 XP" looks inconsistent | false | Frozen intent: a full `XpBar` with value = max = total, and "+X" = `sessionXp(earned)` | reject |
| 7 | BH | Back with all done finishes with no question | false | Human decision (Back finishes at once) | reject |
| 8 | BH | "teller på ukemålet" promises a missing feature | false | Exact AC copy in the frozen block | reject |
| 9 | BH | Grei/Høy alone get the skip line; "i kveld" assumes evening | false | Human-accepted rule and copy | reject |
| 10 | BH | Duplicate `SessionFeedback` is possible | low | FERDIG is `busy`-guarded and unmounts the view, and a reload never shows the Finish view again, so it is unreachable in normal use. A fix needs a new guard | reject |
| 11 | BH | The room may flash empty between commit and `setFinished` | low | The `finishSession` promise resolves before the live query re-reads IndexedDB. At worst it is a one-frame flicker, and `standOnRug` re-places Buddy | reject |
| 12 | BH | The focus effect re-runs when `announce` changes identity | false | `announce` is a `useCallback` with stable identity (`StatusRegion.tsx:23`) | reject |
| 13 | BH | The `finish.level` split breaks if the placeholder is dropped | low | Content is human-reviewed. A fix adds a test or helper for a hypothetical edit | reject |
| 14 | BH | The animation's key capture blocks modifiers and shortcuts | low | It lasts ≤ 2 s and any key only skips. Filtering adds branches | reject |
| 15 | BH, EC | A failed feedback or finish write is silent apart from the console | low | Rare (unreadable store). The finish failure case is the same pattern as the 1.5 zero-Set finish. A fix adds UI paths | reject |
| 16 | EC | The sheet stays usable while `finishSession` is awaited | low | The window is a few ms. The dialog path is modal, and on a phone at the Garderobe no sheet is open | reject |
| 17 | BH | The walk-out uses the sideways walk frames | low | No back-facing art exists, and this was reported to the human as a known choice | reject |

## Design Notes

- **In place, not a route:** after the write, `useOpenSession` goes `null`, so the view keeps the captured finish in state. A reload lands on Hjem, which is correct because the finish is already saved, and the celebration never replays.
- **Write first, animate second:** the animation is decoration over a committed fact, so a skip, crash or close never loses the finish.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
