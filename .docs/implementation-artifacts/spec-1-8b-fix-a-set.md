---
title: 'Story 1.8b: Fix a Set'
type: 'feature'
created: '2026-12-11'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'c2b30469ea886446a48fe7b3657084e6cfd30a28'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A mistyped Set cannot be fixed. The pips on the Logging sheet are read-only, they never name the Set's values, and Sets past the plan get no pip ("Sett 4 av 3" with three pips).

**Approach:** Make each done pip a button that opens the Choice dialog "Avbryt · Endre sett · Slett sett". Endre saves new kg/reps through the Set repository (LWW `updatedAt`); Slett confirms in place and writes a tombstone (`deletedAt`). Pips name their Set, and logged Sets past the plan get their own pips (FR-15, AR-9).

## Boundaries & Constraints

**Always:**
- **Pips.** One per planned Set, plus one per logged Set past the plan: count = max(planned, logged). Pip n stands for the n-th live Set of this Exercise in this Session, oldest first by id.
- **Pip states.** done (✓, logged), now (▶, the next planned Set, only while logged < planned), todo (empty). Names: "Sett 2, 60 kilo, 8 reps, logget" / "Sett 3, nå" / "Sett 4". Decimal comma.
- **Done pip = button.** Hit area ≥ 44 px, named as above. now/todo pips are not interactive.
- **Choice dialog** (existing `ChoiceDialog`): question "Hva vil du gjøre med settet?", options Avbryt (first, ▶, initial focus) · Endre sett · Slett sett. Esc or an outside tap = Avbryt. Content is replaced in place, never a second dialog.
  - **Slett sett** → "Slette settet?" [Behold] [Slett]. Behold closes it. Slett tombstones the Set.
  - **Endre sett** → the dialog content is replaced in place by "Endre sett n", kg and reps Steppers (the sheet's, prefilled with that Set, same steps and validation) and [Avbryt] [Lagre], Avbryt first.
- **Repository.** New `editSet(id, values)` and `deleteSet(id)` in `src/data/sets.ts`. Each writes the Set and its outbox entry in one `rw` transaction, stamps `updatedAt` (`stampEditable`) and `deviceId`, and resolves only after the commit. Both reject a missing or already-deleted Set, and `editSet` rejects invalid values. An unchanged edit writes nothing.
- **Afterwards.** Everything that is derived updates live from the Sets: pips, "Sett n av N", tag state, NESTE and the header. A deleted Set can make a done Exercise not-done again.
- **Feedback.** One status message per edit or delete ("Sett 2 endret, 62,5 kilo, 8 reps." / "Sett 2 slettet."). No XP pop, no Buddy reaction. After an edit, focus returns to the pip. After a delete, focus goes to the sheet title.
- Strings live in `content/`. No Dexie outside `src/data`, no React in `src/rules`.

**Never:**
- Editing Sets from history / Økt-detalj, and the "endret" marker (Epic 4).
- XP bar behaviour after a delete (1.9). The finish, and Sets of a finished Session (1.10).
- Hard deletes. Undo. Changing which Exercise a Set belongs to.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Name pips | Benkpress 60 × 8 logged, plan 3 | "Sett 1, 60 kilo, 8 reps, logget", "Sett 2, nå", "Sett 3" | N/A |
| Cancel | tap pip 1, then Esc | dialog closes, nothing written, focus on pip 1 | N/A |
| Edit | pip 1 → Endre, 62,5 × 8, save | Set keeps its id and `loggedAt`, new values, later `updatedAt`, one outbox entry; pip 1 "62,5 kilo"; status message | N/A |
| Edit invalid | reps 0 | "Sjekk tallet", nothing written, dialog stays open | focus on the bad field |
| Delete | pip 2 of 3 logged → Slett sett → Slett | `deletedAt` set, row kept; pips "logget, logget, nå"; "Sett 3 av 3" | N/A |
| Delete kept | … → Behold | nothing written | N/A |
| Undone | Benkpress 3 of 3 done, delete one | bench tag not done; NESTE back on the bench | N/A |
| Over plan | 4 Sets, plan 3 | 4 done pips, no now pip; "Sett 5 av 3" | N/A |
| Write fails | Dexie throws | dialog closes; Buddy's save-failed line in the status region; nothing changed | no retry loop |

**Decisions (human, 2026-12-11):**
- **Edit in the dialog:** Endre sett replaces the dialog content in place with kg/reps Steppers and [Avbryt] [Lagre]. The sheet and LOGG SETT stay untouched while editing.
- **Size:** keep the full spec (about 2,000–2,400 tokens). Pips, the dialog and the repository writes depend on each other.

</frozen-after-approval>

## Code Map

All paths are under `frontend/` unless noted.

- `src/data/records.ts` `writeEditable` -- keeps `prev.deletedAt`. Add an optional `deletedAt` option (or a tombstone flag) so `deleteSet` can reuse it. Do not change behaviour for existing callers.
- `src/data/sets.ts` -- add `editSet`/`deleteSet` beside `logSet`, with `table: db.sets, type: "Set"`. Reuse `validKg`/`validReps`. `listSessionSets` already drops tombstones, so the live queries update on their own.
- `src/data/sets.test.ts` -- the repository cases: edit, unchanged edit, invalid, delete, missing/deleted id, outbox entries, `updatedAt` strictly increasing. Follow the existing `test-db.ts` pattern.
- `src/rules/logging.ts` -- new pure `setPips(planned, sets, exerciseId)` → `{ n, state, set? }[]` per the pip rules. Unit-test it in `logging.test.ts`.
- `src/features/kit/ChoiceDialog.tsx` -- an optional `children` body between the question and the options. Its focus rules stay as they are.
- `src/features/logging/LoggingSheet.tsx`:
  - `SetPips` renders from `setPips`. A done pip is a `<button>` inside the `<li>`, named by `logging.pip.done`.
  - A new `SetActions` dialog component in the same folder holds the menu, delete-confirm and edit steps, and reuses `Stepper`, `validateSet`, `kgStepOf` and `formatDecimal`.
  - The sheet gets `onSetChanged(message)` (or reuses `announce` through the caller) for the status message.
- `src/features/logging/logging.css` -- `.set-pip` button reset and focus ring (reuse the kit focus style). Keep the 44 px hit area from the `--set-pip-hit` token.
- `src/features/rom/RomScreen.tsx` -- pass the status callback, and announce `SAVE_FAILED_LINE` on a failed write.
- `content/ui.nb.json`:
  - `logging.pip.done` → "Sett {n}, {kg} kilo, {reps} reps, logget".
  - New `logging.set.*` keys: question, cancel, edit, delete, delete-question, keep, delete-confirm, edit-title "Endre sett {n}", save "Lagre", status-edited, status-deleted. Reuse the wording of the `kit.dialog.*` strings.
- `e2e/logging.spec.ts` -- the pip-name assertions change (`:93`, `:167`, `:204`). The test ":295 over plan … no extra pips" is replaced by the extra-pip behaviour.
- `e2e/stations.spec.ts:140` -- the pip text assertion changes.

## Tasks & Acceptance

**Execution:**
- [x] `src/data/records.ts`, `src/data/sets.ts`, `sets.test.ts` -- `editSet`/`deleteSet` and their tests -- the only write path.
- [x] `src/rules/logging.ts`, `logging.test.ts` -- `setPips` and the matrix's pip rows.
- [x] `content/ui.nb.json` -- the strings; `content.test.ts` stays green.
- [x] `ChoiceDialog.tsx`, `LoggingSheet.tsx`, new `SetActions.tsx`, `logging.css`, `RomScreen.tsx` -- pip buttons, the dialog flow, focus, and the status message.
- [x] `e2e/logging.spec.ts`, new `e2e/fix-set.spec.ts` -- the matrix end to end (check `deletedAt`/`updatedAt` in IndexedDB), a keyboard-only edit and delete, axe with the dialog open, and no sideways scroll at 320 px with 5 pips.

**Acceptance Criteria:**
- Given 375 × 812 with Benkpress 60 × 8 logged, when John taps pip 1, Endre sett, sets 62,5 kg and saves, then the stored Set reads 62.5 and the pip is named "Sett 1, 62,5 kilo, 8 reps, logget".
- Given a keyboard only, when John deletes Set 2 through the dialog, then focus lands on the sheet title and the pips read logget, logget, nå.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- `writeEditable` got an optional `tombstone` flag: `deletedAt` = this write's `updatedAt`. Existing callers are unchanged.
- The kg/reps field state and the two Steppers moved from `SetForm` into `src/features/logging/SetFields.tsx` (`useSetFields`, `SetSteppers`), so the sheet and the edit step share the same steps, validation and "Sjekk tallet" rules.
- Focus after the dialog: `OpenSheet` sets a refocus target in the same commit that closes the dialog. Its effect runs after `ChoiceDialog`'s own invoker restore, so focus lands on the pip (cancel, edit, failure) or the title (delete), even where a click does not focus the pip button (WebKit).
- `e2e/stations.spec.ts:140` needed no change: that sheet has no done pips, so the names it asserts are the same.
- **Review patches:** an unchanged Lagre now closes as a cancel (no write, no announcement), the done-pip button has `aria-haspopup="dialog"`, and `fix-set.spec.ts` gained three tests: a double tap on Slett, a failed edit, and an unchanged Lagre.
- **Flaky tests, both pre-existing and deferred:**
  - The 1.6 Edge chip test (`rom.spec.ts:195`), already in `deferred-work.md`.
  - The 1.7 Joystick test "its first move collapses the sheet …" in `logging.spec.ts`. It failed once in a full run. A stress run at the baseline commit fails at the same rate (7/40 and 5/40 there, against 7/40 and 6/40 with this story), so it is logged in `deferred-work.md`.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | VG | The `busy` double-tap guard on Slett/Lagre has no test | low | Pre-verified gap: no e2e double-taps Slett or Lagre; a regression would announce "slettet" and then save-failed | patch (test) |
| 2 | VG | A failed Endre sett → Lagre is never tested end to end | low | Pre-verified gap: the only failure e2e goes through Slett | patch (test) |
| 3 | VG, BH, EC | An unchanged Lagre announces "Sett n endret, …" though nothing was written | low | `editSet` returns `prev` without a write, and `save` maps it to `edited`, so `closeActions` announces | patch (close as cancel) |
| 4 | EC, BH | The dialog keeps the Set snapshot taken at open; a change from another tab gives stale values and the generic save-failed line | low | Needs a second tab editing the same Set while the dialog is open; the repository rejects safely; the fix adds a re-targeting branch | reject |
| 5 | EC | Refocus to `[data-pip=n]` can miss when pip n is no longer a done button | low | Cancel, edit and failure leave pip n as the same done Set; only a concurrent change elsewhere moves it, and the effect then does nothing | reject |
| 6 | EC | Edits and deletes don't check for a finished Session | false | The sheet exists only in an open Session; the architecture allows edits after a finish (Epic 4 history), and "Later Set edits never change a finish" | reject |
| 7 | EC | `setPips` with `planned` NaN renders no pips | false | `plannedSets` comes from the immutable snapshot built from seeded content, which is always an integer | reject |
| 8 | BH | A failed edit/delete gives no visible feedback, and "Prøv igjen?" promises a retry the dialog doesn't offer | low | The frozen matrix specifies Buddy's save-failed line in the status region; it needs a Dexie failure; a visible message is a design change | reject |
| 9 | BH | "Slette settet?" doesn't say which Set | low | The copy is the UX spec's verbatim (EXPERIENCE → Set pip) | reject |
| 10 | BH | "Sett 2 slettet." omits the values while the Sets renumber | low | The frozen intent fixes that message; the pips name each remaining Set | reject |
| 11 | BH | The edit step focuses Avbryt, not the kg field | low | The Choice dialog rule in EXPERIENCE: the safe option always gets initial focus | reject |
| 12 | BH | The done-pip button gives no cue that it opens a dialog | low | No `aria-haspopup`; a one-attribute fix | patch |
| 13 | BH | Derived states after a delete are untested (zero-Set Back, rest strip, Steppers) | false | `hasSets` in `RomScreen` reads the live Sets (`listSessionSets` drops tombstones); the rest strip and prefill already follow them, and typed values are never overwritten, by design (1.7) | reject |
| 14 | BH | `SetPip` allows a done pip without a `set`, which would render the todo label | low | `setPips` always attaches the Set to a done pip; a union type is a refactor with no reachable defect | reject |
| 15 | BH | The new e2e uses fixed `waitForTimeout` sleeps | low | The same pattern `logging.spec.ts` uses for the 50 ms status settle | reject |
| 16 | BH | The diff leaves out the spec/sprint files; the Code Map lists `stations.spec.ts:140` | false | The spec is kept out of the review diff on purpose; the Implementation Notes explain why `stations.spec.ts` needed no change; any fix would edit this spec | reject |

## Design Notes

- **Extra pips stay done-only:** a "now" pip past the plan would suggest a Set is still expected. The meta line already says "Sett 5 av 3".
- **No retries on edit/delete:** unlike LOGG SETT, nothing is queued. The User is looking at the dialog and can just try again.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
