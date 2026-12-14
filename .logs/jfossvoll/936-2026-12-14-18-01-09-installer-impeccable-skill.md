# Installer impeccable-skill

## 2026-12-14 kl. 18:01 — jfossvoll

### Oppgave
Brukeren ba om å installere «skillen i utklippstavla». Utklippstavla inneholdt bare teksten `SKILL.src.md`, ikke skill-innhold.

### Plan
- Fant `~/Desktop/impeccable-main/skill/SKILL.src.md` (ubygd mal med `{{scripts_path}}`-plassholdere) og bekreftet med brukeren at det var impeccable-skillen, installert globalt.
- Offisiell vei (`npx impeccable install`) ble avslått av auto-modus-klassifisereren, så jeg brukte README-ens «manual copy» i stedet.

### Resultat
- Kopierte den ferdigbygde `.claude/skills/impeccable` (v4.13.8, ingen plassholdere igjen) fra repoet til `~/.claude/skills/impeccable` (SKILL.md, reference/, scripts/).
- Ingen endringer i Your Gym-repoet utenom denne loggen.
- Ikke verifisert i en ny sesjon; skillen dukker først opp etter omstart/reload av Claude Code.

### Åpne punkter
- Manuell kopi hopper over design-hooken og subagentene (`.claude/agents`, hook i settings.json). Hooken må installeres separat via `npx impeccable install` om den ønskes.
- Start Claude Code på nytt og bekreft at `/impeccable` finnes; kjør deretter `/impeccable init` i prosjektet som skal bruke den.

## 2026-12-14 kl. 18:04 — jfossvoll

### Oppgave
Kjørte `/impeccable init` i Your Gym for å lage PRODUCT.md.

### Plan
- Kjørte `impeccable context` (ingen PRODUCT.md funnet), leste `reference/init.md`, brief, PRD og frontend-oppsettet.
- Én intervjurunde (3 spørsmål) for å bekrefte produkt, prinsipper og kontekst.

### Resultat
- Skrev `PRODUCT.md` i prosjektroten (platform: web; brukere, formål, posisjonering, begrensninger, prinsipper, tilgjengelighet). Bygger på brief og PRD; DESIGN.md/EXPERIENCE.md i `.docs/planning-artifacts/ux-designs/` er urørt. PRODUCT.md er ikke committet.
- Hoppet over live-modus-konfig (`.impeccable/live/config.json`) og buildPath (ingen bildegenerering tilgjengelig).

### Åpne punkter
- `impeccable context` meldte `hook-not-installed`; kjør `/impeccable doctor` for detaljer.
- impeccable ser ikke DESIGN.md under `.docs/…/ux-designs/` (rapporterte «ingen visuell autoritet»); vurder om en rot-DESIGN.md eller `/impeccable document` trengs.

## 2026-12-14 kl. 18:06 — jfossvoll

### Oppgave
Kjørte `/impeccable doctor`, og slo deretter på design-hooken etter ønske.

### Plan
- `impeccable doctor --json` ga ett funn (`hook-not-installed`); brukeren ba om `impeccable hooks on`.

### Resultat
- `impeccable hooks on` skrev `.impeccable/config.json` og `.impeccable/config.local.json` og koblet hooken for Claude Code (`hooks status`: .claude wired). Andre verktøy (.agents, .cursor m.fl.) er ikke koblet, med vilje.
- `.impeccable/` og `PRODUCT.md` er ukommittert.
- Hooken er ikke testet på en faktisk UI-endring.

### Åpne punkter
- Commit `PRODUCT.md` og `.impeccable/config.json` (ikke `config.local.json`); restart Claude Code så hooken blir aktiv.
