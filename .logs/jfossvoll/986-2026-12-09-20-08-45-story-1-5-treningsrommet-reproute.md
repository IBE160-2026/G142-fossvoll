# Story 1.5: Start en økt og lag Treningsrommet

## 2026-12-09 kl. 23:09 — jfossvoll

### Oppgave
Bygge story 1.5 med `bmad-build`. START ØKT skal skrive `SessionStarted` med et fast øyeblikksbilde av neste Workout, eller gjenåpne den åpne økta, og åpne `/rom`. Der vises Treningsrommet: dør, 5 stasjoner med tagger, Buddy, NESTE, Garderobe, edge fade og Edge chip. Tilbake og Garderobe spør «Avslutte uten å logge noe?», og Avslutt skriver en `SessionFinished` med null sett.

### Plan
- Spec: [spec-1-5-start-a-session-and-generate-the-gym-room.md](../../.docs/implementation-artifacts/spec-1-5-start-a-session-and-generate-the-gym-room.md). Den bygger på epic-1-konteksten.
- Brukerens beslutninger (2026-12-09):
  - Art klippes ut av det godkjente Kanelhøst-bildet `gym-room`, og «Apparat» tegnes i samme palett.
  - Specen holdes samlet i én story selv om den er ca. 3 400 tokens.
  - Agentens beslutninger ble godkjent: Garderobe gir samme dialog, tagger bare fokuserer, Buddy sier ingenting ved inngang, room-coming-soon fjernes, og stale-regelen venter til 1.11.
- Arbeidsgang: subagenter (kartlegging, implementering og tre reviewere: blind hunter, edge case hunter og verification gap), deretter triage og patcher. Branch: `story/1-5-gym-room`.

### Resultat
- **Commit:** `dd09a8e` (feat: start a Session and generate the Gym Room). Den er pushet til `origin/story/1-5-gym-room`, og PR #10 er åpnet: https://github.com/IBE160-2026/G142-fossvoll/pull/10. CI var grønn, og PR #10 ble merget til `main` (merge-commit `d9145de`). Deploy til Railway fra `main` gikk grønt: alle fire jobbene lyktes. Røyktest i produksjon (https://proxy-production-9860eeb8.up.railway.app) ga 200 på `/`, `/rom` og `/api/health`, og `/rom` har tittelen «Treningsrommet – RepRoute».
- **Innhold:** romstrenger i `content/ui.nb.json`. `buddy.room-coming-soon` er fjernet.
- **rules:** `stations.ts`, `session.ts` (`openSession`, `toRotationHistory`) og `local-date.ts`, alle med Vitest.
- **data:** `session.ts` med `startOrResumeSession`, `finishZeroSetSession`, `useOpenSession` og `useSessionEvents`.
  - Avvik fra specen: Dexie v3/v4 gir `events` nøkkelen `[type+id]`, fordi start og slutt på samme økt deler id.
  - Migreringstesten viser at en v2-logg overlever flyttingen.
- **UI:** `src/features/rom/` (art, `RoomView`, `RomScreen`, `StationTag`, `room-layout` og mer) og `src/app/rom/page.tsx`. `/rom` er precachet.
- **Hjem:** START ØKT starter eller gjenopptar økta. «Neste» følger økthistorikken.
- **Review:** 31 funn.
  - 7 er patchet:
    - siden ble stående tom på `/rom` etter en mislykket avslutning
    - tom `<h1>` mens økta lastes
    - Tilbake før økta er lastet
  - 4 tester er lagt til:
    - «Neste: Helkropp B» etter en fullført økt med sett
    - mislykket start
    - `--buddy-frame`
    - art for hver sprite
  - 4 er utsatt til `deferred-work.md`. Resten er avvist med begrunnelse i Review Triage Log i specen.
- **Verifisert:** lint og tsc er rene, Vitest 178/178 og Playwright 92/92 mot en nybygd `docker compose`.
- Story 1.5 er satt til `done` i `sprint-status.yaml` etter deploy, på brukerens beskjed, via branchen `chore/story-1-5-done`. Den ble PR #11, som ble merget til `main` (`bc6f79b`) etter grønn CI. Telefontesten står fortsatt som åpent punkt.
- Punktet fra 1.4 om room-coming-soon og `deviceSettings` er løst.

### Åpne punkter
- Story 1.6: berøringsbrukere på 375 px når ikke stasjoner eller Garderobe utenfor skjermen før Edge chip og gåing finnes.
- Dokumenttittelen: Next sin route announcer leser den statiske «Treningsrommet – RepRoute» før arbeidsøktnavnet settes på klienten.
- Test Treningsrommet på en ekte telefon, også liggende (2×).
- Før Epic 6: rett arkitekturen. `SessionFinished.id` er lik Session-id (AR-14), mens serveren beholder «LWW winner per id». Synk må nøkles på (type, id), eller finish må få egen id.
- Mål START ØKT → rom mot 100 ms-budsjettet på en ekte telefon.
- Sjekk 200 % tekststørrelse (bare tekst) i rommet på 320 px: taggene ligger forskjøvet med fast 52 px.
- Test databaseoppgradering med to faner (gammel v2-fane åpen mens en ny fane oppgraderer til v4).
