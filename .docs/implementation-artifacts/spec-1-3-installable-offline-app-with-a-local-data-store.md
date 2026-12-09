---
title: 'Story 1.3: Installable offline app with a local data store'
type: 'feature'
created: '2026-12-08'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '79e362120c707a7c55476296c80147181b9599ee'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** RepRoute needs the network to open, can't be installed, and has nowhere to keep data on the device. In a gym with no signal the app is useless, and Story 1.4 onwards needs a local store with an outbox.

**Approach:**
- Precache the shell with Serwist and add a web manifest, so the app installs and cold-loads offline.
- Add a Dexie database behind repositories in `src/data`. Every editable write stamps `updatedAt`, `deviceId` and `schemaVersion`, and appends an outbox entry in the same transaction.
- Request persistent storage, invite iPhone Safari users to the Home Screen once, and show connectivity changes with an offline indicator, one Toast and one status message.

## Boundaries & Constraints

**Always:**
- Offline cold load: after one online visit, airplane-mode reopen renders the shell, fonts and content strings with no spinner and no network.
- Only `frontend/src/data` imports `dexie` or `dexie-react-hooks`. An ESLint `no-restricted-imports` rule enforces this.
- Record rules:
  - Editable records carry `id`, `updatedAt` (UTC ISO, `max(now, prev + 1 ms)`), `deviceId`, `deletedAt` (null, or a tombstone) and `schemaVersion`.
  - The record and its outbox entry are written in one Dexie `rw` transaction, and the write resolves only after commit.
  - Device-local data never enters the outbox: `deviceId`, sound, vibration, animations, joystick side, the iPhone-invite flag and the outbox itself.
- `UserSettings` is the singleton `user-settings`. It holds `timeZone`, the IANA name from `Intl.DateTimeFormat().resolvedOptions().timeZone`. `activeSplitId` and the effort scale come in later stories.
- `deviceId` is a UUIDv7 (the `uuid` package), created once and kept in device-local storage.
- `navigator.storage.persist()` is requested on start. A refusal is silent.
- The manifest does not lock orientation. `display` is `standalone` and `lang` is `nb`. `theme_color` is the `bar` token and `background_color` is `surface-wall`.
- All new strings live in `content/ui.nb.json`. No blocking banner. Each connectivity change produces exactly one Toast and one status message.
- Stories 1.1 and 1.2 rules still apply: one `<h1>`, the per-view title, axe clean, 44 px hit areas, and no horizontal scroll at 320 px.

**Never:**
- No sync, no `applyRemote()`, no API calls and no account (Epic 6).
- No Session, Set, Workout or Split stores (Stories 1.4–1.5).
- No storing of passwords or tokens.
- No hard deletes.

**Decisions (human, 2026-12-08):** Story 1.3 stays one story (no split), even though the spec is about 2,400 tokens. The human confirmed decisions 1–5 below at approval.

**Decisions (agent, for the human to confirm at approval):**
- `next.config.ts` drops `cacheComponents` and `partialPrefetching`. Serwist's Turbopack route (`dynamic = "force-static"`) only supports apps without `cacheComponents`. This settles the item deferred from Story 1.1.
- Header: the tab views get a slim teal header bar.
  - It shows "RepRoute" in `pixel-label` and holds the offline indicator on the right.
  - It pads for `env(safe-area-inset-top)`; `viewport` uses `viewportFit: "cover"` and the tab bar keeps its bottom inset.
  - Story 1.4 replaces it on Hjem with the HUD.
- App icon: the pixel house from the tab bar, cream on the teal `bar` colour with a notched outline. Generated as 192 px, 512 px, maskable 512 px and a 180 px apple-touch-icon.
- iPhone Home Screen invitation, shown on Hjem as a Buddy Speech box with a ButtonSecondary "Ok", once until dismissed:
  - Box: "Legg meg på Hjem-skjermen, så åpner jeg som en app og passer bedre på det du lagrer. Trykk Del og så «Legg til på Hjem-skjerm»."
  - It shows only on iOS Safari when the app isn't running standalone.
