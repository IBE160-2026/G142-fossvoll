# Structure Review: PRD RepRoute

- **Lens:** structure (bmad-review)
- **Content:** `prd.md` (docs, requirements document), 6,065 words before review
- **Style guide:** Microsoft Writing Style Guide
- **Reader type:** humans (PM, UX, architecture), with LLM agents downstream
- **Date:** 2026-12-04

**Purpose read:** This document exists to help the PM, UX designer and architect build the RepRoute IBE160 prototype the same way, by giving them one stable, testable list of capabilities and rules (FR/NFR/SM IDs) that the UX spines and architecture can cite.

**Structure model:** Strategic/Context (Pyramid). The document fits well: vision and users first, glossary before use, features grouped by area, then scope, metrics, open questions and assumptions. Its main departures from the model are that the NFRs sit away from the other requirements, and some long bullets and glossary entries are hard to scan or repeat rules owned elsewhere.

**Constraints for this run:** Content is sacrosanct. FR, UJ, SM, NFR and Open Question IDs are fixed. Section numbers §0–§9 stay because `EXPERIENCE.md` cites "PRD §6.2", "PRD §8 Q1" and "PRD §8 Q8".

## Findings

| # | Pass | Original Text | Revised Text | Changes |
| - | ---- | ------------- | ------------ | ------- |
| S-1 | structure | "Cross-Cutting Requirements" (unnumbered H2 between §7 Success Metrics and §8 Open Questions, 186 words) | MOVE to directly after §4 Features, before §5. Keep it unnumbered and rename to "Cross-Cutting Requirements (NFRs)". In §9, move NFR-1/NFR-2 into document order. | The NFRs are buried after the metrics, and SM-7/SM-9 cite NFR-1 before it is defined. Grouping FRs and NFRs together fits the pyramid model. It stays unnumbered because renumbering §5–§9 would break the spine's "PRD §6.2/§8" references. (±0 words; +1 for "(NFRs)") |
| S-2 | structure | §2.3 UJ-1 **Path**: one ~150-word bullet chained with "→" | CONDENSE (split) into a numbered list of 9 steps. Split **Edge cases** (3 cases in one sentence run) into 3 sub-bullets. | UJ-1 is the main journey that most FRs realize. As one block, its order and individual steps are hard to scan or cite. Same words, plus a few subjects ("He"). (+6 words) |
| S-3 | structure | §3 Glossary: rules repeated from FRs. Gym Room "Wider than the screen when needed; the view follows Buddy." Machine Station "Shows the current or next Exercise name." XP / Level "One Level per finished Session with at least one logged Set. Never goes down. Free." Dashboard contents list. | CONDENSE: keep the definitions, remove rules already stated in full by their owning FR, and point to the owner ("layout rules in FR-12", "(FR-12)", "Rules in FR-26.", "contents in FR-18"). | This is true redundancy: each rule appears almost word for word in FR-12, FR-26/FR-22 and FR-18. Two copies can drift apart, as the earlier rubric found for Mood. (~−35 words) |
| S-4 | structure | FR-14 **Stale Session** bullet (~70 words, 4 rules in one bullet) | CONDENSE (split): keep the lead rule, then 3 sub-bullets in time order (within 4 h → after 4 h on next open → zero-Set case). | A dense state rule is easier to test when each branch is its own line. (+1 word, "After that,") |
| S-5 | structure | FR-21: `[NOTE FOR PM]` sits in the middle of a testable consequence bullet | MOVE to a **Notes:** line after the consequences, as FR-11 does. | Keeps the testable consequences separate from open PM items, so every FR follows the same pattern. (±0) |
| S-6 | structure | FR-8 last consequence: two rules in one bullet (always-produced options by rules `[ASSUMPTION]`; AI optional, role decided in architecture) | CONDENSE (split) into two bullets. The `[ASSUMPTION]` tag stays with its clause. | Makes it clear which part is the assumption and which is the AI deferral. (±0) |
| S-7 | structure | FR-16 **Notes:** two unrelated notes in one line (default scale open; list view kept possible) | CONDENSE (split) into two bullets. | One topic per line. (±0) |
| S-8 | structure | §4.10 Description: "The home screen." | CONDENSE (retitle): "The home screen, Buddy's Mood and the Progress view." | The description covered only FR-18, but the section also holds FR-19 and FR-20. (+6 words) |
| S-9 | structure | Feature sections §4.4, §4.7, §4.9, §4.11, §4.12, §4.13, §4.14 have no **Description** or "Realizes UJ-n" line, but the other sections do | QUESTION: add a one-line description and UJ link, or accept the gap for single-FR sections. | The reference schema is inconsistent. Fixing it means writing new descriptions and traceability claims. **Skipped (content).** |
| S-10 | structure | §2.3 UJ fields: UJ-3, UJ-4 and UJ-5 leave out Entry state, Resolution and Edge case in different combinations | QUESTION: fill in the fields or mark them "n/a". | The schema is inconsistent, but fixing it adds journey content. **Skipped (content).** |
| S-11 | structure | §8 Q7 "The brief needs updating: …" | QUESTION: this is an action item, not an open question. It could go to a follow-ups list. | Moving it would renumber Q8–Q13, which the spines cite. **Skipped (content/IDs).** |
| S-12 | structure | SM-8 repeats the FR-26 XP examples (320 / 350 / 125 XP) | PRESERVE | The metric needs concrete fixture values to be run on its own. Removing the numbers would also remove a number from a metric. |
| S-13 | structure | Repeated local and global statements: FR-1 "Signing in … needs a connection" vs FR-21. FR-9 "Plan has no way to start a Session" vs FR-18. FR-1/FR-3/FR-16 Out of Scope vs §6.2. | PRESERVE | Each copy keeps its own FR testable on its own, and §6.2 is the single MVP boundary list. This is reinforcement, not true redundancy. |
| S-14 | structure | §5 Non-Goals repeats the no-shaming and no-medical-advice rules (FR-19, FR-23, NFR-4, NFR-6). §6.1 In Scope summarizes §4. | PRESERVE | §5 states the product thesis, and §6.1 is the scope boundary that readers check first. Both are summaries that help retention. |
| S-15 | structure | §0 note on FR-23…FR-28 being out of numeric order. §1 Vision (188 words). | PRESERVE | The ordering note stops readers from assuming FRs are missing. The vision is the headline in the pyramid model. |
| S-16 | structure | NFR-3 "Offline: See FR-21." | PRESERVE | A one-line pointer that keeps NFR-3 valid as an ID (EXPERIENCE.md cites it). |

