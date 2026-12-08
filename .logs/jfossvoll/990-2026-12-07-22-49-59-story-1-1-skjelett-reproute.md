# Story 1.1 – skjelett for RepRoute

## 2026-12-07 kl. 22:49 — jfossvoll

### Oppgave
Kjøre `bmad-build` på story 1.1 (`1-1-scaffold-and-deploy-the-reproute-skeleton`): sette opp mappestrukturen fra arkitekturen, en lokal stack med én kommando, CI og et skjelett som kan deployes til Railway og testes på telefon.

### Plan
- Branch `story/1-1-scaffold-reproute`, laget fra `main`.
- En subagent kompilerte Epic 1-konteksten til [epic-1-context.md](../../.docs/implementation-artifacts/epic-1-context.md).
- Spec: [spec-1-1-scaffold-and-deploy-the-reproute-skeleton.md](../../.docs/implementation-artifacts/spec-1-1-scaffold-and-deploy-the-reproute-skeleton.md). Beslutninger: alt bygges for Railway, og brukeren setter selv opp kontoene. Specen beholdes samlet (ca. 1 750 tokens).
- En subagent implementerte specen. Tre reviewere (blind, edge case, verification gap) gikk gjennom diffen, og 12 patcher ble lagt tilbake til implementeringsagenten.

### Resultat
- Commit `2da4000` på `story/1-1-scaffold-reproute`.
- Mapper og innhold:
  - `content/ui.nb.json`
  - `frontend/`: Next 16.5.1, React 19.3.1, TS 5.9.3 og Tailwind 4.3, med lagmappene `features`, `rules`, `data`, `sync` og `api`.
  - `backend/`: FastAPI 0.165 på Python 3.14 via uv. Har `/api/health`, feilformen `{error:{code,message}}`, JSON-logging og en produksjonsvakt for `JWT_SECRET` og `DATABASE_URL`. Alembic har en tom baseline, og modulene `identity`, `sync`, `ai` og `push` finnes.
  - `proxy/Caddyfile`, `docker-compose.yml` og `.github/workflows/ci.yml`.
  - `railway.toml` i hver tjeneste.
  - `CONTRIBUTING.md` og `docs/deploy.md`, som er sjekklisten for Railway, Supabase og GitHub.
- Verifisert lokalt:
  - Frontend: lint, tsc og Vitest (2) grønne.
  - Backend: ruff og pytest (19) grønne.
  - `docker compose up --build --wait`: alle 4 tjenester er sunne.
  - `/api/health` svarer ok via Caddy, `/api` og `/api/nope` gir JSON-feilformen, og 405 har `Allow`.
  - `/` har `lang="nb"` og tittelen «Hjem – RepRoute».
  - Playwright-smoke (2) grønn.
- Review: 30 funn ble triagert (loggen står i specen). 12 ble patchet, 1 ble utsatt til `deferred-work.md`, og resten ble avvist med begrunnelse.
- Status:
  - Specen står på `in-review`, og sprint-status på `review`.
  - Deploy-kriteriet er ikke verifisert ennå. GitHub Actions og Railway er ikke kjørt, fordi kontoene og tokenet mangler.

### Åpne punkter
- Sett opp Supabase, Railway (tjenestene `backend`, `frontend` og `proxy`, variablene) og GitHub-secreten `RAILWAY_TOKEN` etter `docs/deploy.md`, merge til `main` og bekreft at URL-en virker på telefon. Sett deretter story 1.1 til `done` i specen og i sprint-status.
- Story 1.2: når `frontend/public/` opprettes, legg til `COPY` av `public/` i `frontend/Dockerfile`. Standalone-bygget tar den ikke med selv.
- Story 1.3: sjekk om `cacheComponents` og `partialPrefetching` i `frontend/next.config.ts` kolliderer med det offline Serwist-skallet (står i `deferred-work.md`).

## 2026-12-07 kl. 23:05 — jfossvoll

### Oppgave
Pushe branchen for story 1.1 og åpne en PR.

### Plan
- Logget inn `gh` (`gh auth login`, gjort av brukeren), pushet branchen og opprettet PR-en mot `main`.

### Resultat
- Branchen `story/1-1-scaffold-reproute` er pushet til origin.
- PR #1: https://github.com/IBE160-2026/G142-fossvoll/pull/1. Det er første gang CI kjører på GitHub.

