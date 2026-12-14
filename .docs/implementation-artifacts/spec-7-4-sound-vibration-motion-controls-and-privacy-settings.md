---
title: 'Story 7.4: Sound, vibration, motion, controls and privacy settings'
type: 'feature'
created: '2026-12-14'
status: 'in-review'
route: 'dispatch'
baseline_commit: 'bcf267d0d1762de9c0697dc4a3f30cfac26c4c4b'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-7-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Innstillinger only has the Innsats-skala. The User cannot silence the app, turn off vibration or motion, move the Joystick to the other thumb, or read what is stored, and the app makes no sound or vibration at all.

**Approach:** Add Lyd, Vibrasjon, Animasjoner (Toggles), Styrespak (Segmented) and a short Personvern note to Innstillinger, all device-local. Sounds are synthesised in code (Web Audio) and played with `navigator.vibrate` at the UX-DR40 moments. Animasjoner replaces the OS-only reduced-motion rule.

## Boundaries & Constraints

**Always:**
- Defaults: Lyd På, Vibrasjon På (hidden where `navigator.vibrate` is missing), Animasjoner = the OS `prefers-reduced-motion` until the User picks, Styrespak Venstre. All four live in `deviceSettings` (never the outbox), apply at once, and are announced once.
- Toggles are `role="switch"` with "På"/"Av" printed, hit area >= 44 px. A new kit `Toggle`.
- Cues: Set logged = pip + light tap (20 ms); XP pop = coin blip; Finish with Sets = one jingle + double tap; nudge "!" = soft chime; zero-Set finish and button presses = nothing. No sound before the first tap/key of the visit; sound and vibration never the only feedback (every cue already has visible text).
- Animasjoner Av = reduced motion everywhere: loops stop on a readable frame, walks instant, camera cuts, XP pops static, finish animation short. Animasjoner På overrides an OS reduced-motion request.
- Styrespak keeps the floating Joystick (finger-down position). The setting decides the thumb zone: a hold starts the Joystick only in that side's 60 % of the room view (the middle 20 % works for both).
- Privacy note: bokmål, from `content/`, says what is stored (goals, Sets, history), where (on this phone; a copy on the server when signed in), and that the AI provider gets only goals and Reality Check answers.

