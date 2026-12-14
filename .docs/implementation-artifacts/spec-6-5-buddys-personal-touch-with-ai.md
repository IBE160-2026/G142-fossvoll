---
title: 'Story 6.5: Buddy''s personal touch with AI'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
baseline_commit: '298b632d4be24f029bc81116a12dbcc296d98825'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-6-context.md'
  - '{project-root}/.docs/planning-artifacts/epic-6-5-ai-content-draft.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** With a connection the plan choice and Buddy's Reality Check wording are the same for everyone, and the app has no AI path at all: the backend `ai` module is empty and there is nothing for an AI to choose between.

**Approach:** A backend `POST /api/ai/advice` (pydantic-ai on OpenRouter, a deterministic mock without a key) that returns **ids only**: which of the offered Split templates to show and in what order, up to two adaptations and one why line per option, and one Reality Check line. The backend checks every id against the content, the client checks again and applies the adaptations itself, and the rule-based result shows first and always stands when the AI is missing or wrong.

## Boundaries & Constraints

**Always:**
- The AI writes nothing: no text, Exercises, weights or Sets. Allowed ids are exactly: the Split templates the client offered (reorder, drop to two, never add), `adaptation.fewer-sets` / `adaptation.shorter-workouts` / `adaptation.focus-first` (at most two per option, no repeats), `buddy.plan-why-few-days` / `-focus` / `-calm-start` (at most one per option), and for the Reality line the general `buddy.reality-ok` or `buddy.reality-conflict` of the case, or one whose topic the User answered "ja" to (`-ok-ledig` only when all four are "nei"). The backend works out "conflict" itself from the answers and the Weekly Goal (6 − yes, never below 2) and rejects any other id with `502 ai_invalid_output`; the client validates again and ignores anything invalid.
- The request carries only goals (experience, objective, focus, Weekly Goal, Equipment ids), the four Reality answers and the offered template ids. Unknown fields are refused (`422`), so a name, email or history cannot be sent. It needs the app token (`401` otherwise), logs only status and timing (never the body), and a server timeout of 6 s gives `503 ai_unavailable`, as do provider errors and `FEATURE_AI=false`.
- Adaptations are deterministic rules in `rules/`: fewer sets = planned Sets above 2 become `max(2, planned − 1)`; shorter = the last Exercise of each Workout goes while at least 4 remain; focus first = Exercises of the focus groups move up, stably, nothing removed (nothing happens for "hele kroppen"). The chosen Split is written from the adapted Workouts. Each option shows its adaptations as reviewed labels, and an AI-adapted set carries "Tilpasset av Buddy".
- The rule-based options show at once; a valid answer arriving within 5 s, before a choice is made, replaces them. The Reality line is fetched when the fourth answer is given and used only if it has arrived when NESTE is pressed. Used in onboarding Steps 5 and 6 and in Endre mål.
- Without a connection (and with the feature on), Buddy says once per session "Buddy trenger nett for å finne på noe personlig. Planen din virker fortsatt." Without a token or with the feature off nothing is asked and nothing is said. `FEATURE_AI` (backend) and `NEXT_PUBLIC_FEATURE_AI` (client) turn it off; no `OPENROUTER_API_KEY` means the mock, whose answers are valid by construction.

**Never:**
- No free text from the AI, no memory, no history or name in any request, no AI for anything but these two choices.
- No Dexie outside `src/data`; no HTTP outside `src/api`; no change to how a Split is stored.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Valid | Offered 3 templates, valid ids | 200 `{ options, realityLineId }` | N/A |
| Invalid id | Template not offered, unknown adaptation, a third adaptation, a topic not answered "ja", a conflict line in a no-conflict case | 502 `ai_invalid_output`, nothing returned | Client keeps the rule-based result |
| Timeout / provider error | AI slower than 6 s or fails | 503 `ai_unavailable` | Client keeps the rule-based result |
| Off | `FEATURE_AI=false` | 503 `ai_disabled`, no client request at all | N/A |
| No key | No `OPENROUTER_API_KEY` | Mock answers, valid | N/A |
| Privacy | Body has `name` or `email` | 422 | N/A |
| No token | No or bad Bearer | 401 | Client stays rule-based |
| Offline | No connection, feature on | Rule-based options; Buddy's line once per session | N/A |
| Late answer | AI answer after a card is chosen or after 5 s | Ignored | N/A |
| Reality line | All four answered, AI line arrived | That line (with `{max}` filled); otherwise the fixed line | N/A |
| Adaptation | Option with two adaptations | Workouts changed as the rules say, labels on the card, saved as chosen | N/A |

