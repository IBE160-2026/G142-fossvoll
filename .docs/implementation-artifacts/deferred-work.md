# Deferred Work

- source_spec: `.docs/implementation-artifacts/spec-1-1-scaffold-and-deploy-the-reproute-skeleton.md`
  summary: `frontend/next.config.ts` enables `cacheComponents` and `partialPrefetching`, which no spec asked for and which may conflict with the client-rendered, Serwist-precached offline shell.
  evidence: Unverified (would be medium). This is settled in Story 1.3: build with Serwist, then check that the precached shell loads offline with these flags on. If it doesn't, remove the flags.
