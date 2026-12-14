# Forberedelser før en ubemannet `/goal`-kjøring

Sjekkliste for å la Claude Code fullføre resten av Epic 7 og Epic 8 (stories og retrospektiver) uten at et menneske må svare underveis. Hver story gjøres av en egen underagent. Ingen verdier fra denne lista skal i git.

Status per 2026-12-14. Kryss av og dato når et punkt er gjort.

## Hva som gjenstår å bygge

- **Epic 7:** 7.4 er påbegynt (en agent ble stoppet av bruksgrensen og må fullføres), 7.5 og 7.6 er ikke startet, og Epic 7 har en retrospektiv.
- **Epic 8:** 8.1, 8.2 og 8.6 ligger som lokale, ikke pushede grener i søsken-worktrees (8.2 er uverifisert WIP). 8.3, 8.4 og 8.5 er ikke startet. Epic 8 har en retrospektiv.
- Til sammen ca. ni stories og to retrospektiver. En story har tatt 30–55 minutter, og en full testkjøring 15–25 minutter.

## Allerede i orden (verifisert 2026-12-14)

- [x] `gh` er innlogget som `jfossvoll` (scopes `repo`, `read:org`, `gist`); PR og merge fungerer (PR #73).
- [x] GitHub-secret `RAILWAY_TOKEN` finnes; `railway` CLI 5.78 er innlogget.
- [x] `docker`, `uv`, `node`, `npm`, `python3`, `git` og `jq` er installert.
- [x] Playwright med Chromium og WebKit er installert.
- [x] Hemmeligheter ligger i Railway-variabler, ikke i repoet; ingen `.env` trengs lokalt.
- [x] Allowlist for Bash og skills ligger i `.claude/settings.local.json` (gitignorert, personlig).

## Må gjøres av deg før start

### 1. Tillatelser og push

- [ ] **Varig instruks om push, PR og merge.** Uten den spør Claude før hvert push (lagret preferanse). Skriv i goalen: «push, åpne PR, vent på grønn CI, merge, sett story til done».
- [ ] **Permission-modus som ikke spør.** `/auto-mode-setup` er kjørt. Merk at `autoMode.environment` i `~/.claude/settings.json` sier at push er en manuell handling; endre den linja hvis klassifisereren skal slippe push uten å spørre. `soft_deny` for `railway up` og `railway variables set` bør beholdes: deploy skjer i CI.
- [ ] **Rydd opp i det som ligger lokalt.** Epic 7-grenene (7.2, 7.3, 7.4) er stablet og ikke pushet. 7.1-«done»-commiten (`chore/story-7-1-done`) ligger bare lokalt. De to 8.x-worktrenene (`Your Gym-8.1`, `Your Gym-8.6`) har ikke-pushet arbeid. PR #72 (Impeccable) er åpen. Bestem rekkefølgen; 8.1 må merges først.
- [ ] **Lukk de andre terminalene og worktrenene.** Ellers kolliderer de om grener, porter (80, 8086, 8087) og maskinlast.
- [ ] **Merge hver story før neste starter**, så PR-ene ikke stables.

### 2. Bruksgrense og maskin

- [ ] **Regn med flere 5-timersvinduer.** Bruksgrensen ble nådd midt i 7.4. Kjør i etapper (Epic 7, deretter Epic 8), eller sørg for at `/goal` kan fortsette etter nullstilling.
- [ ] **Hold Macen våken og terminalen åpen**, f.eks. `caffeinate -dims`.
- [ ] **Docker Desktop:** nok minne og disk. Frontend-bildet bruker ca. 9 minutter å bygge ved høy last.
- [ ] **Én Playwright-kjøring om gangen:** full suite med `--workers=2`, og rerun feil seriellt (`--workers=1 --timeout=120000`) før noe kalles en regresjon. Ellers gir maskinlasten falske feil.
- [ ] **Isolert teststakk for kjøringen:** `docker compose -p reproute-e7 -f docker-compose.yml -f <override med proxy på 8087> up -d --build --wait`, og `BASE_URL=http://localhost:8087`. Override-filen ligger i scratchpad-mappa til økta; lag en ny ved en ny økt.

### 3. Beslutninger Claude ikke kan ta for deg

- [ ] **Regel for intent-hull.** `bmad-build` stopper ved åpne spørsmål og ved sjekkpunkt 1. Skriv i goalen om Claude skal velge det anbefalte alternativet, skrive det i spec og logge det, eller stoppe og spørre.
- [ ] **Retrospektivene** (`bmad-retrospective`) er interaktive. Skriv `-H` (headless) i goalen.
- [ ] **7.6 krever ny pikselkunst** (slurk-posituren). Avgjør om agenten tegner den, eller om den droppes.
- [ ] **Story 8.5:** besluttet 2026-12-14: ingen aldersgrense, region Vest-EU, alle fire behandlere (Supabase, Railway, OpenRouter, Resend) i notatet, ingen e-postadresse. GDPR-kontaktinfo er fortsatt åpen før ekte brukere (blokkerer ikke bygging).

### 4. API-nøkler og tjenester

Ingen er nødvendige for å bygge og teste; alt har deterministiske mocks.

- [ ] **`RESEND_API_KEY` og `MAIL_FROM`** (8.2): bare for ekte e-post i produksjon. Krever Resend-konto og verifisert avsender. Settes i Railway.
- [ ] **VAPID-nøkler** (7.5): bare for ekte push. `npx web-push generate-vapid-keys`; sett dem i Railway, med en offentlig variant til frontend.
- [ ] **`OPENROUTER_API_KEY` og evt. `AI_MODEL`:** valgfri. Den ekte AI-banen er aldri kjørt mot nettet.
- [ ] **GitHub-variabelen `APP_URL`** (8.6): finnes ikke ennå. CI-steget som sjekker `/api/health` etter deploy trenger den: `gh variable set APP_URL --body https://…`.
- [ ] **Railway cron-jobben** for ukehilsenen (7.5, hvert 15. minutt): må opprettes i Railway. Claude bygger endepunktet og testene.

### 5. Kan ikke automatiseres (ender som åpne punkter hos deg)

- [ ] **8.6:** Supabase-backup er på, en restore er prøvd i en scratch-database, og en oppetidsmonitor varsler deg. Du krysser av med dato og bevis i `docs/ops.md`.
- [ ] **Telefontest** av Buddy-fanen, Utseende, Rommet, Premium og det som kommer (19 pluss åpne linjer i `issues.md`).
- [ ] **Fagperson-gjennomgang** av How-To-animasjonene før lansering.
- [ ] **Lyd og vibrasjon** på en ekte enhet (7.4).
- [ ] **Produksjonssjekk** etter deploy: backend frisk, migreringer 0002/0003 kjørt, miljøvariabler satt.

## Før du skriver goalen

Skriv sluttbetingelsen presist, for eksempel: «Alle stories i Epic 7 og 8 er `done` i `sprint-status.yaml`, alle PR-er er merget med grønn CI, og begge retrospektivene er kjørt». Ta med at hver story skal gjøres av en egen underagent, at beslutninger du ville lagt merke til skal følge regelen fra punkt 3, og at Claude skal stoppe og rapportere når en blokker oppstår.
