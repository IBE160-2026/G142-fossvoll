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
  evidence: Pre-existing in the planning docs. The client now keys `events` by `[type+id]` (Story 1.5). Before Epic 6, decide in the architecture whether to key records and outbox merges by `(type, id)`, or to give `SessionFinished` its own id plus a `sessionId`.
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