## Summary

- **Recommendations:** 16 (8 to apply, 3 questions skipped as content, 5 preserve).
- **Estimated reduction if all are accepted:** about 20 words (about 0.3% of 6,065). This pass is about findability and one owner per rule, not length. No length target was given.
- **Comprehension trade-offs:** The S-3 glossary entries for XP / Level and Dashboard now point to the owning FR instead of restating it. A reader who uses only the glossary has to follow one link. That is accepted in return for having one source of truth.

## Applied

Word count: **6,065 → 6,049** (`wc -w`, −16).

**Applied (8):**

- **S-1:** Moved "Cross-Cutting Requirements" to between §4 and §5 and renamed it "Cross-Cutting Requirements (NFRs)". It stays unnumbered, so §0–§9 numbering and all "§n" references are unchanged. In §9, the NFR-1 and NFR-2 entries now come after §4.9 FR-17 and before §7, labeled "Cross-Cutting NFR-1/NFR-2".
- **S-2:** Split UJ-1 Path into 9 numbered steps (steps 5 and 6 of the original "→" chain are combined in step 5 because they describe one moment). Split UJ-1 Edge cases into 3 sub-bullets.
- **S-3:** Glossary entries Gym Room, Machine Station, XP / Level and Dashboard now point to FR-12, FR-26 and FR-18 instead of repeating their rules. I checked each removed rule against its owner: FR-12 (room width, view follows Buddy, station shows Exercise name), FR-26 (one Level per Session with ≥ 1 Set, never taken away), FR-22 Notes (XP and Progress stay free) and FR-18 (Dashboard contents). The Equipment, Session (zero-Set), Mood and Settings entries were kept as they are, because the glossary wording is broader than any single FR or is their only compact definition.
- **S-4:** Split the FR-14 Stale Session bullet into a lead rule and 3 sub-bullets in time order.
- **S-5:** Moved the FR-21 `[NOTE FOR PM]` to its own **Notes:** line.
- **S-6:** Split the last FR-8 consequence into two bullets. `[ASSUMPTION]` stays on the rules clause.
- **S-7:** Split the FR-16 Notes into two bullets.
- **S-8:** Changed the §4.10 description to name all three FRs in the section.

**Skipped (3):** S-9, S-10 and S-11 were skipped (content). Each needs new descriptions or journey fields, or would renumber Open Questions.

**Preserved (5):** S-12 to S-16, for the reasons in the table.

**Invariants checked after editing:** YAML frontmatter unchanged (status: draft). 28 FR headings, 8 NFRs, 11 SM entries and 13 Open Questions (Q3 and Q8 still "Resolved"). 12 `ASSUMPTION` and 3 `NOTE FOR PM` occurrences, the same as before. Every inline `[ASSUMPTION]` is still listed in §9. FR-23 to FR-28 are still in their feature sections. A word-level diff shows only connectives, pointers and punctuation changed. No requirement, number or decision changed.
