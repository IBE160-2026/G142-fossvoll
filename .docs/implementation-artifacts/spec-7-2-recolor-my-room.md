---
title: 'Story 7.2: Recolor my room'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
baseline_commit: 'b71d21f431ad837f3a85947eae9f9c5b496f9b5f'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-7-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The room is always Kanelhøst, and Buddy → Rommet is a "Kommer snart." placeholder, so the User cannot make the place cozy in their own way.

**Approach:** Rommet shows a live preview of Buddy in the room and two groups of five free Swatches (Vegg, Gulv: Kanelhøst, Pikselstua, Skogshytta, Bærkveld, Nattøkt), chosen independently. Every tap applies and saves the `RoomColors` singleton (`room-colors`, LWW, synced) and recolors the Hjem room and the Gym Room (FR-24, UX-DR37).

## Boundaries & Constraints

**Always:**
- Only room art recolors: wall planks, wainscot and the floor ramp, in the Hjem scene, its edge tile (so also the Gym Room's wall and floor) and the Garderobe's floor rows. Bars, buttons, cards and the window sky are unchanged; machines, door and props keep their Kanelhøst ramps.
- Rim rule (DESIGN.md S4): a 1 art px `buddy-rim` filter on Buddy and every Machine Station sprite while the wall or the floor is Skogshytta, Bærkveld or Nattøkt; the preview updates it live. The GARDEROBE sign, Edge chip and tags are untouched cream boxes.
- Saves on each tap through `saveRoomColors` (write + outbox in one transaction, no draft, no Save button, offline works); an unchanged pick writes nothing. A failed save restores the saved colors and announces it.
- Strings bokmål in `content/ui.nb.json`; Swatches are named "Vegg: Skogshytta, valgt" / "Gulv: Nattøkt"; `/buddy/rommet` keeps its own `<h1>`, title and precache.

**Never:**
- Premium patterns, furniture or their tags (Story 7.3), changes to machine, Buddy or sky art, or a server change (the records table is generic).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open Rommet | saved colors | Both groups show them selected at once | N/A |
| Tap a Swatch | "Vegg: Skogshytta" | Preview recolors, rim on, row saved, same on `/` and `/rom` after reload | save fails: saved colors back, status line |
| Same option again | already selected | Nothing written | N/A |
| Mixed pick | light wall + dark floor, then the reverse | Rim on for both; off only when both are light | N/A |
| Old install | no `RoomColors` row | Kanelhøst wall and floor; first tap creates the row | N/A |
| All 25 combinations | wall × floor | Buddy's outline or rim and the focus ring reach 3:1 on every wall and floor tone | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/rules/room-colors.ts` -- options, `DEFAULT_ROOM`, `normalizeRoom`, `needsRim`; `room-colors.test.ts` holds the 25-combination contrast check, read from `src/styles/tokens.css`.
- `src/data/db.ts` (v7 `roomColors`), `room-colors.ts` (`saveRoomColors`, `loadRoomColors`, `useRoomColors`), `sync-store.ts`, `account.ts` (fresh-device check) -- the singleton, same pattern as `buddy-look.ts`.
- `src/features/hjem/art/room-palette.ts` + `scene-hjem.tsx`, `rom/art/room-fixtures.tsx` -- wall, wainscot and floor fills are `var(--room-*)`; the rug's mustard stripe keeps its hex.
- `src/features/hjem/room-style.ts` -- `roomAttributes(room)`: the ten `--room-*` variables (from tokens `--color-room-*-<option>`) and `data-rim`; set on `RoomScene` and the Gym Room's `.room-viewport`. `hjem.css` has the rim filters (and the finish glow combined); `rom.css` edge fade follows `--room-wall-top`.
- `src/features/rom/StationSprite.tsx` -- `station` prop adds `.station-sprite` and `--rim-px`.
- `src/features/buddy/RommetView.tsx`, `pick-saver.ts` (was `look-saver.ts`, now generic), `kit/SwatchGroup.tsx` (moved out of `LookPicker`).
- `e2e/rommet.spec.ts`, `e2e/utseende.spec.ts` (placeholder test), `e2e/account-flows.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `rules/room-colors.ts` (+ test incl. 25-combination contrast), `data/*` (db v7, repo, sync, account) with tests
- [x] Recolorable art (`room-palette.ts`, scene, Garderobe), `room-style.ts`, `RoomScene`, `RoomView`, `StationSprite`, css rim and edge fade
- [x] `RommetView`, `pick-saver.ts`, `SwatchGroup`, content strings
- [x] `e2e/rommet.spec.ts`: Swatches, tap and reload, Hjem and Gym Room, rim on/off, chrome and sky unchanged, 320 px, axe

**Acceptance Criteria:**
- Given Buddy → Rommet, then I see a live preview and 5 wall and 5 floor Swatches with the specified names.
- Given a tap, then it is saved at once and both rooms use it; bars, buttons, cards and the sky do not change.
- Given a dark wall or floor, then Buddy and the stations have the cream rim.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Room options are CSS variables set per container, not per-option art: the existing generated hex fills in `scene-hjem.tsx` were swapped for `room-palette` constants, so Kanelhøst renders the same pixels as before.
- Wall top has no pixels in today's art; its variable drives the Gym Room's edge fade only.
- Decision: "always over bars and wall tops" has no surface today (Buddy is never drawn over a bar or a wall top: Hjem and the Gym Room clip him inside the room), so the rim follows the Rim rule only.
- Not done: the failed-save line is covered by the Vitest saver test only; Rommet does not follow a sync pull while open (as Utseende); no phone test.

## Spec Change Log

## Review Triage Log

Pass 1: inline self-review of the diff (no review subagents, per Jens's standing choice).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | The rim filter on `.buddy` (overflow hidden) could be clipped | false | Screenshots at Nattøkt and Skogshytta show the rim round Buddy and the bench; the filter applies outside the element's own clip | reject |
| 2 | self | Garderobe's floor rows would mismatch a recolored floor | medium | Its floor pixels used Kanelhøst floor hex | fixed: they use the floor variables |
| 3 | self | The rug stripe shares the wainscot-shade hex and would recolor | low | Row 38 of the scene is a rug stripe, not wainscot | fixed: split into its own fixed path |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `BASE_URL=http://localhost:8087 npx playwright test --project=chromium` -- expected: all specs pass
