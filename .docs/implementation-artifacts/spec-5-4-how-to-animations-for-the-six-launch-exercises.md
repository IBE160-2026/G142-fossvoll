---
title: 'Story 5.4: How-To animations for the six launch Exercises'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
baseline_commit: 'a7951dc0cd5d54243332c3569d31918a6679c823'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The How-To dialog (Story 5.3) shows "Animasjon kommer" where Buddy should demonstrate safe form, so it teaches nothing yet.

**Approach:** Draw a looping Buddy animation in Pikselstua pixel art for each of the six launch Exercises, following the technique on the matching page of Norsk Helseinformatikk (NHI, https://nhi.no/trening/treningsovelser, chosen by the User 2026-12-13). Record that page in each Exercise's How-To content metadata and show the source under the animation.

## Boundaries & Constraints

**Always:**
- Source: NHI pages, recorded per Exercise in `content/how-to.nb.json` as `source: { name, title, url }` plus `checkedOn: "2026-12-13"`:
  - Benkpress → `…/bryst/benkpress`
  - Knebøy → `…/hoftesete/kneboy-dype-loft`
  - Skulderpress → `…/skulder/militarpress` (NHI shows it seated: the animation follows the source)
  - Bicepscurl → `…/biceps/curl-med-manual`
  - Nedtrekk → `…/rygg/nedtrekk-front-bredt-grep`
  - Triceps pushdown → `…/triceps/triceps-nedtrekk-i-apparat-med-flat-stang`
- Each animation shows the source's key positions, side view, Buddy facing right: bench (bar over chest ↔ lowered to chest, feet on the floor); squat (bar on shoulders ↔ hips at knee level, back straight, heels down); seated press (bar at front of shoulders ↔ overhead, back on the upright bench); curl (arm down ↔ dumbbell at the shoulder, elbow at the side); pulldown (seated, arms up ↔ bar to the upper chest, slight lean back); pushdown (elbows at the sides, forearms up ↔ arms straight).
- Pixel art: whole art pixels, drawn at 6×, stepped frames (no tweening), at most 2 Hz, looping; drawn in Buddy's default palette roles so the User's Buddy look (skin, hair, headband, shoes) recolors it.
- Reduced motion (OS setting): the loop stops on the first frame, a readable start position.
- The animation is an image named for the Exercise ("Buddy viser benkpress"); the dialog keeps the disclaimer and adds the source as a caption ("Kilde: Norsk Helseinformatikk (NHI)").
- Key form notes (decided by the User 2026-12-13, after the animations): under the animation, short bokmål notes per Exercise in NHI's structure, "Utgangsstilling" and "Utførelse", plus NHI's own warning where the page has one (Militærpress: demanding, needs good control). Paraphrased from the recorded NHI page (never copied text, never added advice from elsewhere), stored as reviewed content in `content/how-to.nb.json`.
- Nothing is generated at runtime; the art ships in the app bundle, so it plays offline once installed.

**Never:**
- No technique text beyond the NHI-based notes; no How-To for other Exercises; no changes to the "?" or the dialog's focus behavior.
- No raster images or video; no external fetch at runtime.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Launch Exercise | Open How-To for Knebøy | Buddy squat loop at 6×, named "Buddy viser knebøy", source caption, disclaimer | N/A |
| Reduced motion | OS reduce | No animation; first frame shown | N/A |
| Custom look | Lavender skin, blond hair, no headband | Animation drawn in that look | N/A |
| Offline | App installed, then offline | Animation plays (bundled) | N/A |
| 320 px | Dialog at 320 × 568 | Art fits without sideways scroll; "Lukk" reachable | N/A |
| Missing art | How-To entry without an animation id | Placeholder line as in 5.3, no broken image | Vitest guards every entry has art |

</frozen-after-approval>

## Code Map

- `content/how-to.nb.json` -- add `animationId`, `source`, `checkedOn` per entry; `src/content/index.ts` `HowTo` type; `content.test.ts` -- every entry has an NHI `https://nhi.no/trening/treningsovelser/…` URL, a title and a known `animationId`.
- `frontend/src/features/logging/how-to-art/` (new) -- one file per Exercise with 2 frames as ASCII grids (40 × 32 art px), a char → palette-role map, and a parser to `ArtPath[]` (reuse `pixelsToPaths` in `features/hjem/art/buddy-look-art.ts`). Test: every frame is exactly 40 × 32, uses only known chars, and has an outline.
- `features/hjem/art/buddy-look-art.ts` -- export the recolor (`recolorMap`, currently private) so How-To art takes the User's look; do not change Buddy's own frames.
- `features/logging/HowToAnimation.tsx` (new) -- `role="img"`, 6× SVG strip with `crispEdges`, CSS stepped loop (pattern: `Buddy.tsx` strip + `--buddy-frame`, `.buddy-walk` keyframes in `features/hjem/hjem.css`); reads `useBuddyLook()`.
- `features/logging/HowToDialog.tsx` -- render the animation when the entry has art, else the placeholder; add the source caption. `logging.css` -- loop keyframes.
- `content/ui.nb.json` -- `logging.how-to.image` ("Buddy viser {exercise}"), `logging.how-to.source` ("Kilde: {name}").
- `e2e/logging.spec.ts` (How-To block) and `e2e/offline.spec.ts` -- extend.

## Tasks & Acceptance

**Execution:**
- [x] `content/how-to.nb.json`, `src/content/index.ts`, `content.test.ts` -- metadata and checks
- [x] `features/logging/how-to-art/*` + test -- six Exercises × 2 frames, parser, palette
- [x] `buddy-look-art.ts` export; `HowToAnimation.tsx`; `HowToDialog.tsx`; `logging.css`; `ui.nb.json`
- [x] `e2e/logging.spec.ts`, `e2e/offline.spec.ts` -- image, source caption, reduced motion, 320 px, offline
- [x] Screenshot check of all six at 6× against the NHI cues; note the result in Implementation Notes

**Acceptance Criteria:**
- Given the How-To for each launch Exercise, then an image named "Buddy viser <exercise>" loops two stepped frames at 6× and the caption names NHI
- Given reduced motion, then the image shows its first frame and nothing animates
- Given the app was loaded online and then goes offline, when I open a How-To, then the animation shows
- Given 320 px, then the dialog has no sideways scroll, axe has no violations and "Lukk" is ≥ 44 × 44

## Implementation Notes

- Art: `features/logging/how-to-art/` (`canvas.ts` pixel canvas with palette roles, `parts.ts` side-view head, torso, shoe, plate, dumbbell, `exercises.ts` the six loops, `index.ts` paths plus recolor). Frames are 40 × 32 art px, shown at 6× (240 × 192 px) in `HowToAnimation.tsx`, stepped 0.8 s per frame.
- The User's look recolors the art through `recolorMap`, now exported from `features/hjem/art/buddy-look-art.ts` (Buddy's own frames unchanged).
- Form checked against the NHI pages on 2026-12-13 (screenshot review): bench (bar over chest ↔ on chest, feet on the floor), squat (bar on shoulders, hips to knee level, heels down), seated press (front of shoulders ↔ overhead, upright back rest), curl (elbow still, dumbbell to the shoulder), pulldown (seated, thigh pad, bar to the upper chest, slight lean back), pushdown (elbows at the sides, forearms only).
- Vitest 758, lint and tsc clean; full Playwright on a rebuilt stack 421 passed plus one WebKit flake that passed on rerun.
- Key form notes (Spec Change Log): `notes` per entry in `content/how-to.nb.json` ("Utgangsstilling", "Utførelse", NHI's Militærpress warning), paraphrased in bokmål from the six NHI pages re-read on 2026-12-13 (NHI's optional J-technique on the bench left out). Shown under the animation in `HowToDialog.tsx`. With the notes the dialog can be taller than a phone, so its content scrolls inside it (a focusable region) between the fixed title and "Lukk"; it opens at the top. Vitest 759; the logging, a11y, shell and offline specs pass (122) on a rebuilt stack.