- Offline copy:
  - Indicator name: "Frakoblet – alt lagres lokalt"
  - Toast and status: "Frakoblet. Alt lagres lokalt." and "Tilkoblet igjen."
  - Speech box after tapping the indicator: "Du er frakoblet. Alt du logger lagres og synkes senere."

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First start | empty DB | `user-settings` is created with `timeZone`, `schemaVersion`, `deviceId` and `updatedAt`; 1 outbox entry; a device-local `deviceId` exists | N/A |
| Two writes in the same ms | prev `updatedAt` = now | second `updatedAt` = prev + 1 ms (strictly increasing) | N/A |
| Clock went backwards | now < prev | `updatedAt` = prev + 1 ms | N/A |
| Write fails mid-transaction | outbox add throws | neither the record nor the outbox entry is stored; the promise rejects | caller sees the rejection |
| Device-local write | sound, invite flag | stored locally, **no** outbox entry | N/A |
| Goes offline | `offline` event | indicator visible, 1 Toast, status "Frakoblet. Alt lagres lokalt." | N/A |
| Back online | `online` event | indicator gone, 1 Toast, status "Tilkoblet igjen." | N/A |
| Repeated event | `offline` twice | still one Toast and one status for that change | dedupe on state |
| Persist refused | `persist()` → false or missing | nothing visible | swallow |

</frozen-after-approval>

## Code Map

