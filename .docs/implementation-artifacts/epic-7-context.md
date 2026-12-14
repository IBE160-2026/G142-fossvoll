# Epic 7 Context: Make it yours: room, settings, greeting and Premium

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The User makes the app theirs after onboarding: changes Buddy's look, recolors the room, controls sound, vibration, motion and the joystick side, opts in to one friendly Monday greeting, and sees Premium as a non-functional mock-up. Nothing here is required to train; it is the "keep making him mine" layer on top of Epics 1-6.

## Stories

- Story 7.1: Buddy tab and changing Buddy's look
- Story 7.2: Recolor my room
- Story 7.3: Premium as a mock-up
- Story 7.4: Sound, vibration, motion, controls and privacy settings
- Story 7.5: Weekly greeting from Buddy
- Story 7.6: Buddy's reaction to a logged Set

## Requirements & Constraints

- The Buddy tab shows Buddy at 6x in the home room above four Menu rows: Utseende, Rommet, Innstillinger, Premium. Innstillinger already exists (Epic 5/6); the others arrive in this epic.
- Look and room choices save on each tap (no draft, no Next button), apply to Hjem and the Gym Room identically, and sync (last-write-wins).
- Clothes, patterned walls/floors and furniture are Premium items: tagged PREMIUM, named "- Premium", open the Premium view and apply nothing. Nothing can be bought. Premium line: "Premium kommer senere. Dette er bare en smakebit."
- Room colors: 5 free wall and 5 free floor Swatches (Kanelhøst, Pikselstua, Skogshytta, Bærkveld, Nattøkt), chosen independently; dark options give Buddy and Machine Stations an automatic 1 px cream rim; UI chrome (bars, buttons, cards) never recolors; sky stays real-time. All 25 combinations must keep focus rings visible and Buddy's outline/rim at >= 3:1.
- Lyd, Vibrasjon, Animasjoner and joystick side are device-local, never synced. Animasjoner defaults to the system reduced-motion setting. No sound before the first tap in a visit; sound and vibration are never the only feedback.
- The Monday greeting is opt-in, one per Week, same text whether last Week was full or empty, and the only notification type. Reaction to a logged Set must never delay logging (tap acted on within 100 ms).
- All UI strings bokmål from `content/`; hit areas >= 44 x 44 px; Swatches are buttons named "Group: Option, valgt".

## Technical Decisions

- Singleton records (`BuddyLook`, `RoomColors`, `UserSettings`) have fixed ids (`buddy-look`, `room-colors`, `user-settings`) and are written only through `frontend/src/data` repositories (local write plus outbox entry in one Dexie transaction). Device-local settings live in `deviceSettings` and never enter the outbox.
- Look rules live in `src/rules/buddy-look.ts`; art is composed by `composeBuddyFrames` in `src/features/hjem/art/`; `Buddy` reads `useBuddyLook()` or a `look` prop for previews. Rules import no `@/data`.
- The Swatch kit component, TextField and Segmented already exist in `src/features/kit/`.
- Push (7.5): backend `push` module, its own Alembic migration with only its tables, VAPID with a deterministic mock without keys, a Railway cron every 15 minutes (UTC) using the User's time zone from `UserSettings`.

## UX & Interaction Patterns

- Buddy tab: Menu rows are whole-row targets. Utseende reuses the Buddy creator picks from onboarding Step 2 with current choices selected; Rommet shows a live preview of Buddy in the room with the Swatch groups.
- Toggles are `role="switch"` with "På"/"Av" printed and apply immediately.
- Reduced motion: loops stop on a readable frame, walks instant, camera cut.

## Cross-Story Dependencies

- 7.1's creator reuse should be extracted so onboarding Step 2 and Utseende share it; 7.3 adds Premium items to the Utseende and Rommet screens from 7.1/7.2.
- 7.4's privacy note is extended by Story 8.5; 7.5 needs the Konto/UserSettings time zone and the sign-in from Epic 6.
- 7.6 completes the per-Set reaction split from Story 1.7 (UX-DR30).
