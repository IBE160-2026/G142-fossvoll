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
