# Story 1.3 – installerbar offline-app med lokalt datalager

## 2026-12-08 kl. 22:29 — jfossvoll

### Oppgave
Kjøre `bmad-build` på story 1.3 (`1-3-installable-offline-app-with-a-local-data-store`). RepRoute skal åpne og virke uten nett, kunne installeres som PWA og få et lokalt datalager med outbox.

### Plan
- Branch `story/1-3-offline-data-store`, med subagenter for implementasjon og review.
- Brukeren valgte å holde story 1.3 samlet (offline-app og datalager i én build).
- Spec: [spec-1-3-installable-offline-app-with-a-local-data-store.md](../../.docs/implementation-artifacts/spec-1-3-installable-offline-app-with-a-local-data-store.md). Brukeren bekreftet beslutning 1–5:
  1. `cacheComponents` og `partialPrefetching` fjernes.
  2. En smal teal header med offline-indikatoren.
  3. Pikselhuset som app-ikon.
  4. Teksten i iPhone-hintet.
  5. Offline-tekstene.

### Resultat
- Commit `824641f` på `story/1-3-offline-data-store`. Den er ikke pushet.
- Innhold:
  - Serwist (`src/sw.ts` og `src/app/serwist/[path]/route.ts`) precacher shell, JS, CSS, font og de fem sidene. Navigasjoner går nettverk først med precache som reserve, ukjente stier faller tilbake til `/` offline, og 5xx regnes som feil.
  - Manifest og ikoner i `public/icons/` (pikselhuset), og Dockerfile kopierer `public/`.
  - Dexie-databasen `reproute` v1 i `src/data/` med `userSettings` (`user-settings` med IANA-tidssone), outbox med hele konvolutten og `deviceSettings`. Hver redigerbar skriving setter `updatedAt` (strengt stigende), `deviceId` og `schemaVersion`, og skriver til outboxen i samme transaksjon. ESLint forbyr Dexie utenfor `src/data`, også ved dynamisk import og require.
  - Ved oppstart: `persist()`, iPhone-hint på Hjem (én gang), offline-indikator i headeren, én toast og én statusmelding per endring.
- Den utsatte `cacheComponents`-saken fra story 1.1 er løst: flaggene er fjernet, fordi Serwists Turbopack-rute ikke støtter dem.
- Verifisert lokalt: lint, tsc, Vitest (45) og Playwright 65/65 (smoke, shell, a11y og offline: offline-reload, fanebytte offline, at JS og CSS faktisk er precachet, manifest, installerbarhet, IndexedDB-innhold, iPhone-hint og `persist()`).
- Review: ca. 40 funn ble triagert til 24 rader i specen. 11 ble patchet, 3 ble utsatt til `deferred-work.md`, og 10 ble avvist med begrunnelse.
- Status: specen står på `done`, og sprint-status på `review`.

### Åpne punkter
- Test på en ekte iPhone: at teksten «Trykk Del og så "Legg til på Hjem-skjerm"» stemmer med dagens Safari, installasjon fra Hjem-skjermen og offline-start (står i `deferred-work.md`).
- Sjekk at en åpen fane overlever en ny deploy og så offline (`skipWaiting`/`cleanupOutdatedCaches`, står i `deferred-work.md`).

## 2026-12-08 kl. 22:33 — jfossvoll

### Oppgave
Pushe branchen for story 1.3 og åpne en PR.

### Plan
- Pushe `story/1-3-offline-data-store`, opprette en PR mot `main` og følge med på CI.

### Resultat
- PR #6: https://github.com/IBE160-2026/G142-fossvoll/pull/6. CI er grønn (frontend, backend, Compose og Playwright med offline-specen). Deploy er hoppet over, siden det er en PR.

### Åpne punkter
- Ingen nye.

## 2026-12-09 kl. 17:35 — jfossvoll

### Oppgave
Merge PR #6 og følge med på deployen av story 1.3.

### Plan
- Merge når CI er grønn, følge med på kjøringen på `main` og verifisere produksjon.

### Resultat
- PR #6 er merget (`f7f38a1`). Deploy-jobben er grønn, og alle tre tjenestene har status SUCCESS.
- I produksjon serveres `/manifest.webmanifest`, `/serwist/sw.js` og ikonene med riktig innholdstype. Hele Playwright-suiten mot HTTPS-URL-en er grønn (65/65), inkludert offline-reload, fanebytte offline, precachet JS og CSS og Chromes installerbarhetssjekk.
- Sprint-status: story 1.3 er satt til `done` på branchen `chore/story-1-3-done`.

### Åpne punkter
- Ingen nye. Testen på ekte iPhone står fortsatt i `issues.md`.
