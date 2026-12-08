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