**Never:**
- Audio files, new dependencies, a synced setting, sound that delays logging, or a Varsler row (Story 7.5).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Fresh device | no stored values | Lyd På, Vibrasjon På, Animasjoner follows OS, Styrespak Venstre | N/A |
| Sound before a tap | page just loaded, no input yet | no sound and no audio context | N/A |
| Lyd Av | log a Set | no sound; vibration still taps | N/A |
| No vibrate API | desktop | no Vibrasjon row | N/A |
| Animasjoner Av, OS full motion | any view | `html[data-motion=reduced]`, loops stop, walks instant | N/A |
| Animasjoner På, OS reduced | any view | `data-motion=full`, loops run | N/A |
| Styrespak Høyre | hold on the left 40 % | no Joystick; right side and middle start it | N/A |
| Zero-Set finish | finish with no Set | no sound, no vibration | N/A |
| No Web Audio | old browser | cues silently skipped | catch, never throw |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/rules/device-feedback.ts` (new, no `@/data`) -- `resolveAnimations`, `CUES` note tables, `VIBRATION`, `inJoystickZone`; Vitest.
- `src/features/app/feedback.ts` (new) -- module state, first-tap arming, `playCue`, `vibrate`, `reducedMotion()`; `use-feedback-settings.ts` hooks; `DeviceFeedback.tsx` provider mounted in `src/app/layout.tsx` (sets `html[data-motion]`).
- `src/app/globals.css` -- reduced-motion rule keyed on `html[data-motion]`, OS media query only while unset.
- `src/features/rom/RomScreen.tsx`, `use-buddy-walk.ts` -- replace both `matchMedia` helpers with `reducedMotion()`; cues in `handleLogged`, `finishWithSets` (not `finish`), the nudge announce effect.
- `src/features/rom/Joystick.tsx`, `RoomView.tsx`, `use-buddy-walk.ts` -- `side` into `useFloatingJoystick`.
- `src/features/kit/Toggle.tsx` + `kit.css` (tokens `--toggle-*` exist); `InnstillingerView.tsx` sections; `content/ui.nb.json`.
- `e2e/innstillinger.spec.ts`, `e2e/rom.spec.ts` (Styrespak zone, motion attr).

## Tasks & Acceptance

**Execution:**
- [x] `rules/device-feedback.ts` + test -- pure rules
- [x] `features/app/feedback.ts`, hooks, `DeviceFeedback.tsx`, layout, `globals.css`
- [x] `RomScreen.tsx`, `use-buddy-walk.ts` -- cues and shared `reducedMotion()`
- [x] `Joystick.tsx`, `RoomView.tsx` -- Styrespak zone
- [x] `Toggle.tsx`, `kit.css`, `InnstillingerView.tsx`, content -- UI and privacy note
- [x] e2e and Vitest

**Acceptance Criteria:**
- Given Innstillinger, then I see Lyd, Vibrasjon (where supported), Animasjoner as switches with På/Av, Styrespak Venstre/Høyre and the privacy note; toggling applies at once, survives reload, and writes no outbox entry.
- Given Animasjoner Av, then `html[data-motion=reduced]` and no CSS animation runs; given På under OS reduced motion, loops run.
- Given Styrespak Høyre, when I hold the left 40 % of the room view, then no Joystick appears.
- Given a logged Set, finish with Sets or a nudge, then the matching cue is requested only after a first tap and only with Lyd På.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Decision (intent gap, settled from the AC): Epic 1 made the Joystick floating (it comes up under the finger), so "moves to that side" cannot mean a fixed corner. Styrespak therefore sets the thumb zone: a hold starts the Joystick in the chosen side's 60 % of the room view (the middle 20 % works for both); the other side still taps to walk. The alternative, dropping the row as the Epic 1 context suggests, would leave 7.4's AC and UX-DR38 unmet. Easy to reverse in `inJoystickZone`.
- Sound: Web Audio oscillators (`rules/device-feedback.ts` note tables, master gain 0.12). The context is made and resumed inside the first pointer, key or touch (kept armed until it runs, for iOS). Toggling Lyd or Vibrasjon on plays a sample pip or tap. A logged Set fires `cue("set")` and `cue("xp")` after the write, so logging is never delayed; the finish fires only in `finishWithSets` (zero-Set finish stays silent); the nudge chime fires with its once-per-Exercise announcement.
- Motion: `DeviceFeedback` sets `html[data-motion]` ("reduced"/"full") from `resolveAnimations`; `globals.css` keys the reduced rule on it and keeps the OS media query only while the attribute is absent. `reducedMotion()` in `feedback.ts` replaces the two `matchMedia` helpers.
- Not verified: real audio output and real vibration on a phone (e2e counts oscillators and `navigator.vibrate` calls only), iOS audio unlock. Varsler is left to Story 7.5.

## Spec Change Log

## Review Triage Log

Pass 1: inline self-review of the diff (no review subagents, per Jens's standing choice).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | e2e | `logging.spec.ts:861` read the animation right after `emulateMedia(reduce)`, before the app set `html[data-motion]` | low | Failed in the full run, passed alone and after `expect.poll` | fixed: test polls |
| 2 | self | iOS only unlocks Web Audio on a touch end or click, so a pointerdown-only unlock may stay silent | medium | Platform rule, cannot test here | fixed: listeners stay armed until the context runs |
| 3 | self | A Premium or button press could sound | false | `cue()` is called only from `handleLogged`, `finishWithSets`, the nudge effect and the Lyd/Vibrasjon sample | reject |

Full chromium run: 420 passed, 1 failed (#1); serial rerun passed.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `BASE_URL=http://localhost:8087 npx playwright test --project=chromium` -- expected: all specs pass
