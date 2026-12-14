# Konvensjoner for RepRoute

Disse reglene gjelder for alle stories (AR-29). Se `.docs/planning-artifacts/` for PRD, arkitektur og glossar.

## Navn

- Kode, identifikatorer, API-felt og innholdsnøkler skrives på engelsk.
- Bruk navnene fra PRD-glossaret: `Session`, `Set`, `Workout`, `Exercise`, `Split`, `MachineStation`, `Equipment`, `Level`, `XP` osv. Ikke finn på synonymer (ikke `workoutSession`, `rep_set`, `training`).
- Innholdsnøkler og innholds-id-er er permanente kebab-case-id-er som aldri gjenbrukes, f.eks. `exercise.bench-press-barbell`.

## Tall og tid

- Vekt lagres og sendes i kg som desimaltall (`62.5`). Brukeren ser desimalkomma (`62,5 kg`); det er bare visning.
- XP, Level, antall Sets, reps og andre tellinger er heltall.
- Tidsstempler er UTC i ISO 8601 (`2026-12-07T18:30:00.000Z`). Lokal dato (`YYYY-MM-DD`) og IANA-tidssone lagres bare der arkitekturen ber om det.

## API

- Alle backend-ruter ligger under `/api`. Caddy sender `/api/*` videre uten å fjerne prefikset, og frontend og API deler samme origin (ingen CORS).
- Feil har alltid formen:

  ```json
  { "error": { "code": "not_found", "message": "The requested resource was not found." } }
  ```

  `code` er en stabil snake_case-kode som klienten kan styre etter. `message` er for utviklere og vises ikke direkte til brukeren.

## Tekst i appen

- All tekst brukeren ser, står i `content/` (bokmål), aldri hardkodet i komponenter. Det gjelder også dokumenttitler, knapper og Buddy-replikker.
- Kildestrenger skrives i setningsform; versaler lages med CSS.
- `<html lang="nb">`, én `<h1>` per visning, og dokumenttittelen er `«Skjerm» – RepRoute` (se `frontend/src/app/document-title.ts`).

## Hemmeligheter og logger

- Ingen `.env`-filer, nøkler eller tokens i git. Lokalt kjører alt uten hemmeligheter; i produksjon ligger de bare i Railway-variabler.
- Backend logger JSON-linjer til stdout og logger aldri passord, tokens, `JWT_SECRET`, database-URL eller treningsdata.

## E2E-tester (Playwright)

Testene kjører mot en kjørende stack (`docker compose up -d --build --wait`) gjennom Caddy, i Chromium og i WebKit-iPhone-prosjektet (`frontend/playwright.config.ts`). Delte hjelpere ligger i `frontend/e2e/`:

- **`fixtures.ts`:** `test` fra denne filen gjør en fersk installasjon ferdig onboardet før hver spesifikasjon. Kun `onboarding.spec.ts` og spesifikasjoner som tester en fersk installasjon bruker vanlig `test` fra Playwright.
- **`mockRegister(page)`:** svarer på `POST /api/identity/register` i siden med et falskt token (`e2e.fake.token`), så testene ikke lager ekte kontoer i den delte databasen. Den kaller også `mockSync` og `blockAi`.
- **`mockSync(page)`:** får `/api/sync/*` til å feile (som ved manglende nett). Svar aldri `401` her: et `401` betyr nå «innloggingen er utløpt» og setter flagget og Buddys spørsmål på Hjem.
- **`blockAi(page)`:** holder AI ute av tester som ikke handler om den, siden et ekte svar stokker om planen og endrer rekkefølgen på øvelsene (`TAGS_A` stemmer ikke lenger). `reachPlanStep(page, adresse, { ai: true })` slår AI på.
- **`uniqueEmail()`:** en ny e-post per kall. Bruk den når en test når den ekte backenden (`account`, `sync`, `signin`, `expiry`, `ai`), ellers får neste kjøring `email_taken`.
- **`account-flows.ts`:** hjelpere for ekte konto mot den ekte backenden: `signedUp`, `logSets`, `deviceSetting`, `pending`, `serverRecords`, `snapshotOf` og lesing av IndexedDB.
- **WebKit-prosjektet blokkerer service workeren** (`serviceWorkers: "block"`), fordi en forespørsel fra en side styrt av en service worker går forbi `page.route` i WebKit, og mocken da aldri treffer. Spesifikasjoner som trenger service workeren (offline) bruker `test.use({ serviceWorkers: "allow" })` og må da bruke unik e-post.
- Les tellere og posisjoner med `expect.poll(...)` eller `toHaveText`, aldri rett etter en bevegelse: kameraet glir i 0,3 s etter at Buddy har ankommet.

## Sjekk før push

```bash
cd frontend && npm run lint && npx vitest run
cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest
docker compose up -d --build --wait && (cd frontend && npx playwright test)
```