- `frontend/next.config.ts` -- remove `cacheComponents` and `partialPrefetching`; wrap with `withSerwist` from `@serwist/turbopack` (adds esbuild to `serverExternalPackages`)
- `@serwist/turbopack` 9.6 API (from its source):
  - `createSerwistRoute({ swSrc, additionalPrecacheEntries, globPatterns?, useNativeEsbuild? })` returns `{ dynamic, dynamicParams, revalidate, generateStaticParams, GET }` for a route at `src/app/serwist/[path]/route.ts`. The worker is served at `/serwist/sw.js` with `Service-Worker-Allowed: /`.
  - `SerwistProvider` from `@serwist/turbopack/react` (`swUrl`, `disable`, `reloadOnOnline` — set false, so connectivity changes don't reload).
  - `defaultCache` from `@serwist/turbopack/worker`.
  - It needs `esbuild-wasm` (or `esbuild` with `useNativeEsbuild`).
- `frontend/src/app/layout.tsx` -- root: StatusProvider, RouteFocus, fonts. Add the Serwist provider and an app-start hook (DB open, `persist()`, connectivity).
- `frontend/src/app/(tabs)/layout.tsx` -- add the header bar above `<main>`.
- `frontend/src/features/kit/{HeaderBar,IconButton,Toast,SpeechBox,StatusRegion}.tsx` -- reuse them, don't fork. Toast is visual only; announce through `useStatus()`.
- `frontend/eslint.config.mjs` -- add `no-restricted-imports` for `dexie` and `dexie-react-hooks`, with an override for `src/data/**`.
- `frontend/Dockerfile` -- copy `frontend/public` if icons land there (the rule from Story 1.2).
- `content/ui.nb.json` -- add the strings.
- `frontend/e2e/views.ts`, `shell.spec.ts`, `a11y.spec.ts` -- extend, don't duplicate.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/package.json` -- pin `@serwist/turbopack` 9.6.0, `serwist` 9.6.0, `esbuild-wasm` (or `esbuild`), `dexie` 4.4.x, `dexie-react-hooks` 4.4.x and `uuid` 14.x; dev dependency `fake-indexeddb`
- [x] `frontend/next.config.ts` -- the flag removal and `withSerwist` from the Code Map
- [x] `frontend/src/sw.ts`, `frontend/src/app/serwist/[path]/route.ts` -- precache the build output plus the 5 page routes (with a build revision), and cache navigations network-first with a precache fallback
- [x] `frontend/src/app/manifest.ts` and icons -- the manifest from Always and the Decisions; icons generated from the pixel house, either with `next/og` routes or as committed PNGs in `public/` (then update the Dockerfile)
- [x] `frontend/src/data/{db,clock,device,records,user-settings,device-settings,outbox}.ts` -- the data layer:
  - Dexie DB `reproute` v1 with stores `userSettings`, `outbox` (auto-increment `seq`, index on `id`) and `deviceSettings` (key-value)
  - `stampEditable(prev)` for the time rule
  - `getDeviceId()`
  - `ensureUserSettings()` and `updateUserSettings(patch)`, each one transaction with record plus outbox
  - outbox entries hold the full envelope `{seq, id, type, schemaVersion, updatedAt, deviceId, deletedAt, data}`
  - `get`/`setDeviceSetting(key, value)` with no outbox
  - `useUserSettings()` built on `useLiveQuery`
- [x] `frontend/src/data/*.test.ts` -- Vitest with `fake-indexeddb` covering every data row of the matrix
- [x] `frontend/eslint.config.mjs` -- the Dexie import restriction, plus a lint fixture or test that proves it fires
- [x] `frontend/src/features/app/*` -- the app-start hook:
  - open the DB, `ensureUserSettings()` and `persist()`
  - `useConnectivity()`: one state per change, a Toast and one announce per change
  - `OfflineIndicator`: an IconButton with a pixel cloud-with-slash icon; tapping toggles the explanation Speech box
  - `HomeScreenInvite` on Hjem
- [x] `frontend/src/app/(tabs)/layout.tsx`, `(tabs)/page.tsx`, `layout.tsx` -- the header bar and safe areas, the invite on Hjem, and the viewport `viewportFit: "cover"`
- [x] `content/ui.nb.json` -- the strings from the Decisions
- [x] `frontend/e2e/offline.spec.ts` -- the offline run:
  - load online and wait for the service worker to control the page, then `context.setOffline(true)` and reload `/` and `/plan`: the h1 and title render and the font is loaded
  - toggle offline and online: indicator, Toast and status text
  - the manifest is served with `display: standalone` and has no `orientation`
  - the invite shows with an iPhone Safari user agent, stays away after "Ok" and a reload, and never shows on Chromium
  - axe stays clean with the indicator, the Speech box and the invite showing

**Acceptance Criteria:**
- Given one online visit, when the device is offline and the app is reopened, then Hjem and the other tabs render from the precache with fonts, with no spinner and no failed navigation.
- Given Chrome, when I open the app, then it's installable: the manifest and icons are valid and a service worker controls the page.
- Given the dev tools IndexedDB view after first start, then `reproute` holds `userSettings` `user-settings` with my time zone and one matching outbox entry.
- Given any file outside `src/data` imports `dexie`, when lint runs, then it fails.
- Given CI, then lint, Vitest and the Playwright suite (smoke, shell, a11y, offline) pass against the Compose stack.

## Implementation Notes

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG). The orchestrator also ticked the Execution tasks after diff verification; it had missed this in step 3 (BH #1).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | VG | Offline cold-load test passes from the HTTP disk cache, so JS/CSS precaching is unverified | medium | VG reproduced it: immutable `/_next/static` chunks load through the SW network fallback from the HTTP cache under `setOffline` | patch (test) |
| 2 | BH, VG | Offline tab switching through the Tab bar (client router, RSC fetch) is untested | medium | Probe: works today (offline reload `/`, then a Plan tab click gives "Plan – RepRoute"), but nothing guards it | patch (test) |
| 3 | BH, EC | Offline navigation to a path that isn't precached gives the browser's error page | low | Probe: `/finnes-ikke` offline → `net::ERR_FAILED`; also `/plan/` with a trailing slash. Direct fallback to the precached `/` | patch |
| 4 | BH, EC | `handleNavigation` serves a fast 5xx instead of the precached shell | low | `fetch()` resolves on 502/503, which wins the race. Direct condition fix | patch |
| 5 | BH, EC | ConnectivityProvider can miss an event between the first render and listener attach | low | Store seeded during render, listeners attached in an effect. Direct fix: re-sync after attaching | patch |
| 6 | BH, EC | IndexedDB unavailable: `useLiveQuery` rethrows in HomeScreenInvite and crashes Hjem; Ok rejection is unhandled | low | dexie-react-hooks rethrows querier errors in render; there is no error boundary. Rare (blocked storage) but crashes the main view | patch |
| 7 | BH, EC | `updateUserSettings` lets `{timeZone: undefined}` overwrite, and no-op patches add outbox entries | low | `Partial<…>` spread; the test itself writes an unchanged value. Story 1.4 will call it | patch |
| 8 | BH, EC | ESLint boundary misses `import("dexie")` and `require("dexie")` | low | `no-restricted-imports` covers static imports only; the AC says any import | patch |
| 9 | BH, VG | Standalone half of the invite rule ("not when installed") is untested | low | `isStandalone`/`shouldInviteToHomeScreen` have no test | patch (test) |
| 10 | VG | Nothing checks that app start calls `storage.persist()` | low | `persist.test.ts` uses injected fakes only | patch (test) |
| 11 | BH | Absence checks rely on fixed `waitForTimeout` and can pass before the live query resolves | low | Invite after Ok and reload, the outbox count after reload, never-on-Chromium | patch (test) |
| 12 | BH | `skipWaiting` + `clientsClaim` + `cleanupOutdatedCaches` may break an open old tab after a deploy | maybe-false | The old tab's not-yet-loaded chunks are deleted. Whether Next's chunk-error reload recovers offline is unknown. Settle with a deploy-while-open test | defer (medium, unverified) |
| 13 | VG | The online network-first navigation branch is unverified | low | Needs differing server and precache HTML; VG disposition is defer | defer |
| 14 | BH | Invite copy "Trykk Del …" may not match current iOS Safari, where Share can sit behind "•••" | maybe-false | Human-approved copy; settle on a real iPhone | defer (medium, unverified) |
| 15 | BH | `navigator.onLine` can't detect "connected but no internet" | low | The spec defines the indicator on `online`/`offline` events; detecting more is a new feature | reject |
| 16 | BH | `persist()` on first load may prompt in Firefox | low | The intent requires the request on start (AR-11) | reject |
| 17 | BH | iOS `statusBarStyle` not set, so the top safe-area padding is inert in iOS standalone | low | Cosmetic; the default opaque bar is fine | reject |
| 18 | BH | `viewportFit: cover` is global, but `/komponenter` and not-found don't pad safe areas | low | Only visible in landscape on notched phones on a test page and the 404 | reject |
| 19 | BH | "Alt du logger … synkes senere" promises sync before Epic 6 | low | Human-approved copy (frozen) | reject |
| 20 | BH | `randomUUID()` revision makes builds non-reproducible | low | Intended: each deploy refreshes the page HTML | reject |
| 21 | BH | Manifest e2e hardcodes colours | low | `brand.test.ts` guards drift against the tokens | reject |
| 22 | EC | `resolvedOptions().timeZone` could be empty | low | Always defined in supported engines | reject |
| 23 | EC | Platform UA list misses DuckDuckGo and similar iOS browsers | low | The invite is harmless there | reject |
| 24 | BH | Spec status out of sync, tasks unticked, decisions label | low | Tasks ticked by the orchestrator now; status syncs in step 5; the label is human-confirmed by the line above | reject |

## Design Notes

Outbox example (a later sync builds the push batch straight from it, idempotent on `(id, updatedAt, deviceId)`):
`{ seq: 1, id: "user-settings", type: "UserSettings", schemaVersion: 1, updatedAt: "2026-12-08T20:00:00.000Z", deviceId: "0193…", deletedAt: null, data: { timeZone: "Europe/Oslo" } }`

The service worker only controls the page after its first activation. The offline test waits for `navigator.serviceWorker.controller` (or `ready` plus a reload) before going offline. Content JSON is bundled into JS chunks, so precaching `/_next/static/**` covers the strings and the font.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass, including the data tests and the lint-rule check
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: smoke, shell, a11y and offline pass
