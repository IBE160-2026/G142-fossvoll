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