## Spec Change Log

- 2026-12-13, after the first implementation (`4e1fa04`): the User asked for key form notes as on NHI's pages. Amended the frozen block (the User renegotiated it): notes in "Utgangsstilling" / "Utførelse" plus NHI's warning, paraphrased from the same pages; the Never line now allows them. KEEP: the animations, metadata, source caption and all tests as built.

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff and screenshot reviews of all twelve frames and of the dialog at 375 px:

| Finding | Verdict | Evidence |
|---|---|---|
| First drafts: the lowered bench bar overlapped the head, the squat plate hid the head or vanished behind it, the seated press bar covered the face, and the curl arm and dumbbell were hard to see | medium | Fixed over three preview iterations (positions, draw order, a 5 × 5 dumbbell). Final frames reviewed against each NHI page's cues. |
| The art is drawn by code at module load, not stored as ASCII grids as the Design Notes proposed | low | Deterministic authored art (stamps, rectangles and outlined limbs), shipped in the bundle; no runtime content generation, which is what NFR-4 rules out. `Canvas.rows()` gives the ASCII view for review and tests. |
| Skulderpress has no own e2e (it shares the Knebøy station) | low | Covered by the art unit tests (frames, roles, recolor) and the content test that every entry has art. |
| With the notes, focus on "Lukk" at open would scroll a tall dialog past the art and notes | medium | Fixed: the content scrolls in its own region and "Lukk" stays fixed; e2e at 320 × 568 checks the art and "Lukk" are both in view on open. |
| One WebKit Fremgang test failed in the full run | false | Passed on rerun (4 of 4); unrelated to this change, the known combined-run flake. |

## Design Notes

ASCII grids keep the art reviewable in a diff and match Buddy's palette roles exactly, e.g. `o` outline, `s` skin, `d` skin shade, `h` hair, `m` headband, `f` shoe, `g` bar, `p` plate, `c` bench. 40 × 32 at 6× is 240 × 192 px, which fits the dialog at 320 px (dialog body ≈ 248 px).

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `docker compose up -d --build` then `cd frontend && npx playwright test` -- expected: all pass
