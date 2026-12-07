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

## Sjekk før push

```bash
cd frontend && npm run lint && npx vitest run
cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest
docker compose up -d --build --wait && (cd frontend && npx playwright test)
```
