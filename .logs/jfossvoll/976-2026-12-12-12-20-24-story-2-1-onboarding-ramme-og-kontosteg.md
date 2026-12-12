# Story 2.1: Onboarding-ramme og kontosteg

## 2026-12-12 kl. 12:20 — jfossvoll

### Oppgave
Bygge Story 2.1 (`bmad-build 2.1`): full-skjerm onboarding med «Steg n av 6», Tilbake, fokus og tittel per steg, fortsett der man slapp, og Steg 1 Konto (e-post lagret lokalt). Nye installasjoner skal ikke lenger få seed-planen ved oppstart.

### Plan
- Spec: [spec-2-1-onboarding-frame-and-account-step.md](../../.docs/implementation-artifacts/spec-2-1-onboarding-frame-and-account-step.md), epic-kontekst i `epic-2-context.md` (nykompilert).
- Avgjort med Jens: steg 2–6 er midlertidige plassholdere (valg A); steg 6 seeder planen og fullfører onboarding. Full spec beholdt (ca. 2100 tokens).
- Implementert direkte i økten (ingen subagenter), egen gren `story/2-1-onboarding-frame-and-account-step`.

### Resultat
- Commit `3b77e91` på grenen (ikke pushet). Sprint-status: 2.1 `review`, epic-2 `in-progress`.
- Ny: `/onboarding`, `OnboardingView`/`StepAccount`/`StepPlaceholder`/`OnboardingGate`, `data/onboarding.ts` (tilstand i `deviceSettings`, ikke outbox; `activeSplitId` satt = ferdig onboardet), `rules/email.ts`, kit-komponenten `TextField`, Buddy-linje `account-pending`, `useDocumentTitle`.
- `AppStart` seeder ikke lenger planen. e2e: `e2e/fixtures.ts` onboarder nye installasjoner via UI i alle eksisterende specs; ny `onboarding.spec.ts` (12 tester).
- Verifisert: lint, tsc, Vitest 373, Playwright 200 grønne. Tre kjente ustabile tester (Edge chip, Joystick, hold-repeat) feilet av og til under `--workers=4`, grønne ved omkjøring.
- Review: kun inline selvreview (ingen review-subagenter), se Review Triage Log i spec.

### Åpne punkter
- Steg 2–6 er plassholdere: Stories 2.2–2.6 erstatter dem én for én, og 2.6 fjerner den midlertidige seedingen (`completeOnboardingInterim`).
- Branch `story/2-1-…` må pushes, få PR og merges; deretter sprint-status `review` → `done`.
- Passordfelt finnes ikke i Steg 1 (bevisst: passord spørres om ved gjenoppkobling i Epic 6).
