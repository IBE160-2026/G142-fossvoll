---
title: 'Story 7.3: Premium as a mock-up'
type: 'feature'
created: '2026-12-14'
status: 'in-review'
route: 'dispatch'
baseline_commit: '17b8c4ed1ea25a48c53cec36a8b431750f553b75'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-7-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buddy → Premium is a "Kommer snart." placeholder, and Utseende and Rommet show nothing Premium, so the User cannot see what Premium will offer.

**Approach:** A non-functional Premium view (a Premium card with three rows and a PREMIUM tag) plus Premium Swatches in Rommet (patterned walls and floors, furniture Sofa, Stol, TV) and Utseende (clothes). Each carries the PREMIUM tag and "– Premium" in its name, opens the Premium view and applies nothing. Any action in the Premium view shows a Speech box "Premium kommer senere. Dette er bare en smakebit." (FR-22, UX-DR39).

## Boundaries & Constraints

**Always:**
- The Premium card (mustard-light, ink) lists AI-bygde økter, Klær til Buddy, and Møbler og mønstre til rommet (sofa, stol, TV), has the PREMIUM tag (`notice-light`, ink outline, ink `pixel-label`, 7.78:1) and one secondary button; its tap shows the Speech box. Nothing can be bought, saved or sent.
- Premium Swatches are never selected, write nothing (no `RoomColors`/`BuddyLook` write, no outbox entry) and never change the preview. Names: "Vegg: Tapet – Premium" (group and option, then "– Premium"). Hit area stays >= 44 px; the tag is decorative (the name carries "Premium").
- Strings bokmål in `content/ui.nb.json`; `/buddy/premium` keeps its own `<h1>`, title and precache.

**Never:**
- Pattern, furniture or clothes art, a purchase flow, a server change, or a changed free Swatch.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open Premium | Buddy → Premium | h1, Premium card with three rows and tag, no Speech box yet | N/A |
| Card action | tap the button | Speech box with the Premium line, announced; repeat tap keeps it | N/A |
| Premium Swatch | tap "Gulv: Fliser – Premium" in Rommet | Goes to `/buddy/premium`; saved room and outbox unchanged | N/A |
| Clothes | tap "Klær: Caps – Premium" in Utseende | Same; saved look unchanged | N/A |
| Free Swatches | any non-Premium one | Behave as before | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/features/kit/Swatch.tsx` + `kit.css` -- add a `premium` prop (tag, "– Premium" name, wider/taller box); new `kit/PremiumTag.tsx` shared with the card.
- `src/features/buddy/RommetView.tsx` -- `group()` appends the Premium patterns to Vegg and Gulv; new Møbler group (Sofa, Stol, TV). Reuse `SwatchGroup`.
- `src/features/buddy/UtseendeView.tsx` -- Klær group after `LookPicker`. Do not touch `LookPicker` (onboarding shares it).
- New `src/features/buddy/PremiumView.tsx`, `premium-items.ts` (ids per group); `src/app/(tabs)/buddy/premium/page.tsx` renders it. Reuse `SpeechBox`, `ButtonSecondary`, `useStatus`.
- `content/ui.nb.json` -- strings; `buddy.coming-soon` stays only if still used.
- `e2e/utseende.spec.ts` (placeholder assert), `e2e/rommet.spec.ts`, new `e2e/premium.spec.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `Swatch.tsx`, `kit.css`, `PremiumTag.tsx`, content strings
- [x] `PremiumView.tsx`, `premium-items.ts`, premium page
- [x] `RommetView.tsx`, `UtseendeView.tsx` Premium Swatches
- [x] `e2e/premium.spec.ts` (view, Speech box, Swatch to view with no record or outbox change, 320 px, axe); update `utseende.spec.ts`

**Acceptance Criteria:**
- Given Buddy → Premium, then I see the Premium card with three rows and the PREMIUM tag.
- Given a Premium Swatch in Rommet or Utseende, then it shows the tag, its name ends "– Premium", tapping opens the Premium view and nothing is saved.
- Given any action in the Premium view, then the Speech box shows the Premium line.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Decision: the "Premium card" is the card in the Premium view (DESIGN.md Premium card); the Buddy tab keeps its four Menu rows (7.1 asserts them). Wall/floor patterns are named Tapet and Striper (walls), Fliser and Parkett (floors); clothes Caps, T-skjorte, Hettegenser.

- Premium Swatches are text Swatches (the item's word) with the tag in the corner; they are `router.push("/buddy/premium")` buttons, so the saved room and look and the outbox are untouched. The Speech box shows only after the card's button ("Prøv Premium"); arriving from a Swatch shows the view without it.
- The Swatch tag's label is CSS generated content (`::before` from `data-label`), so the Swatch's visible text ("Caps") stays inside its accessible name ("Klær: Caps – Premium"); axe's label-content-name-mismatch fails otherwise. It is 14 px in a Swatch (the card keeps the 20 px token).
- `buddy.coming-soon` removed (unused). Free-Swatch counts in `rommet.spec.ts` now include the two Premium patterns per group. Not done: no art for patterns, furniture or clothes (by design); no phone test.

## Spec Change Log

## Review Triage Log

Pass 1: inline self-review of the diff (no review subagents, per Jens's standing choice).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | axe | Visible tag text broke label-content-name-mismatch on Premium Swatches | medium | Failed at 320 px on Utseende and Rommet | fixed: generated-content label |
| 2 | self | A Premium tap could write a record | false | `PremiumSwatches` only navigates; e2e compares IndexedDB (rows and outbox) before and after | reject |
| 3 | e2e | The Speech line also sits in the status region, so a text locator double-matches | low | Test failed on count | fixed: scope to the box |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `BASE_URL=http://localhost:8087 npx playwright test --project=chromium` -- expected: all specs pass
