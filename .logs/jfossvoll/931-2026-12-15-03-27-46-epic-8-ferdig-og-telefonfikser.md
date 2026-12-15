# Epic 8 ferdig og telefonfikser

## 2026-12-15 kl. 03:27 — jfossvoll

### Oppgave
Etter at Epic 7 var merget: rette det telefontesten fant (lyd og vibrasjon virket ikke, Styrespak-valget var dårligere enn flytende på begge sider), og gjøre Epic 8 ferdig med underagenter og retrospektiv. Fremgangsmåten for Epic 8 var overlatt til meg.

### Plan
- Fiksene på en egen gren `fix/joystick-both-sides-and-sound` fra `main`.
- Epic 8: 8.1, 8.6 og 8.2-WIP lå som lokale grener i to worktrees. Samle dem på toppen av fiksene i én stablet kjede, omnummerere migrasjonen, og la så én agent bygge hver av 8.2 (ferdigstilling), 8.3, 8.4 og 8.5, etter hverandre, med målrettet verifisering per story og én full Playwright-kjøring på slutten. Så retrospektiv.
- Alt lokalt; ingen push uten ditt svar.

### Resultat
- Fiksene: `25ed1e6` (Styrespak fjernet, Joysticken starter på begge sider), `47b2996` (lydvolum 0,12 til 0,35, iPhone `audioSession`, stille buffer, «interrupted»-tilstand, skjult `<input switch>` som haptisk reserve på iPhone, lydløs-hint), `c5e3d77` og `37d5c33` (vibrasjon 60 ms for et sett og 100-70-100 for avslutning, iPhone-tikk i serier, testene fulgt etter). Lyd ble bekreftet virkende av deg; vibrasjonen ble gjort sterkere etter tilbakemeldingen og er ikke testet på nytt.
- Kjeden: `fix/...` → `epic8/8-1` → `epic8/8-6` → `epic8/8-2` → `epic8/8-3` → `epic8/8-4` → `epic8/8-5` → `docs/epic-8-retro` (`a0571d6`). Samlingen krevde konfliktløsning i config, main.py, pyproject, deploy.md, sprint-status, deferred-work og issues; `0004_password_resets` ble `0005` (`down_revision = "0004_push"`) og en test sikrer ett alembic-hode.
- 8.2 `719522d`, 8.3 `e30dda5`, 8.4 `19b358c`, 8.5 `8065977`, aksel-rettelse `cfce2e8`, retro `a0571d6` (`epic-8-retro-2026-12-15.md`, verdikt `rejected` bare fordi 8.1-8.5 ikke er merget og 8.6 venter på dine drifts-sjekker; 15 action items `epic-8-retro-item-46` til `-60`).
- Verifisering: pytest 229, Vitest 1127, full Chromium-kjøring på kjeden 463 bestått og 2 feilet; de to var testfeil (personvernlenken halvt synlig nederst i et langt skjermbilde, aksel target-size) og ble rettet, begge spesifikasjonene passerte etterpå. WebKit kjøres i CI.
- Funn av agentene: `/api/*` er nå bare nettverk i service workeren (Serwist cachet alle GET `/api/*`, også eksport og synk); `/personvern` er egen side utenfor onboarding-sperren; tittelovervåkingen i onboarding overskrev neste sides tittel (`releaseDocumentTitle()`).

### Åpne punkter
- Epic 8-kjeden og lydfiksene er ikke pushet; push-form og rekkefølge venter på ditt svar (8.6 sist, fordi CI-steget feiler til `APP_URL` er satt).
- Telefontest: vibrasjonen på nytt, hele Epic 8 (glemt passord, nedlasting, sletting, personvernnotat).
- Gamle API-cache-oppføringer i telefoner som har kjørt Epic 6/7-bygget fjernes ikke av service-worker-fiksen (retro-item 51).
- Etter sletting av konto har en ferdig onboardet telefon ingen «Lag konto»; bare «Logg inn» (retro-item 52).
- Sletting og eksport er ikke testet mot Postgres (retro-item 53); `docs/ops.md` mangler at slettede kontoer må slettes på nytt etter en restore (retro-item 54).
- `epics.md` Story 8.5 er utdatert mot dine beslutninger (retro-item 55).
- Før ekte brukere: barn under 13 og samtykke, GDPR-kontakt, Supabase i West EU og Railway i EU West, backup-oppbevaring, jurist-lesing av `personvern.*`.
