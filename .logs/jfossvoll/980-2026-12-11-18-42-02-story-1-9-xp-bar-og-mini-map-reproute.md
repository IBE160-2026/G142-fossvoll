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
- Verifisert: lint, `tsc`, Vitest (304) og full Playwright (169) grønne mot nybygd Docker-stack. Ikke committet.

### Åpne punkter
- Test 1.9 på ekte iPhone (Mini-map-trykk, pop over Buddy, XP-bar i smal header, rad som brytes).
