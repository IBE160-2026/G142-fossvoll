# API-nøkler og produksjon 502

## 2026-12-15 kl. 14:05 — jfossvoll

### Oppgave
Oppgaveteksten sier at API-nøkler ikke skal lastes opp, men at det skal dokumenteres hvilke nøkler som trengs for å kjøre appen lokalt, så sensor kan lage egne. Sørge for at det er dekket. I forkant: merge av PR #96 og en gjennomgang av hvorfor produksjon svarer 502.

### Plan
- Sjekke at ingen nøkler eller `.env`-filer er commitet (filer og historikk).
- Dokumentere nøklene i README og la Compose videreføre dem fra en lokal `.env`.
- Commit på egen branch, push og PR.
- Tidligere i økten: merge PR #96, så lese Railway-logger (bare lesing) for å finne 502-årsaken.

### Resultat
- PR #96 (telefontest bestått) merget som `ff72478`; GitHub og lokal `main` var likt.
- Ingen nøkler eller `.env`-filer i git eller historikk; eneste treff er den falske testverdien `sk-or-secret-value` i `backend/tests/test_ai.py`.
- `README.md`: ny seksjon «API-nøkler» (OpenRouter, Resend, VAPID; hvor man lager dem, hva som skjer uten, eksempel på `.env`, VAPID-kommando som er kjørt og virker).
- `docker-compose.yml`: backend får `OPENROUTER_API_KEY`, `AI_MODEL`, `RESEND_API_KEY`, `MAIL_FROM`, `VAPID_PUBLIC_KEY` og `VAPID_PRIVATE_KEY` fra `.env`/skallet, tomme som standard. Verifisert med `docker compose config`; ikke kjørt med ekte nøkler.
- `.env.example` kunne ikke lages (filmønsteret er blokkert for Claude); eksempelet ligger i README i stedet.
- Produksjon: `/api/health` gir 502 fra minst 10:39 UTC. Proxyen får `dial tcp …:8000: i/o timeout` mot backend, mens Railways egen healthcheck markerte backend-deployen 11:08 UTC som SUCCESS. Repoets Dockerfile, Caddyfile og compose er i orden og endret seg lite siden siste gode deploy (#91). Årsaken ligger trolig i Railway-variabler eller -innstillinger, som Claude ikke får lese. Ikke rettet.

### Åpne punkter
- Produksjon: `/api/health` gir 502. Sjekk i Railway at `backend` har `PORT=8000` og ikke `HOST`, at `proxy` har `BACKEND_UPSTREAM=backend.railway.internal:8000`, hva som ble endret rundt 11:08 UTC, og backend sine Deploy Logs etter Alembic-linjene. Deploy-jobben på `main` etter #96 vil trolig feile likt.
- `.env.example` finnes ikke; lag den selv fra eksempelet i README hvis du vil ha den.
