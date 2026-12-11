# Story 1.9: XP-bar og Mini-map (RepRoute)

## 2026-12-11 kl. 18:42 — jfossvoll

### Oppgave
Implementere story 1.9 etter spec-en: XP-regler, XP-bar i romheaderen, «+15 XP»-pop over Buddy, og en Mini-map-rad der et trykk på en rute går Buddy til øvelsens stasjon og åpner arket for akkurat den øvelsen (også ferdige, også på delt stasjon).

### Plan
- Spec: [spec-1-9-xp-bar-and-mini-map.md](../../.docs/implementation-artifacts/spec-1-9-xp-bar-and-mini-map.md)
- Rene regler i `rules/xp.ts`, telling av opptjente sett (med tombstones) i `data/sets.ts`, `stationsInView` i `room-layout.ts`.
- Nye `MiniMap.tsx` og `XpPop.tsx`; `walkRequest`/`onViewChange`/`xpPop` gjennom `RomScreen` → `RoomView`.
- Ny e2e `xp-minimap.spec.ts`.

### Resultat
- `frontend/src/rules/xp.ts` (+ `xp.test.ts`): `FINISH_BONUS`, `xpTotal`, `xpFill`, `sessionXp` (320 / 270 / 350 / 125).
- `frontend/src/data/sets.ts` (+ test): `countEarnedSets` og `useEarnedSetCount` (tombstones teller; XP tas aldri tilbake).
- `frontend/src/features/rom/room-layout.ts` (+ test): `stationsInView` med samme senterregel som Edge chips.
- `frontend/src/features/rom/MiniMap.tsx`, `XpPop.tsx`, `rom.css`, `RoomView.tsx`, `RomScreen.tsx`; `content/ui.nb.json` (`xp.bar.valuetext.session`, `xp.label`, `xp.pop.amount`).
- Ny `frontend/e2e/xp-minimap.spec.ts` (16 tester) og hjelpere i `e2e/room.ts`.
- `logging.spec.ts`/`stations.spec.ts`: walk-hjelperne bruker nå Enter på fokusert tag i stedet for klikk, fordi Mini-map-raden gjør rommet 50 px lavere, og fremre rads tagger havner under arket på 375 × 812.
- Etter review: fokusert tag/Garderobe-knapp flytter det vertikale kameraet så kontrollen vises helt over arket (nullstilles ved gange eller nytt ark); Joystick-trykk som avbryter en gange varsler `onLeave`, så Mini-map-forespørselen slettes; `xp.label` fjernet til fordel for `hud.xp`; nye e2e-sjekker for begge.
- Review (bmad-build, tre lag): 16 funn. 1 intent_gap (skjulte tagger under arket), avgjort av Jens: kameraet følger fokus. 2 patcher (Joystick-trykk og `xp.label`). 13 avvist med begrunnelse i spec-ens Review Triage Log.
- Beslutninger i spec-en: opptjente sett teller med tombstones, XP-popen vises over Buddy, og spec-en beholdes i full størrelse.
- Verifisert etter patchene: lint, `tsc`, Vitest (304) og full Playwright (170) grønne mot nybygd Docker-stack.
- Committet som `8194cc5` på `story/1-9-xp-bar-and-mini-map`. Spec-en er satt til done, og sprint status for 1.9 er `review`. Pushet og åpnet som PR #18 (https://github.com/IBE160-2026/G142-fossvoll/pull/18). CI grønn, PR-en er merget til main (`8bf4906`) og deployet til Railway (CI-kjøring 48843540928, alle jobber grønne).

### Åpne punkter
- Test 1.9 på ekte iPhone (Mini-map-trykk, pop over Buddy, XP-bar i smal header, rad som brytes, kamera mot fokusert tag).
- Sett 1.9 til done i sprint status etter deploy og telefontest.
- Story 1.10: etter en sletting kan Finish-XP-en bli høyere enn 15 × antall levende sett (tombstones teller). Summen og settantallet på kortet må tåle det.

## 2026-12-11 kl. 19:37 — jfossvoll

### Oppgave
Etter telefontesten likte Jens formatet, men ville ha numre på Mini-map-rutene, så det er lettere å se hvilken øvelse et trykk går til.

### Plan
- Vis øvelsens nummer i økta under hver rute, inne i det 44 px store trykkfeltet. Det er samme nummer som på stasjonstaggen.
- Behold ✓ og ▼, slik at tilstanden ikke bare vises med farge, og raden blir ikke høyere.

### Resultat
- `MiniMap.tsx`: et nytt `.mini-map-number` under ruta. `rom.css`: rute og nummer er stablet midt i trykkfeltet (Verdana 11 px, `on-bar`, tabulære tall).
- `e2e/xp-minimap.spec.ts`: sjekker at rutene viser 1–6.
- Skjermbildet ved 375 px viser numrene under rutene, med ✓ og ▼ på plass.
- Verifisert: lint, `tsc`, Vitest (304) og full Playwright (170) er grønne. Committet som `c0a1b94` på `fix/mini-map-numbers`. PR #19 (https://github.com/IBE160-2026/G142-fossvoll/pull/19) har grønn CI, er merget til main (`b4f3b9d`) og deployet til Railway.

### Åpne punkter
- Test numrene på ekte iPhone etter deploy, og sett 1.9 til done i sprint status.

## 2026-12-11 kl. 20:17 — jfossvoll

### Oppgave
Jens testet Mini-map-numrene på telefon og ba om å sette story 1.9 til done.

### Plan
- Sett 1.9 til done i sprint-status.yaml.

### Resultat
- `.docs/implementation-artifacts/sprint-status.yaml`: `1-9-xp-bar-and-mini-map: done` (commit `72f3cff`, lokalt på main).
- Telefontesten av 1.9 og numrene er godkjent av Jens.

### Åpne punkter
- Ingen nye. Neste story er 1.10 (Finish at the Garderobe), med notatet om at tombstones teller i XP.