</frozen-after-approval>

## Code Map

- `content/buddy.nb.json`, `src/content/index.ts` (`BUDDY_LINE_CATEGORIES`, `BuddyLine.topic`) -- the new Reality lines (with `topic`: `jobb`, `barn`, `skole`, `travle-helger`, `ledig`), `plan-why` lines and `ai-offline`; `content/adaptations.nb.json` -- the three ids with their card labels; `content/ui.nb.json` -- "Tilpasset av Buddy"; `src/content/content.test.ts` -- topics, `{max}` in conflict lines, ids unique.
- `backend/app/config.py` -- `feature_ai`, `openrouter_api_key`, `ai_model`, `ai_timeout_seconds`; `backend/app/modules/ai/` -- `ids.py` + `content_ids.json` (a snapshot, because the backend deploys with `backend/` as its root; a test holds it equal to `content/`; `scripts/sync_ai_ids.py` rewrites it), `schemas.py` (strict request, response), `validate.py` (the rules above, the conflict computed server-side), `runner.py` (`mock_runner`, `openrouter_runner` with pydantic-ai, `output_type` structured), `router.py`; `app/main.py` includes it and sets `app.state.ai_runner`.
- `backend/tests/test_ai.py` -- the matrix on SQLite with a fake runner (valid, each invalid kind, timeout, provider error, off, mock, privacy, 401, no body in logs); `test_ai_ids.py` -- snapshot equals `content/`.
- `frontend/src/rules/adaptations.ts`, `rules/ai-advice.ts` -- apply the adaptations; validate advice and merge it into the options; the allowed Reality lines; Vitest. `rules/split-options.ts` -- `SplitOption` gains `adaptations` and `whyId`.
- `frontend/src/api/ai.ts` -- `fetchAdvice` with an abort signal; `features/ai/use-advice.ts` -- the two hooks (options, Reality line), the 5 s limit, the offline notice once per session, `NEXT_PUBLIC_FEATURE_AI`; `features/onboarding/{StepPlan,PlanOptions,RealityForm}.tsx` and `features/endre-mal/EndreMalView.tsx` -- use them (adapted Workouts go to `chooseSplit`; labels, why line and caption on the card).
- `frontend/e2e/ai.spec.ts` -- new: real backend (mock AI) for the advice on Step 6 and the offline line; a mocked answer for an invalid one; `e2e/fixtures.ts` unchanged (the fake token gets a 401 and falls back).

## Tasks & Acceptance

**Execution:**
- [x] `content/` and `src/content` -- new lines, adaptations, categories, topic -- content tests
- [x] `backend/` -- config, id snapshot with sync test, validation, mock and OpenRouter runners, route -- pytest for the matrix
- [x] `rules/` -- adaptations and advice merge -- Vitest incl. every adaptation edge case and every invalid advice
- [x] `api/ai.ts`, hooks, Step 5, Step 6 and Endre mål -- the flow and the offline line
- [x] `e2e/ai.spec.ts` -- advice on Step 6 with its labels and caption, the chosen plan holds the adapted Workouts, an invalid answer changes nothing, offline shows the line once

**Acceptance Criteria:**
- Given an account and a connection, when the Split options show, then a valid AI answer within the timeout reorders them and adds reviewed adaptations, why lines and "Tilpasset av Buddy" before I choose, and the plan I choose holds the adapted Workouts.
- Given invalid output, a timeout, no key, the feature off or no token, then the rule-based options and lines stay and nothing breaks.
- Given no connection, then Buddy says once that personal touches need a connection and the plan still works.
- Given the request, then it carries only goals, Reality answers and offered template ids.

## Implementation Notes

