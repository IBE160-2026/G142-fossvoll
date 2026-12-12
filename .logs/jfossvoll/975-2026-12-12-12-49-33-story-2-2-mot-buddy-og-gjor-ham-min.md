# Story 2.2: Møt Buddy og gjør ham min

## 2026-12-12 kl. 12:49 — jfossvoll

### Oppgave
Bygge Story 2.2 med `bmad-build`: steg 2 «Møt Buddy» i onboarding, der brukeren velger Buddys utseende og skriver navnet sitt, slik at Buddy blir brukerens egen på Hjem, i Treningsrommet og på avslutningsskjermen.

### Plan
- Spec: [spec-2-2-meet-buddy-and-make-him-mine.md](../../.docs/implementation-artifacts/spec-2-2-meet-buddy-and-make-him-mine.md).
- Valg fra Jens: lite nytt pikselkunst-sett (overlegg + omfarging), kun Gutt/Jente.
- Utkast i `deviceSettings`, ett `BuddyLook`-skriv + navn ved NESTE.
- Implementert av subagent, gjennomgang av diffen inline (ingen review-subagenter).

### Resultat
- Commit 5f0abae på branch `story/2-2-meet-buddy-and-make-him-mine` (ikke pushet).
- Nytt: `rules/buddy-look.ts`, `data/buddy-look.ts` (Dexie v6, `buddyLook`), `UserSettings.name`, `composeBuddyFrames` med 7-rammers offsettabell, kit-`Swatch`, `StepBuddy`. `Buddy` bruker lagret utseende overalt; Hjem og avslutning sender navnet til Buddy-linjer.
- Sko: Korall (standard), Mynte, Gull (de to siste er implementørens valg).
- Verifisert: lint, `tsc`, Vitest 424, full Playwright (én flaky `rom.spec.ts` click-to-walk, 3 av 3 ved ny kjøring).
- Sprint-status 2-2 satt til `review`; spec `done`.

### Åpne punkter
- Visuell sjekk av ny Buddy-kunst (hår, øyne, bart, briller, sokker) i nettleser ved 6× og 3× (ført i deferred-work.md).
- 6×-forhåndsvisningen er ikke sticky; på korte telefoner scroller den ut av syne.
- `rom.spec.ts` click-to-walk feilet én gang i første fulle kjøring; ikke bekreftet som flaky på baseline.
- Ingen e2e besøker avslutningsskjermen med eget utseende.
- Docker-stacken står igjen i gang etter Playwright.
