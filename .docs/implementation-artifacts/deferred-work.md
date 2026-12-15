# Deferred Work

- source_spec: `.docs/implementation-artifacts/spec-1-1-scaffold-and-deploy-the-reproute-skeleton.md`
  summary: `frontend/next.config.ts` enables `cacheComponents` and `partialPrefetching`, which no spec asked for and which may conflict with the client-rendered, Serwist-precached offline shell.
  evidence: Unverified (would be medium). This is settled in Story 1.3: build with Serwist, then check that the precached shell loads offline with these flags on. If it doesn't, remove the flags.
- source_spec: `.docs/implementation-artifacts/spec-1-2-pikselstua-design-system-and-app-shell.md`
  summary: Nothing tests ButtonPrimary's label falling back from `pixel-hero` to `pixel-label` when the button is narrower than 360 px.
  evidence: The demo label "Fortsett" fits at either size. Add a computed font-size assertion (20 px at 320–375 px, 30 px at 1280 px) when START ØKT lands in Story 1.4.
- source_spec: `.docs/implementation-artifacts/spec-1-2-pikselstua-design-system-and-app-shell.md`
  summary: On Safari, ChoiceDialog may not return focus to the invoker after a tap, because WebKit doesn't focus buttons on click, so `document.activeElement` is body.
  evidence: Unverified (would be medium; iPhone is the main target). Settle it by adding a WebKit Playwright project and running the dialog focus-return test there.
- source_spec: `.docs/implementation-artifacts/spec-1-3-installable-offline-app-with-a-local-data-store.md`
  summary: After a deploy, the new service worker (`skipWaiting`, `clientsClaim`, `cleanupOutdatedCaches`) may delete chunks an already-open tab still needs, which could break it offline.
  evidence: Unverified (would be medium). Settle it by keeping a tab open across a redeploy, then going offline and switching tabs. If it breaks, add a "new version" reload on `controllerchange` or drop `skipWaiting`.
- source_spec: `.docs/implementation-artifacts/spec-1-3-installable-offline-app-with-a-local-data-store.md`
  summary: Nothing tests that online navigations under service worker control get the network HTML rather than the precached copy.
  evidence: A meaningful test needs server HTML that differs from the precache, for example a `context.route` rewrite of the document. Add it when the e2e harness gets build-variant support.
- source_spec: `.docs/implementation-artifacts/spec-1-3-installable-offline-app-with-a-local-data-store.md`
  summary: The iPhone invite says "Trykk Del og så «Legg til på Hjem-skjerm»", but current iOS Safari can hide Share behind the "•••" menu.
  evidence: Unverified (would be medium; the copy is human-owned). Settle it on a real iPhone. If it's wrong, the human picks new copy.
- source_spec: `.docs/implementation-artifacts/spec-1-4-seed-content-and-a-hjem-with-buddy-and-start-okt.md`
  summary: The Hjem "200 % text" e2e check uses CSS `zoom: 2`, which scales the whole layout, so text-only overflow (WCAG 1.4.4) in the HUD row ("XP" + "til nivå 2") and the caption strip is unverified.
  evidence: Unverified (would be medium). Settle it with a run at 320 px with a root `font-size: 200%` (or browser text zoom), checking for clipping and horizontal scroll in the HUD and caption strip.
- source_spec: `.docs/implementation-artifacts/spec-1-5-start-a-session-and-generate-the-gym-room.md`
  summary: The sync contract conflicts with AR-14. `SessionFinished.id` equals the Session id, but AD-7/AR-19 and the spine store events in one `records` table and keep the "LWW winner per id", so a Session's start and finish would collide on the server.
  evidence: Pre-existing in the planning docs. The client now keys `events` by `[type+id]` (Story 1.5). Before Epic 6, decide in the architecture whether to key records and outbox merges by `(type, id)`, or to give `SessionFinished` its own id plus a `sessionId`. **Resolved 2026-12-14:** records are identified by `(type, id)` in AD-3, AD-7, AR-19 and Story 6.2, so the finish keeps the Session id.
- source_spec: `.docs/implementation-artifacts/spec-1-5-start-a-session-and-generate-the-gym-room.md`
  summary: The Gym Room's "200 % text" e2e uses CSS `zoom: 2`, so text-only enlargement of the staggered tags (fixed 52 px row offset) and the header is unverified.
  evidence: Unverified (would be medium). Settle it with a 320 px run at root `font-size: 200%` in `/rom`, checking for overlapping tags, clipping and sideways scroll.
- source_spec: `.docs/implementation-artifacts/spec-1-5-start-a-session-and-generate-the-gym-room.md`
  summary: Nothing measures START ØKT → room navigation against the 100 ms budget. The start waits for `getDeviceId()` and the rw transaction before `router.push`.
  evidence: Unverified (would be medium). Settle it by timing the tap on a real mid-range phone (Performance panel or a `performance.now()` mark around `start()`).
- source_spec: `.docs/implementation-artifacts/spec-1-5-start-a-session-and-generate-the-gym-room.md`
  summary: A tab still on the old code while another tab upgrades IndexedDB (v2 → v4) may fail its writes or block the upgrade.
  evidence: Unverified (would be medium). This applies to every schema bump. Settle it with a two-tab Playwright upgrade test; if it fails, add a Dexie `versionchange` handler that closes the DB and reloads.
