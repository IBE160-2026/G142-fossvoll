# Story 1.8: Delte stasjoner og fremdrift i rommet (RepRoute)

## 2026-12-10 kl. 16:22 — jfossvoll

### Oppgave
Implementere specen for story 1.8 (som subagent i `bmad-build`). Rommet skal følge de loggede settene: hvilken øvelse hver tagg viser, taggens tilstand (ferdig/neste/senere), hvor NESTE står, «Øvelse n av N» og Edge chips. På en delt stasjon skal arket tilby «Bytt til <øvelse>».

### Plan
- Spec: [spec-1-8-shared-stations-and-room-progress.md](../../.docs/implementation-artifacts/spec-1-8-shared-stations-and-room-progress.md). Fiksing av sett (pip-dialog, endre og slette) er flyttet til story 1.8b.
- Rene regler i `rules/stations.ts` først, med enhetstester. Deretter rommet (tagger, NESTE, Edge chips) og så arket (Bytt til, gjenopptak på øvelsen til det nyeste settet, dokket panel når alt er ferdig). Til slutt e2e.

### Resultat
- **Regler** (`frontend/src/rules/stations.ts`): `exerciseDone`, `stationDone`, `nextExercise`, `exerciseState`, `stationState`, `notDoneCount`. I tillegg tar `sessionProgress(snapshot, sets)` og `stationCurrentExercise(station, sets, activeId?)` nå imot settene. En øvelse er ferdig når antall levende sett ≥ planlagte sett.
- **Rom:**
  - `RoomView` tar imot `sets` og `active`, og taggnavnet får tilstand per øvelse (", ferdig" / ", neste").
  - `StationTag` har `state`: en ferdig tagg er mint, med ✓ i merket.
  - NESTE står over Garderoben når alt er ferdig.
  - Edge chips teller bare øvelser som ikke er ferdige, og hopper over ferdige stasjoner. `stationPastEdge` har fått `eligible`.
- **Ark:**
  - `RomScreen` har `exerciseId` i det åpne arket og en ny `handleSwitch`.
  - `LoggingSheet` viser «Bytt til …»-knapper (som tekstlenke med ▶ og minst 44 px).
  - Når alt er ferdig sier toppfeltet «Alle øvelsene er ferdige». Det dokkede panelet viser «Garderobe» og «Gå til garderoben når du er ferdig».
- **Avvik fra specen:** NESTE over Garderoben ble helt skjult bak skiltet «GARDEROBE · FERDIG». Den henger nå under skiltet (skiltet måles) og tegnes bak Buddy. Avviket er beskrevet i specens Implementation Notes.
- **Tester:**
  - Ny `frontend/e2e/stations.spec.ts` med 9 tester. Den dekker matrisen, tastatur-AC-en (18 sett via tagger og Bytt til), axe på en ferdig tagg og 320 px.
  - Nye hjelpere i `e2e/room.ts`: `seedSets`, `openSessionId` og `EXERCISES_A`.
- **Verifisert:** lint, `tsc`, Vitest (261 tester) og Playwright mot ny Docker-stack (138 tester). Alt grønt. Jeg sjekket også skjermbilder ved 375, 812 × 375 og 1280.
- **Etter review:**
  - «Bytt til» beholder arkets nøkkel, mens skjemaet nøkles på øvelsen. Dermed glir ikke arket opp på nytt ved bytte.
  - `exercisesPastEdges` har fått parameteren `remainingPerStation`.
  - Nye tester: ", neste" for en annen øvelse på delt stasjon (e2e og enhetstest), ny ankomst etter bytte, «Delvis ferdig» med Buddy ved stativet, og at arket ikke monteres på nytt.
  - `stations.spec.ts` (10 tester) og enhetstestene for regler og layout er grønne.
- **Ustabil resume-test (`logging.spec.ts:341`):**
  - Rommet panorerte kameraet med CSS-overgangen på 0,3 s ved første plassering. Det skjedde allerede i 1.7 (målt mot baseline), men 1.8 endret timingen slik at testen målte midt i panoreringen.
  - `RoomView` slår nå av overgangen under første plassering, så kameraet kutter rett til Buddy.
  - Resultat: 200 av 201 gjentak var grønne; den ene feilen fra første kjøring ble ikke fanget.
- **Sluttsjekk (hovedøkta):**
  - lint, `tsc`, Vitest (263 tester) og hele Playwright-suiten (139 tester) mot ny Docker-stack. Alt grønt.
  - Resume-testen gikk 20 av 20 ganger.
- **Ustabil Edge chip-test (`rom.spec.ts:195`):** den feiler også på 1.7-baseline (4 av 40 kjøringer), så den ble ikke rettet i 1.8. Den er ført i `deferred-work.md`.
- **Review:** 18 funn.
  - 7 ble fikset: 5 nye eller utvidede tester og 2 små kodeendringer.
  - 11 ble avvist med begrunnelse. Hele triageloggen står i specen.
- **Status:**
  - Specen har status `done`.
  - `sprint-status.yaml`: `1-8-fix-a-set-and-use-shared-stations: review` og den nye `1-8b-fix-a-set: backlog`.
- **Commit:** `bec0013` *feat: shared stations and room progress (story 1.8)* på branchen `story/1-8-shared-stations`. Pushet, og PR er åpnet: [#15](https://github.com/IBE160-2026/G142-fossvoll/pull/15). Merget til `main` (`cc57222`) etter grønn CI. CI og deploy til Railway gikk også grønt på `main`.

### Åpne punkter
- Story 1.8b: rette et sett (pip-dialog med Endre og Slett, ekstra pips). Den ligger i `deferred-work.md` og i sprint-status.
- Gå gjennom teksten «Bytt til …» og tag-navnet «…, ferdig».
- Test på ekte iPhone: «Bytt til» ved Knebøystativet, tag-tilstandene og NESTE, og Buddy over NESTE-markøren i Garderoben i liggende modus. Sett 1.8 til done etter testen.
- En ferdig øvelse på en delt stasjon kan ikke åpnes igjen fra arket før Mini-map kommer i 1.9, fordi «Bytt til» bare viser øvelser som ikke er ferdige.
- Tekstgjennomgang: «Alle øvelsene er ferdige», «Garderobe» og «Gå til garderoben når du er ferdig» er flagget for copy review i specen.
- Ved 2× (liggende telefon) dekker Buddy deler av NESTE-markøren når han står i Garderoben. Det er bare pynt, men bør vurderes visuelt på ekte telefon.

## 2026-12-11 kl. 01:38 — jfossvoll

### Oppgave
Sett story 1.8 til done. Den var merget og deployet, men sto på `review` i påvente av telefontest.

### Plan
- Brukeren ba om å sette 1.8 til done etter forrige seksjon, der telefontesten var neste steg.
- Oppdaterte `sprint-status.yaml` og lukket telefontest-punktet i `issues.md`.

### Resultat
- `.docs/implementation-artifacts/sprint-status.yaml`: `1-8-fix-a-set-and-use-shared-stations: done`, `last_updated: 12-11-2026 01:38`.
- Specen (`spec-1-8-shared-stations-and-room-progress.md`) hadde allerede `status: 'done'`.
- Lukket i `issues.md`: «test 1.8 på ekte iPhone … sett 1.8 til done etter testen».
- Neste story er 1.9 (XP bar and Mini-map) eller 1.8b (rette et sett), med `bmad-build` i et nytt kontekstvindu.

### Åpne punkter
Ingen nye. 1.8b, tekstgjennomgangen og Mini-map-punktet for 1.9 står fortsatt åpne i `issues.md`.
