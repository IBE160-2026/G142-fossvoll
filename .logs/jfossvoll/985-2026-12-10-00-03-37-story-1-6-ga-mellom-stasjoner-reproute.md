# Story 1.6: Gå med Buddy mellom stasjonene

## 2026-12-10 kl. 00:03 — jfossvoll

### Oppgave
Bygge story 1.6 med `bmad-build`. Buddy skal gå til en stasjon, taggen, Garderoben eller via Edge chip langs en tegnet sti, på maks 1,2 s. Kameraet skal følge ham, og på berøringsskjermer skal det være en styrespak. Punktet fra 1.5-loggen om at berøringsbrukere på 375 px ikke når stasjoner utenfor skjermen skulle løses her.

### Plan
- Spec: [spec-1-6-walk-buddy-between-stations.md](../../.docs/implementation-artifacts/spec-1-6-walk-buddy-between-stations.md). Den bygger på epic-1-konteksten og spec 1.5.
- Brukerens beslutninger (2026-12-09):
  - Styrespaken bruker et lite gulvbånd: Buddy kan gå opp til 8 art px opp fra stårekka og tilbake, og diagonaler beveger på begge akser.
  - Specen holdes samlet i én story selv om den er ca. 3 100 tokens.
  - Subagenter er tillatt gjennom hele bygget.
- Arbeidsgang: kartlegging av UX-dokumentene med en subagent, spec, implementering med en subagent, tre reviewere (blind hunter, edge case hunter og verification gap), triage og patcher. Branch: `story/1-6-walk-buddy`.

### Resultat
- **Commit:** `2798f76` (feat: walk Buddy between stations (story 1.6)), på `story/1-6-walk-buddy`. Den er pushet til `origin/story/1-6-walk-buddy`, og PR #12 er åpnet: https://github.com/IBE160-2026/G142-fossvoll/pull/12. CI var grønn, og PR #12 ble merget til `main` (merge-commit `3a76e4f`). Deploy til Railway fra `main` gikk grønt: alle fire jobbene lyktes. Røyktest i produksjon ga 200 på `/`, `/rom` og `/api/health`.
- **room-layout.ts:** rene hjelpere for ståplass, slot for x, gåtid, fotspor, 8-retnings snapping med dødsone, gulvbånd og nærmeste stasjon forbi kanten. Alle har Vitest.
- **Buddy:** nye gårammer `buddy-walk.tsx` (fra `a-walk0`/`a-walk1` i `app-pikselstua-1.html`), props for `pose` og `facing`, og speiling med `scaleX(-1)`.
- **Styrespak:** `Joystick.tsx`, `art/joystick.tsx` og `use-coarse-pointer.ts`. Den vises bare på berøringsskjermer under 1024 px, er `aria-hidden`, og bruker pointer capture.
- **RoomView:** gåsløyfe med `requestAnimationFrame` via refs, ny retning midt i en gåtur, kamera som følger Buddy, gåsti med blinkende hjørneklammer, trykkflater over stasjonene, trykkbar Edge chip, og `onArrive` med kroken `data-arrived` (0-basert stasjonsindeks). Ankomst i Garderoben åpner null-sett-dialogen.
- **Review:** 32 funn i triage-loggen (25 rader etter gruppering).
  - Patchet:
    - tap-to-walk døde for godt hvis styrespaken forsvant midt i et drag
    - kameraet ble ikke sentrert på nytt etter rotasjon
    - en tagg fokusert under gåing ble liggende utenfor skjermen
    - startmarg som klippet tagger på 320 px
    - flaky drag-test
    - samt flere manglende tester
  - Ett funn er utsatt til `deferred-work.md`: ingen WebKit/iPhone-testing av gåing. Resten er avvist med begrunnelse.
- **Verifisert:** lint og tsc er rene, Vitest 196/196 og Playwright 109/109 mot en nybygd `docker compose`.
- Story 1.6 er satt til `done` i `sprint-status.yaml` etter deploy, på brukerens beskjed, via branchen `chore/story-1-6-done`. Den ble PR #13, som ble merget til `main` (`f1153ee`) etter grønn CI. Telefontesten står fortsatt som åpent punkt.
- Løst fra 1.5: berøringsbrukere på 375 px når nå alle stasjoner og Garderoben (Edge chip, styrespak og kamera som følger Buddy).

### Åpne punkter
- Test gåing på ekte iPhone (Safari): tap-to-walk, Edge chip, styrespak-drag, og liggende modus med rotasjon midt i en økt.
- Story 1.7: Logging sheet skal kobles på `onArrive` i `RoomView` (stasjonsindeksen er 0-basert, mens taggmerket er 1-basert).
