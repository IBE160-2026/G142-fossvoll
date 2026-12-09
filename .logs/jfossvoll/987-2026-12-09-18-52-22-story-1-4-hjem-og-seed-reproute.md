# Story 1.4: Seed-innhold og Hjem med Buddy og START ØKT

## 2026-12-09 kl. 18:52 — jfossvoll

### Oppgave
Bygge story 1.4 med `bmad-build`:
- reviewet bokmålsinnhold i `content/` (øvelser, utstyr, splitten Helkropp A/B og Buddy-replikker)
- planen seedes ved første oppstart
- en minimal Hjem med HUD, Buddy i rommet, en hilsen og START ØKT med «Neste: Helkropp A»

Story 1.4 tar også med to ting fra før: testen for ButtonPrimary under 360 px (fra story 1.2) og rotasjonstesten som story 4.2 viser til.

### Plan
- `bmad-help` pekte på story 1.4 som neste steg. Arbeidet ligger på grenen `story/1-4-seed-content-hjem`.
- Spec: [spec-1-4-seed-content-and-a-hjem-with-buddy-and-start-okt.md](../../.docs/implementation-artifacts/spec-1-4-seed-content-and-a-hjem-with-buddy-and-start-okt.md). Den bygger på den bufrede epic-1-konteksten og spec 1.3.
- Beslutninger fra brukeren:
  - Helkropp B er de samme seks øvelsene i ny rekkefølge, 3 sett hver.
  - Fram til story 1.5 sier Buddy «Treningsrommet bygges nå. Snart kan vi trene sammen!» når man trykker START ØKT.
  - Storyen ble ikke splittet, selv om specen er på om lag 3 000 tokens.
  - Subagenter er godkjent for implementasjon og review.
- Brukeren godkjente specen med disse agentbeslutningene:
  - rekkefølgen i Helkropp A
  - Buddy-replikkene
  - invitasjonen til Hjem-skjermen tar plassen til hilsenen i Speech box
  - kaldstart uten spinner
- Implementasjonen ble gjort av en subagent. Etterpå gikk tre reviewere gjennom diffen: blind-hunter, edge-case og verification-gap.

### Resultat
- Commit `ab6b707` på `story/1-4-seed-content-hjem`. Grenen er pushet, og PR #8 er åpnet: https://github.com/IBE160-2026/G142-fossvoll/pull/8
- PR #8 ble merget til `main` (merge-commit `7eb0e01`) etter grønn CI. CI-kjøringen på `main` og «Deploy to Railway» ble grønne, og produksjon serverer den nye Hjem (HTML-en har HUD, «Buddy, glad» og «Start økt»). Story 1.4 er satt til `done` på grenen `chore/story-1-4-done` (`238f55b`) etter deploy. Brukeren valgte å gjøre det uten telefontesten først.
- Innhold:
  - `content/{exercises,equipment,splits,buddy}.nb.json`
  - en typet loader `frontend/src/content/` med innholdstester
- Data:
  - Dexie v2 med `splits`, `workouts` og `events`
  - `ensureSeedPlan()` skriver Split, Workouts, `SplitChosen` og `activeSplitId` med outbox i én transaksjon
  - `appendEvent` og `usePlan`
- Rules: `rotation`, `level`, `sky`, `buddy-line` og `workout-name`, alle med Vitest.
- UI:
  - `XpBar` og `LevelBadge` i kit
  - `features/hjem` (Buddy, RoomScene, Hud og HjemView), med kunst hentet fra mockupene
  - HUD på «/» i `AppHeader`
- Rettet underveis:
  - Skulderpress var lagt inn som manualøvelse. Nå er den «stang» på Knebøystativet, så Helkropp A får 5 stasjoner i story 1.5, og en innholdstest sjekker dette.
  - En eldre feil: `updateUserSettings` ville ha slettet `activeSplitId` ved bytte av tidssone.
- Review: 25 funn.
  - 10 er rettet: test for overgangen fra invitasjon til hilsen på iPhone, testen for flaskefargen om natten, rekkefølgen i outboxen, at himmelen sjekkes ved `visibilitychange`, `Object.hasOwn` i `format`, erstatning av navn med funksjon, sortering på `occurredAt`, at `aria-valuenow` holdes innenfor grensene, kategoritester og loggmeldingen.
  - 1 er utsatt til `deferred-work.md` (sjekk av 200 % tekststørrelse).
  - 14 er avvist med begrunnelse i specens Review Triage Log.
- Verifisert: lint, `tsc`, Vitest (132 tester) og Playwright (80 tester) mot en ombygd Compose-stack.
- Sprintstatus: story 1.4 står som `review`.
- Lukket punkt fra 2026-12-08: testen for at ButtonPrimary faller tilbake til pixel-label under 360 px. Den er nå i `hjem.spec.ts` (20 px ved 320 og 375 px, 30 px ved 1280 px).

### Åpne punkter
- Test Hjem på telefonen (storyen står allerede som `done`): START ØKT og «Neste: Helkropp A» skal synes uten scrolling, Buddy skal puste og blunke, og himmelen skal skifte om kvelden og natten.
- Sjekk 200 % tekststørrelse (bare tekst, ikke zoom) på 320 px: HUD-raden og bildeteksten «Neste:» må ikke klippes (står i `deferred-work.md`).
- Story 1.5: bytt ut den midlertidige START ØKT-replikken (`buddy.room-coming-soon`) med selve rommet. Husk også at transaksjoner som kaller `appendEvent`, må ta med `deviceSettings`.