- source_spec: `.docs/implementation-artifacts/spec-1-6-walk-buddy-between-stations.md`
  summary: Walking in the Gym Room is tested only in Chromium. On iOS Safari, Joystick pointer capture with `touch-action: none`, taps on the non-button Edge chip and slot areas, and focus-on-click on tags are untested.
  evidence: Unverified (would be medium; iPhone is the main target). Settle it on a real iPhone (tap-to-walk, Edge chip, Joystick drag) or with a WebKit/iPhone Playwright project for the walk tests.
- source_spec: `.docs/implementation-artifacts/spec-1-7-log-a-set-in-one-tap.md`
  summary: Story 1.7b — Buddy's log reaction: after LOGG SETT he lifts (1.2 s), then cheers (0.7 s) with a heart, then sips from his mint bottle during the rest state (UX-DR30). It never delays logging and is static under reduced motion.
  evidence: Split from Story 1.7 (human, 2026-12-10) to keep the spec near the size target. Art: `a-lift0/1`, `a-cheer0/1` and `emote-heart` are in `ux-designs/ux-RepRoute-2026-11-21/mockups/buddy-1.html`; no sip frames exist (only `s-bottle`). Decision: draw a new 2-frame sip pose from the idle frame plus the bottle.
- source_spec: none
  summary: Story 1.8b — Fix a Set: tapping a done Set pip opens the Choice dialog "Avbryt · Endre sett · Slett sett" (Avbryt first); Endre saves new kg/reps through the repository (LWW `updatedAt`), Slett confirms in place ("Slette settet?" [Behold] [Slett]) and writes a tombstone (`deletedAt`); pips are named ("Sett 2, 60 kilo, 8 reps, logget" / "Sett 3, nå" / "Sett 4") with ✓ / ▶ / empty, and Sets beyond the plan show as extra pips (FR-15, AR-9).
  evidence: Split from Story 1.8 (human, 2026-12-10) at Build's multi-goal check. Shared stations and room progress (Bytt til, tag states, NESTE moves) ship first because without them the second Exercise at a shared station cannot be logged, and Stories 1.9 and 1.10 build on the "next unlogged Exercise" rule.
- source_spec: `.docs/implementation-artifacts/spec-1-8-shared-stations-and-room-progress.md`
  summary: The Story 1.6 e2e test "the Edge chip walks Buddy past the edge" (`e2e/rom.spec.ts:195`) is flaky. It reads `cameraOffset` right after `waitForArrival` while the camera's 0.3 s settle pan is still running (it got 227.9–232.8 instead of 233, and once a `buddySlot` of 5.5).
  evidence: Pre-existing. At the 1.7 baseline it failed 4 of 40 runs (`--repeat-each=40 --workers=4`), and with 1.8 about 1 of 20. Settle it by waiting for the camera to stop (poll `cameraOffset` until stable, or wait for the `.room-world` `transitionend`) before measuring.
