---
title: 'Story 2.2: Meet Buddy and make him mine'
type: 'feature'
created: '2026-12-12'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '998d3349907527f8f802a277ee39054196e814dc'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Step 2 of onboarding is a placeholder. Buddy has one fixed look, so he is not "mine", and Buddy's lines cannot use the User's name.

**Approach:** Replace the Step 2 placeholder with "Møt Buddy": live-previewed pick of gender, skin, hair, face and legs/shoes, plus "Hva skal Buddy kalle deg?". The look is saved as the `BuddyLook` singleton and rendered by every `Buddy` (Hjem, Gym Room, finish); the name goes to `UserSettings` (FR-3, UX-DR19, AR-9).

## Boundaries & Constraints

**Always:**
- **Decisions (Jens, 2026-12-12):** draw a small launch set of new pixel art, and gender is Gutt / Jente only.
- Options: skin Fersken, Dyp brun, Lys, Gyllen, Lavendel (DESIGN.md `buddy-skin-*` ramps); hair color Brun, Svart, Blond, Plomme; 6 hair shapes (3 per gender preset); headband on/off; eyes 2 styles; cheeks, moustache, glasses on/off; legs Bare/Sokker; shoes 3 colors. Default look = today's art (Fersken, Brun, default shape, headband on, Korall shoes, bare legs).
- Gender only changes which hair shapes come first (all 6 stay available). Body shape, name "Buddy" and Buddy's outline and accent colors never change; whole-number scale only.
- New art is overlays at idle-frame coordinates plus a per-frame {dx, dy} offset table, so every look works on all 7 frames (idle ×2, blink, walk ×2, cheer ×2) and mirrored. A Vitest test checks every overlay stays inside 24 × 32 and aligned with each frame's head.
- Each tap applies and previews live. The draft lives in `deviceSettings` (resume after reload) and is written to `BuddyLook` (id `buddy-look`, LWW, outbox entry, new Dexie version) on NESTE together with the name. The name is optional (empty = no-name Buddy lines) and goes to `UserSettings.name`; Buddy lines that take a name use it app-wide.
- Swatches are buttons named by option and state ("Hud: Fersken, valgt"), ≥ 44 px, in a `fieldset` with a visible `legend`; the name field is a `TextField` with `autocomplete="given-name"`. Buddy waves at 6× using the existing cheer frames (no new pose). `prefers-reduced-motion` keeps him still.
- All strings in `content/` (bokmål).

