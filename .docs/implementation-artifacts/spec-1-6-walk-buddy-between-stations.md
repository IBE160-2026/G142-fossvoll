---
title: 'Story 1.6: Walk Buddy between stations'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '809bae7e8113cc7e3fb936e52b85087199b17082'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buddy stands still at the door. Tapping a tag only pans the camera, so on a 375 px phone a touch user can't reach stations or the Garderobe that are off screen. Story 1.7 needs an "arrived at station" moment to open the Logging sheet.

**Approach:**
- Buddy walks to a target: a station, its tag, the Garderobe, or an Edge chip tap. The walk follows a drawn path and uses the stepped walk pose. The camera follows him.
- On touch there is also a Joystick.
- `RoomView` reports arrivals through `onArrive`. Arriving at the Garderobe opens the existing zero-Set dialog.

## Boundaries & Constraints

**Always:**
- **Targets.** These walk Buddy to a target spot: a tap or click on a tag, a tap or click on a station's art slot, the Garderobe (sign button or its slot), and Enter on a focused tag or the Garderobe. Taps on the door slot or on empty space do nothing.
- **Standing spots.** A station's spot is Buddy centred in its slot on the standing row (`BUDDY_TOP`). The Garderobe spot is on its mint rug.
- **Walk timing.**
  - Duration is `min(1.2 s, distance / 280 art-px/s × scale)` along a straight line. It is driven by `requestAnimationFrame` on a ref'd transform, not by React state per frame.
  - A new target during a walk retargets from Buddy's current position. It is acted on within the same frame, well under 100 ms.
- **Walk pose.** While moving, Buddy shows the 2-frame stepped walk cycle (0.5 s, `steps`), drawn facing right. When moving left he is mirrored with `scaleX(-1)`. At rest he shows the idle cycle.
- **Walk path.**
  - Cream footsteps run from Buddy to the target: 2×2 art px squares every 8 art px, alternating ±1 row, with a 1 art px ink outline (`--walk-path-footstep*`).
  - Four corner brackets mark the target (`--walk-path-target-bracket*`). They blink at ≤ 2 Hz while the path shows.
  - The path is drawn on walk start. It is removed on arrival or when the Joystick is touched.
  - The path is `aria-hidden`.
- **Camera follow.**
  - While Buddy moves, the camera centres on him (clamped), with no CSS transition.
  - Focus panning (Story 1.5) still works. Its start-side margin grows by the Joystick's width plus 16 px while the Joystick shows, so the Joystick never covers a focused tag.
- **Joystick.**
  - 96 px, the `joy` art from `key-gym-room.html` at 3×. It sits bottom-left: 16 px from the left, 8 px from the bottom, plus safe area.
  - It shows only when `(any-pointer: coarse)` matches and the viewport is under 1024 px wide.
  - It is `aria-hidden`, not focusable, and uses pointer events with pointer capture.
  - Its direction snaps to 8 sectors of 45°, with a 12 px deadzone. Buddy moves at the walk speed and stops on release. Touching it cancels a tap-to-walk.
  - Buddy is clamped to the room width and to a floor band from 8 art px above the standing row down to it (diagonals move on both axes).
- **Arrival.**
  - A tap-to-walk arrives when it reaches its spot.
  - A Joystick move arrives on release, at the slot Buddy's centre is in, when that slot is a station or the Garderobe.
  - `onArrive({ kind: "station", index } | { kind: "garderobe" })` fires once per arrival. In this story, a station arrival does nothing visible. A Garderobe arrival opens the existing "Avslutte uten å logge noe?" dialog, which replaces the immediate open from Story 1.5. Back still opens the dialog directly.
- **Edge chip.**
  - It becomes tappable as a `pointer-events` span that is not a button. It stays `aria-hidden` and out of the tab order.
  - A tap walks Buddy to the nearest station past that edge of the view. "Unlogged" means every Exercise until Story 1.7.