- source_spec: `.docs/implementation-artifacts/spec-1-8b-fix-a-set.md`
  summary: The Story 1.7 e2e test "its first move collapses the sheet and focuses the tag of the station Buddy left" (`e2e/logging.spec.ts`, Joystick on a 375 × 812 touch screen) is flaky under parallel load. The sheet is still open after the first `touchMove` (`toHaveCount(0)` receives 1).
  evidence: Pre-existing. At the 1.8b baseline (`c2b3046`) it failed 7 of 40 and 5 of 40 runs (`--repeat-each=40 --workers=4`); with 1.8b, 7 of 40 and 6 of 40. It passes 10 of 10 alone and failed once in a full-suite run. Settle it by checking whether the Joystick's first move can arrive before Buddy's arrival settles (wait for the walk to end, or for the sheet's open state, before the touch).
- source_spec: `.docs/implementation-artifacts/spec-1-10-finish-at-the-garderobe-with-one-celebration.md`
  summary: Nothing tests the room's recovery when `finishSession` rejects, for example when the Session was finished in another tab just before the tap. If `setLeaving(false)` were removed from the catch in `RomScreen.finishWithSets`, the room would hang on a finished Session.
  evidence: Verification gap, low. Settle it with an e2e test that writes `SessionFinished` straight into IndexedDB while the room is open, then taps Back or "Avslutt og lagre", and asserts Hjem and exactly one `SessionFinished`.

- source_spec: `.docs/implementation-artifacts/spec-2-2-meet-buddy-and-make-him-mine.md`
  summary: Visual pass of the new Buddy overlay art (hair, eyes, moustache, glasses, socks) at 6× and 3× in a browser.
  evidence: Art was checked only by bounds/alignment tests and ASCII dumps; rendering quality is unverified (low–medium, unverified).

- source_spec: `.docs/implementation-artifacts/spec-2-6-pick-a-split-and-start-my-first-workout.md`
  summary: Muscle groups are coarse (armer covers biceps and triceps, bein covers squat and hinge), so Equipment swaps can pick a different movement.
  evidence: Under a dumbbell-only filter Triceps pushdown swaps to Bicepscurl; fine for placeholders, revisit with the full library in Story 3.5.
- source_spec: `.docs/implementation-artifacts/spec-2-6-pick-a-split-and-start-my-first-workout.md`
  summary: "Legg til" in the onboarding plan editor is a flat unsorted list with a duplicated group label.
  evidence: About 30 buttons in content order; group both aria-labelled and visibly labelled. Group and sort with the full library in Story 3.5.
- source_spec: `.docs/implementation-artifacts/spec-2-6-pick-a-split-and-start-my-first-workout.md`
  summary: No template has more than 3 Workouts a week, so Weekly Goals of 4–7 are under-served.
  evidence: Selector ranks by distance but content only has 2- and 3-Workout templates; add a 4+ template later.

- source_spec: `.docs/implementation-artifacts/spec-3-3-add-exercises-from-the-library.md`
  summary: Variant labels in the library's "Velg variant" show Equipment names; give variants their own label (e.g. "Stang", "Manualer") when Story 3.5 adds content.
  evidence: Two variants on the same Equipment would get identical labels, and a rack name reads oddly where a variant name is expected.

- source_spec: `.docs/implementation-artifacts/spec-3-4-build-my-own-workout.md`
  summary: Fixed tab bar can cover a button that was scrolled to the viewport bottom (axe target-size at 320 px).
  evidence: Seen on "Legg til øvelse" in the own-Workout draft; shell-wide, needs scroll-padding for the tab bar.
- source_spec: `.docs/implementation-artifacts/spec-3-4-build-my-own-workout.md`
  summary: Own Workouts cannot be renamed or deleted.
  evidence: Out of scope for 3.4; no AC covers it.

- source_spec: `.docs/implementation-artifacts/spec-8-1-limit-how-fast-anyone-can-try.md`
  summary: Decide whether the per-IP limits should group IPv6 callers by /64.
  evidence: Medium, unverified: settle by checking whether the public Railway domain has AAAA records.

- source_spec: `.docs/implementation-artifacts/spec-8-1-limit-how-fast-anyone-can-try.md`
  summary: After the first deploy, confirm the backend sees each caller's own IP (docs/deploy.md).
  evidence: High if wrong, unverified: the proxy relies on Railway's edge setting X-Real-IP.

- source_spec: `.docs/implementation-artifacts/spec-8-1-limit-how-fast-anyone-can-try.md`
  summary: Make expiry.spec.ts:43 wait for the sync pull before reading its URL.
  evidence: It checks the URL as soon as the outbox is empty, which can be before the pull is sent; failed once in a full run.

- source_spec: `.docs/implementation-artifacts/spec-8-6-know-the-deploy-worked-and-keep-a-copy.md`
  summary: Let the deploy check prove that the new code is serving, for example with a build id in the health answer.
  evidence: Medium. `railway up --ci` returns before the deployment is live, so without a new migration the old backend passes the check at once; if the new one fails to start, Railway keeps the old one and the job is green.

- source_spec: `.docs/implementation-artifacts/spec-8-6-know-the-deploy-worked-and-keep-a-copy.md`
  summary: Decide what devices should do after the database is restored from a backup.
  evidence: Medium, from reading the code. Synced entries leave the outbox, so nothing written after the backup is sent again, and a device whose pull cursor is ahead of the restored `seq` skips new records until `seq` passes it.
- source_spec: `.docs/implementation-artifacts/spec-8-2-forgot-my-password.md`
  summary: Set up Resend (domain, `RESEND_API_KEY`, `MAIL_FROM`, `APP_BASE_URL` on Railway) and send one real reset mail (docs/deploy.md step 3b).
  evidence: Needs Jens. Until then production sends no mail, so "Glemt passord?" says a link is sent but none arrives.

- source_spec: `.docs/implementation-artifacts/spec-8-2-forgot-my-password.md`
  summary: Phone-test the reset, above all that the mailed link opens in the browser while the app is on the Home Screen.
  evidence: The two have separate storage; the installed app should ask to sign in again on its next sync.

- source_spec: `.docs/implementation-artifacts/spec-8-2-forgot-my-password.md`
  summary: Decide whether a successful reset should clear the sign-in limit for that email.
  evidence: After five wrong passwords, the sign-in right after a reset can answer 429 for up to 15 minutes.

- source_spec: `.docs/implementation-artifacts/spec-8-2-forgot-my-password.md`
  summary: Story 8.3's export must leave out `password_resets`, and Story 8.4's deletion must remove its rows.
  evidence: The foreign key cascades on Postgres; SQLite tests do not enforce it.

- source_spec: `.docs/implementation-artifacts/spec-8-2-forgot-my-password.md`
  summary: Old `password_resets` rows are never deleted.
  evidence: Low; at most three an hour per account, hashes only.

- source_spec: `.docs/implementation-artifacts/spec-8-2-forgot-my-password.md`
  summary: On the sign-in form, blurring a filled email field shows "Velg et passord" before anything is submitted.
  evidence: Low; one flag covers both fields. It moves the buttons below by one line, which can swallow a tap.