**Never:**
- Changing body shape, poses, or the Story 1.x Buddy label ("Buddy, glad"). Premium clothes. Editing the look after onboarding (Epic 3). Syncing the draft. A server call.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Tap an option | "Hud: Lavendel" | Preview recolors at once; label "…, valgt" | N/A |
| Gender | Jente | Hair order changes; other fields and body unchanged | N/A |
| Name typed | "John", NESTE | `UserSettings.name` saved; Hjem greeting "Hei, John!" | write fails → stay, error logged |
| No name | empty, NESTE | Step done; no-name Buddy line | N/A |
| Untouched | NESTE at once | Default look saved as `BuddyLook` | N/A |
| Resume | reload mid-step | Draft and name text restored | N/A |
| Everywhere | after Step 6 | Same look on Hjem, Gym Room, finish | N/A |
| Existing install | no `BuddyLook` row | Default look renders | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/features/hjem/Buddy.tsx`, `art/buddy-idle|walk|cheer.tsx`, `art/ArtPaths.tsx` -- flat per-color path frames (24 × 32). Add a pure compose step: recolor known fills (skin ramp, hair, headband, shoes) and append overlays; `Buddy` gets the look from a live hook. Never edit the generated frames by hand.
- New `src/features/hjem/art/buddy-look-art.ts` (+ test) -- palettes from DESIGN.md, hair/eyes/moustache/glasses/legs overlays, offset table, `composeBuddyFrames(look, frames)`.
- New `src/rules/buddy-look.ts` (+ test) -- `BuddyLookData` type, option ids (kebab-case slugs), `DEFAULT_LOOK`, `hairShapesFor(gender)` order, `normalizeLook` for unknown or missing ids.
- `src/data/db.ts` -- `BuddyLook` record, `EditableType` + `buddyLook` table (new Dexie version; earlier ones untouched). New `src/data/buddy-look.ts` -- `saveBuddyLook` via `writeEditable`, `useBuddyLook()`; test with `test-db.ts`.
- `src/data/user-settings.ts`, `db.ts` -- `UserSettings.name?`, saved with `updateUserSettings`; the `buddyLine` call sites (`rules/buddy-line.ts` already takes a name) pass it.
- `src/data/device-settings.ts`, `src/data/onboarding.ts` -- `buddyLookDraft`, `nameDraft` keys; `saveBuddyStep()` writes look, name, then moves to Step 3 (not in the outbox).
- `src/features/onboarding/OnboardingView.tsx`, new `StepBuddy.tsx` -- replace the Step 2 placeholder; Step 2 keeps the account-pending Buddy line.
- New `src/features/kit/Swatch.tsx` (+ `kit.css`, `index.ts`, demo in `app/komponenter/kit-demo.tsx`).
- `content/ui.nb.json`, `content/buddy.nb.json`, `src/content/content.test.ts` -- legends, option names, name label; any name-using line has a no-name variant.
- `e2e/onboarding.spec.ts` -- Step 2 picks, name, resume, same look on Hjem and `/rom`, axe, 320 px / 200 %.

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/buddy-look.ts` + test -- types, defaults, hair order per gender, normalize
- [x] `src/data/db.ts`, `buddy-look.ts`, `user-settings.ts` + tests -- table, singleton write, name, outbox entry in one transaction
- [x] `src/features/hjem/art/buddy-look-art.ts` + test -- palettes, overlays, per-frame offsets, bounds and alignment checks
- [x] `src/features/hjem/Buddy.tsx` and its call sites -- render the saved look; name into Buddy lines
- [x] `src/features/kit/Swatch.tsx` + CSS + demo -- named, state-announcing swatch
- [x] `src/features/onboarding/StepBuddy.tsx`, `OnboardingView.tsx`, `src/data/onboarding.ts`, `content/*` -- the step, draft, save on NESTE
- [x] `e2e/onboarding.spec.ts` -- matrix rows

**Acceptance Criteria:**
- Given Step 2, when I tap any option, then the 6× Buddy changes at once and only whole-pixel art is drawn.
- Given a saved look, when Hjem, the Gym Room and the finish view render, then Buddy is identical on all.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Look rules in `rules/buddy-look.ts`; art composed by `composeBuddyFrames` (recolor + overlays + per-frame offsets); `Buddy` reads `useBuddyLook()` or a `look` prop (preview). Draft and name text in `deviceSettings`; NESTE writes `BuddyLook` then the name, then Step 3. Dexie v6 adds `buddyLook`.
- Shoes: Korall (default), Mynte, Gull (only Korall is defined in DESIGN.md; the others are the implementer's choice).
- Verified: lint, `tsc`, Vitest 424, Playwright full run (one `rom.spec.ts` click-to-walk flake, passed 3 of 3 on rerun).
- Not done: visual pass of the new art at 6× in a browser; the 6× preview is not sticky on short phones.

## Spec Change Log

## Review Triage Log

Pass 1: inline self-review of the diff (no review subagents were launched).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | Preview not sticky on short phones | low | Cosmetic; header height varies with zoom | reject |
| 2 | self | New art not seen rendered | maybe-false | Bounds and alignment are tested; needs a human visual pass | defer |

## Design Notes

- **Why overlays plus recoloring:** the 5 skins, 4 hair colors, headband and shoes are pure recolors of the generated frames; only shapes (hair, eyes, moustache, glasses, socks) need new art, drawn once and offset per frame (the mockup notes art cost grows per slot).
- **Why a draft in `deviceSettings`:** a tap-by-tap write would fill the outbox with LWW noise; one `BuddyLook` write on NESTE is what syncs.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