### Åpne punkter
- Ingen nye. Deploy-oppsettet står allerede i `issues.md`.

## 2026-12-08 kl. 00:02 — jfossvoll

### Oppgave
Sette opp Railway og Supabase for deploy av story 1.1.

### Plan
- Railway via CLI (5.78.0, `railway login` gjort av brukeren): prosjekt, tjenester, variabler og domene.
- Supabase via dashbordet (brukeren), deretter en tilkoblingstest med `railway run`.

### Resultat
- Railway-prosjektet `reproute` med tjenestene `backend`, `frontend` og `proxy`, deres variabler og en tilfeldig `JWT_SECRET` (64 tegn, aldri vist). Domene: https://proxy-production-9860eeb8.up.railway.app
- Railway har avviklet `railway.toml` (config as code), og nye tjenester leser den ikke. Etter beslutning fra brukeren ligger bygge- og deploy-innstillingene (Dockerfile path, healthcheck, pre-deploy `alembic upgrade head`, restart) nå på tjenestene, satt med API-et. `railway.toml` ble fjernet, og `docs/deploy.md` og specen ble oppdatert. Commit `5bf9c61`, pushet til PR #1, med grønn CI.
- Supabase-prosjektet `lutcjgmjktytzlczlfer`: `DATABASE_URL` (session pooler, port 5432) er satt på backend. Tilkoblingstesten svarte PostgreSQL 17.12. Databasepassordet ble tilbakestilt fordi det første havnet i chatten.
- GitHub-secreten `RAILWAY_TOKEN` er satt og testet read-only mot prosjektet.
- Første forsøk på å lage tokenet automatisk ble blokkert av auto mode, så brukeren satte det selv.

### Åpne punkter
- Supabase Free pauser prosjektet etter en uke uten aktivitet. Sjekk at det er aktivt før sensor tester appen.

## 2026-12-08 kl. 00:14 — jfossvoll

### Oppgave
Pushe og merge PR #1, og følge med på den første deployen til Railway.

### Plan
- Merge PR #1 når CI er grønn, og følge med på kjøringen på `main`.
- Rette det som feiler, og verifisere den offentlige URL-en.

### Resultat
- PR #1 er merget (`53bbcdb`).
- Første deploy feilet på healthchecken: uvicorn med `HOST=::` lytter bare på IPv6, mens Railways healthcheck bruker IPv4. Pre-deploy kjørte Alembic, og migrasjon `0001` er lagt på Supabase.
- Private networking i prosjektet er IPv4 og IPv6, så `HOST` (backend) og `HOSTNAME` (frontend) ble fjernet i Railway. Deploy-jobben ble kjørt på nytt og ble grønn.
- Alle tre deployene har status SUCCESS. https://proxy-production-9860eeb8.up.railway.app viser Hjem (`lang="nb"`, «Hjem – RepRoute»). `/api/health` svarer ok, `/api` gir JSON-feilformen, http videresendes til https, og `/api/docs` er skjult. Playwright-smoke mot produksjon ble grønn (2/2).
- Feilrådet om `HOST=::` er rettet i `docs/deploy.md`, i `backend/Dockerfile` og i specen, på branchen `fix/deploy-docs-ipv4`.

### Åpne punkter
- Brukeren må bekrefte at URL-en virker på telefon. Deretter settes story 1.1 til `done`.

## 2026-12-08 kl. 21:00 — jfossvoll

### Oppgave
Merge PR #2 og sette story 1.1 til done etter at brukeren har testet på telefon.

### Plan
- Merge PR #2 når CI er grønn, og følge med på deployen.
- Sette specen og sprint-status til done når brukeren har bekreftet at det virker på telefon.

### Resultat
- PR #2 er merget (`0c32bbc`). Deployen var grønn, og alle tre tjenestene har status SUCCESS.
- Brukeren åpnet først `/api/health` (en lenke fra oppsummeringen) og så JSON-svaret. Etterpå åpnet brukeren roten og bekreftet at Hjem-siden vises på telefonen.
- Specen har status `done`, og i sprint-status er `1-1-scaffold-and-deploy-the-reproute-skeleton` satt til `done` (epic-1 er fortsatt in-progress). Gjort på branchen `chore/story-1-1-done`.
- Lukket i `issues.md`: punktet om deploy-oppsett og telefonsjekk.

### Åpne punkter
- Ingen nye.