- **Reduced motion.** Walks are instant moves: Buddy is placed at the spot and arrival fires in the same frame. The camera cuts. Buddy shows no walk cycle. Bracket blinking stops. The Joystick still moves Buddy.
- **Unchanged.** Focus order, tag names, NESTE (it stays on the next Exercise's station), axe-clean, and no sideways page scroll at 320 px, at 812 × 375 and at 200 % text.

**Never:**
- No Logging sheet or Set writes (1.7), Mini-map (1.9), finish celebration (1.10), or stale resume at the last station (1.11). Buddy starts at the door on every load.
- No keyboard Joystick, no free camera panning or swiping, no drag-the-sprite.
- No Joystick side setting (Epic 7; always left).
- No new user-facing strings beyond `content/`, no canvas, no game engine.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Walk right | Buddy at door, tap Kabelapparat tag (3×) | path drawn; walk ≤ 1.2 s; facing right; camera ends showing the cable station; `onArrive(station 4)` | N/A |
| Walk left | Buddy at cable, tap bench | mirrored walk pose; arrives at bench | N/A |
| Retarget | tap bench, then lat mid-walk | target switches in the next frame; one arrival, at lat | N/A |
| Duration cap | door → Garderobe at 3× (1008 px) | 1.2 s | N/A |
| Short walk | bench → rack (168 px at 3×) | 0.2 s | N/A |
| Edge chip | 375 px, Buddy at door, tap "3 til ▶" | walks to the first station past the right edge | chip hidden → nothing |
| Joystick cancel | walk in progress, touch Joystick | path removed, walk stops, Joystick drives | N/A |
| Joystick release | released in the rack slot | `onArrive(station 1)` | released in door slot → no arrival |
| Garderobe | tap sign or Enter on it | walks there, then dialog; Fortsett leaves Buddy on the rug | N/A |
| Reduced motion | tap lat tag | Buddy at lat at once; camera cut; arrival fires | N/A |
| Joystick up | drag ↑ at the standing row | Buddy rises at most 8 art px, then stops at the band edge | N/A |
| Mouse only | `any-pointer: fine` only, or ≥ 1024 px | no Joystick; click-to-walk works | N/A |

**Decisions (human, 2026-12-09):**
- **Joystick 8 directions:** a small floor band. Buddy can move up to 8 art px above his standing row and back down to it, and diagonals move on both axes. Arrival only looks at the slot (x).
- **Size:** Story 1.6 stays one story (no split), even though the spec is about 3,100 tokens.

</frozen-after-approval>

## Code Map

All paths are under `frontend/`.

- `src/features/rom/RoomView.tsx`
  - It holds the camera (`cameraTarget`, `clampCamera`, `handleFocus`, `FOCUS_MARGIN`).
  - It renders Buddy at `spriteLeft(0, BUDDY_WIDTH)` / `BUDDY_TOP`, the edge chip spans (`pointer-events:none` in `rom.css`) and the Garderobe button (`onGarderobe`).
  - The Buddy position, walk state, path, Joystick and `onArrive` go here. Change the `onGarderobe` prop to `onArrive`.
- `src/features/rom/room-layout.ts` -- pure geometry, tested in `room-layout.test.ts`. Add the pure helpers: slot of x, spot x per slot, walk duration, footstep points, 8-sector snap with deadzone, and the nearest station past an edge. Reuse `slotLeft`, `stationCenter`, `exercisesPastEdges`, `maxCamera` and `clampCamera`.
- `src/features/rom/StationTag.tsx` -- `onClick` now focuses and walks, so add an `onActivate` prop. Keep the badge outside the button.
- `src/features/rom/RomScreen.tsx` -- `onGarderobe={() => setAsking(true)}` becomes `onArrive` handling for the Garderobe. Back is unchanged.
- `src/features/rom/rom.css` -- `.room-world` has `transition: transform 0.3s`. Add a following state with no transition, the walk path, the brackets, the Joystick and the tappable chip.
- `src/features/hjem/Buddy.tsx`
  - Add a `pose: "idle" | "walk"` prop and a `facing: "left" | "right"` prop.
  - The walk strip reuses the `--buddy-frame` pattern.
  - Hjem keeps the defaults.
- `src/features/hjem/hjem.css` -- add a `buddy-walk` keyframe (2 frames, 0.5 s, steps). The global reduced-motion rule (`src/app/globals.css:131`) stops it.
- New `src/features/hjem/art/buddy-walk.tsx`
  - It holds `BUDDY_WALK_0` and `BUDDY_WALK_1`, generated from symbols `a-walk0` and `a-walk1` in `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/mockups/app-pikselstua-1.html:357`, with the same header comment style as `buddy-idle.tsx`.
  - The fills must match the `BUDDY_IDLE_0` palette (the default skin and hair).
- New `src/features/rom/Joystick.tsx` and `src/features/rom/art/joystick.tsx` -- the `joy` symbol from `key-gym-room.html:211` (32×32), with idle and held (knob offset) states. Tokens: `--joystick-*` and `--spacing-joystick` in `src/styles/tokens.css:440-443` and `:203`.
- New `src/features/rom/use-coarse-pointer.ts` -- copy the `useSyncExternalStore` pattern from `use-room-scale.ts`.
- `e2e/rom.spec.ts`
  - The tab-order test asserts "Enter only keeps it focused (no walking yet)" (around L239). Update it to expect a walk.
  - The Garderobe test (around L205) now waits for arrival before the dialog.
  - Helpers: `startSession`, `tag`, `garderobe`, `dialog`, `scrollsSideways`.
- Do not change: `rules/stations.ts`, the data layer, or the content strings. No new user-facing text is needed.

## Tasks & Acceptance

**Execution:**
- [x] `src/features/rom/room-layout.ts` and its test -- add the pure walk, Joystick and edge helpers. Test the duration rows (1.2 s cap, 0.2 s), the 8-sector snap and deadzone, the slot of x (door → none), the footsteps count and the nearest station past an edge.
- [x] `src/features/hjem/art/buddy-walk.tsx`, `Buddy.tsx` and `hjem.css` -- the walk frames, the pose and facing props, and the keyframe. Extend the sprite or art tests so the walk frames exist at 24×32.
- [x] `src/features/rom/art/joystick.tsx`, `Joystick.tsx` and `use-coarse-pointer.ts` -- the Joystick with pointer capture, its visibility rule and `aria-hidden`.
- [x] `src/features/rom/{RoomView,StationTag,RomScreen}.tsx` and `rom.css`
  - Buddy position and walk loop, with retargeting, camera follow, walk path and brackets.
  - Slot hit areas and the tappable Edge chip.
  - The Joystick wiring, `onArrive`, the Garderobe dialog on arrival, and the focus margin.
  - Reduced-motion instant moves.
- [x] `e2e/rom.spec.ts`
  - A tap walks right and left (mirrored), ending in view, within 1.3 s.
  - A retarget mid-walk takes effect: `data-walk-target` changes within 100 ms of the second click, measured in-page.
  - At 375 px with `hasTouch`/`isMobile`: the Joystick is visible, a drag right moves Buddy and the camera, and on release in a station slot he stays there. Touching the Joystick removes the walk path.
  - At 1280 px with a mouse: no Joystick, and click-to-walk works.
  - Edge chip tap walks off screen. Enter on a tag walks.
  - The Garderobe walks, then the dialog opens.
  - Reduced motion: Buddy is at the target at once.
  - Joystick and path are `aria-hidden`. axe is clean, and there is no sideways scroll at 320 px or 812 × 375.

**Acceptance Criteria:**
- Given 375 × 812 on touch, when John taps the Edge chip and then the Kabelapparat tag, then Buddy walks there in ≤ 1.2 s along footsteps, the camera follows him, and every station and the Garderobe can be reached.
- Given CI, then lint, `tsc`, Vitest and Playwright (including the updated `rom.spec.ts`) pass.

## Implementation Notes

- **Arrival hook:** `RoomView` sets `data-arrived` on `.room-viewport` to the last arrival (`station-n` or `garderobe`). It is cleared when Buddy moves again. Tests use it, and Story 1.7 can use it too.
- **Camera while moving:** the camera centres on Buddy from the first frame of a walk, even if focus had panned it elsewhere, so it cuts to him instead of easing. React's camera state syncs only when the Edge chips or fades would change, and at stop.
- **Reduced motion and the Joystick:** while the Joystick moves him, Buddy shows the idle pose, not a frozen walk frame.
- **Input precedence:** a tap-to-walk is ignored while a finger is on the Joystick. Focus panning is skipped while Buddy moves.
- **Joystick art:** the `joy` symbol is split into base and knob, and the held knob leans 4 art px. `buddy-art.test.ts` checks every Buddy frame is 24×32 and that the walk frames use the idle palette.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | VG | `JOYSTICK_MARGIN` focus margin is never exercised | low | No touch test focuses a start-side tag; dropping the term keeps every test green | patch (test) |
| 2 | VG | Joystick media query is tested for only one combination | low | Only 1280 px mouse (both clauses false) and touch at < 1024 px (both true) are tested | patch (test) |
| 3 | VG | A Joystick release never opens the Garderobe dialog in any test | medium | The Joystick test asserts only `data-arrived`; replacing `announceArrival` with `setArrived` passes | patch (test) |
| 4 | VG, EC, BH | After a scale change (rotation), the camera keeps its old-scale offset, and Buddy's re-placement is untested | medium | `useLayoutEffect(placeBuddy, [scale])` moves Buddy but not the camera; 375×812 → 812×375 can leave him off screen | patch |
| 5 | VG, BH | The Joystick under reduced motion (idle pose, still moves) and the mirrored left drag are untested | low | The reduced-motion test runs without `hasTouch` | patch (test) |
| 6 | VG | The `buddy-walk` animation itself is never observed | low | Only the `.buddy-walk` class is asserted; deleting the keyframes passes | patch (test) |
| 7 | EC, BH | The Joystick unmounting mid-drag leaves `steering` set, so every later tap-to-walk is ignored | medium | `walkTo` returns while `steering.current` is set; only pointerup/cancel clears it; crossing 1024 px while held unmounts it | patch |
| 8 | EC | A tag click right after a focus pan snaps the camera for one frame | low | `data-following` turns off the pan transition, then the first tick centres on Buddy; cosmetic, and the fix adds branching | reject |
| 9 | EC, BH | A Tab during a walk leaves the newly focused tag off screen after arrival | medium | `handleFocus` returns while `walking.current` is set, and `settle()` never revisits `activeElement` (WCAG 2.4.11) | patch |
| 10 | EC | A Joystick nudge inside the arrived slot announces the arrival again (Garderobe dialog reopens) | low | Matches the frozen rule "arrives on release at the slot Buddy's centre is in"; the fix adds start-spot tracking | reject |
| 11 | EC | Touching the Joystick without moving clears `data-arrived` | low | `handleJoystickPress` clears it before any movement; a direct move of the clear to the first direction | patch |
| 12 | EC | A non-primary mouse or pen button starts steering | low | No `event.button` check in `handleDown`; a one-line guard | patch |
| 13 | EC | `pointercancel` counts as an arrival | low | `touch-action: none` makes cancels rare; the fix adds a parameter through `onRelease` | reject |
| 14 | EC | A long frame gap while held makes one huge Joystick step | low | `seconds` is unbounded in `tick`; clamping it is a one-line fix | patch |
| 15 | EC, BH | The fixed Joystick can cover the lower tag row at 812 × 375 | low | ~13 px overlap of a 44 px tag at 2× when that tag is at x 16–112; the tag stays tappable above it; the fix needs a layout change | reject |
| 16 | EC, BH | The Joystick drag e2e ends exactly on a slot boundary (2.0), so it is flaky | medium | Start centre 84 px + 300 ms × 840 px/s = 336 px = slot 2.0; `data-arrived` and the rounded box can disagree | patch (test) |
| 17 | BH | The 128 px start margin can clip a wide tag at 320 px | low | A span wider than the viewport gets centred, so tags over ~210 px lose their right edge; capping the margin is direct | patch |
| 18 | BH | The brackets stop blinking after 5 s during chained retargets | false | The epic motion rule says blinking cues stop after 5 s; a single walk path lasts ≤ 1.2 s | reject |
| 19 | BH | No 320 px check with the Joystick showing | low | The 320 px reflow test runs without touch | patch (test) |
| 20 | BH | No unit tests for `bracket()` or `Joystick` | low | Both are covered through e2e and screenshots; adding RTL pointer tests is not a direct fix | reject |
| 21 | BH | The e2e suite runs only in Chromium; iOS pointer capture, tap on `span` and Safari focus are untested | maybe-false | Pre-existing config (Story 1.2 WebKit deferral); settle on a real iPhone or with a WebKit project | defer (medium, unverified) |
| 22 | BH | `RoomView` holds the whole movement state machine | low | Maintainability only; extracting a hook is a refactor, not a direct fix | reject |
| 23 | BH | `JOYSTICK_SIZE` and the e2e constants duplicate tokens | low | No drift today; a token change would need two edits | reject |
| 24 | BH | Hook ids are 0-based (`station-4` is tag "5") | low | Story 1.7 could misread it; a doc comment on `spotKey`/`onArrive` fixes it | patch |
| 25 | BH | Comments and a test name overstate what the code does | low | `followBuddy` sets state mid-walk; "each colour once" never checks uniqueness | patch |

## Design Notes

- **Buddy state:** `{ x, y, facing, moving, target?: Spot }` lives in refs. React state changes only on start, stop and arrival (pose, path, `data-walk-target`), so frames never re-render the room.
- **Following camera:** the camera is set each frame to `clampCamera(buddyCenter - viewport / 2)`, through the same `translateX` on `.room-world`, with a `data-following` attribute that turns off the transition.
- **Speed:** 280 art px/s is 840 CSS px/s at 3×, so one slot takes 0.2 s and the cap applies beyond about six slots.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass, including the new room-layout and art tests
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass, including the updated `rom.spec.ts`