Implemented directly (no subagent). Content: nine topic lines (`reality-ok-topic` ×5, `reality-conflict-topic` ×4, each with a `topic`), three `plan-why` lines, `ai-offline`, `content/adaptations.nb.json`, "Tilpasset av Buddy" and "Tilpasninger" in `ui.nb.json`. The topic lines have their own categories (not `reality-ok`/`reality-conflict`) so the one-line-per-category rule for everything else stays; the three new multi-line categories are in `MULTI_LINE_CATEGORIES`.

Backend: `modules/ai/{ids,schemas,validate,runner,router}.py`, `content_ids.json` with `scripts/sync_ai_ids.py` (the backend deploys with `backend/` as root, so it keeps a snapshot of the ids; `test_ai_ids.py` fails when it differs from `content/`), `pydantic-ai-slim[openrouter]`, settings `feature_ai`, `openrouter_api_key`, `ai_model`, `ai_timeout_seconds`. `POST /api/ai/advice` needs the Bearer token, refuses unknown fields, never logs the body, answers `503` (off, slow, provider error) or `502` (an id that is not allowed). pytest 111.

Client: `rules/{adaptations,ai-advice}.ts`, `api/ai.ts`, `features/ai/use-advice.ts` (`useAdvisedOptions`, `useAdvisedRealityLine`, `useAiOfflineNotice`), changes to `PlanOptions`, `StepPlan`, `RealityForm`, `StepReality`, `OnboardingView` and `EndreMalView`. The adapted Workouts are what `chooseSplit` writes. `docs/deploy.md` lists the new variables. In e2e `reachPlanStep` blocks the AI call unless `ai: true` (a real account would otherwise get a re-ordered plan and break the specs that know the Workout order); `mockSync` blocks it too.

Decisions made while building: the Reality line is fetched when the fourth answer is given and frozen when NESTE is pressed; the offline line belongs to the first AI screen that is open offline and goes with it (once per session, announced once); no token or the feature off says nothing; the mock chooses by simple rules and is checked by the same validator as any answer.

Known limits: no rate limiting on `/api/ai/advice` (it needs a login, but a signed-in User can call it often and each call costs); the real OpenRouter path is covered by a test model, never run against the network; the card order can change under the User's focus when the AI answer arrives.

## Spec Change Log

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff:

| Finding | Verdict | Evidence |
|---|---|---|
| The AI could write text or add an Exercise | false | The output type is ids only; `validate_advice` refuses any id outside the snapshot and the offered templates (pytest, 12 invalid shapes), and `mergeOptionAdvice` checks again on the client (Vitest). |
| Prompt injection through the request | false | Goals, Equipment and offered ids must match an id pattern and unknown fields give 422 (pytest); the prompt is built only from validated fields. |
| A name, email or history reaching the provider or the log | false | `extra="forbid"` on every request model; the e2e asserts the body has only `ask`, `goals`, `offered`, `reality` and no `@`; the log test finds no goal in the log. |
| Real accounts in other specs would get a re-ordered plan and break them | high (test infra) | Fixed: `reachPlanStep` blocks the AI call unless `ai: true`; every spec outside `ai.spec.ts` passes (full run). |
| The Reality line could change text under the User after the result shows | medium | Fixed: the line is frozen when NESTE is pressed (`shownAiLine`); e2e checks the line used. |
| Setting state in an effect for the once-only offline line | medium | Replaced with an external store read by `useSyncExternalStore` (React lint), with an owner claim so only the first screen shows it. |
| The backend cannot read `content/` when it deploys with `backend/` as root | high | Fixed with an id snapshot, a sync script and a test that fails on any difference; `docs/deploy.md` says so. |
| Focus on the first card can end up on another card after a reorder | low | The cards are keyed by template id, so the focused button keeps its node; not changed. |
| No rate limit on the AI route | low | Out of scope for the prototype (needs a login); recorded as a known limit. |
| The OpenRouter path was never run | maybe-false | Two pytest cases run `openrouter_runner` with pydantic-ai's `TestModel` (a valid answer passes, nonsense is refused with 502); the network call itself is untested. |

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: clean, all pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `docker compose up -d --build` then `cd frontend && npx playwright test` -- expected: all pass
