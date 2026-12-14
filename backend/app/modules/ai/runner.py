"""Who answers an advice request: a deterministic mock, or pydantic-ai on OpenRouter.

A runner returns a `RawAdvice` (ids only). It is never trusted: `validate_advice` checks every
id before anything leaves the server.
"""

import json
from collections.abc import Awaitable, Callable

from app.config import Settings
from app.modules.ai.ids import MAX_ADAPTATIONS, load_ids
from app.modules.ai.schemas import AdviceRequest, OptionAdvice, RawAdvice
from app.modules.ai.validate import all_no, allowed_reality_ids, reality_lines, yes_topics

Runner = Callable[[AdviceRequest], Awaitable[RawAdvice]]

FEWER = "adaptation.fewer-sets"
SHORTER = "adaptation.shorter-workouts"
FOCUS = "adaptation.focus-first"

SYSTEM_PROMPT = """You help Buddy, a friendly gym companion, personalise a first training plan.
You never write text. You only pick ids from the lists you are given and return them.
- options: choose which of the offered Split templates to show and in what order (at least two
  when two or more are offered; never one that is not offered). For each, pick at most two
  adaptations and at most one why line, or none.
  Adaptations: adaptation.fewer-sets (a lighter start: beginners, a busy life), adaptation.
  shorter-workouts (little time: job, kids, school), adaptation.focus-first (the person has
  focus areas). Why lines: buddy.plan-why-few-days (a low Weekly Goal), buddy.plan-why-focus
  (focus-first applied), buddy.plan-why-calm-start (a calm start for a beginner).
- reality_line_id: choose exactly one of the allowed line ids you are given.
Be supportive and never judge. Give no medical advice."""


async def mock_runner(request: AdviceRequest) -> RawAdvice:
    """Sensible and valid by construction: what the app does with no OpenRouter key."""
    ids = load_ids()
    goals = request.goals
    yes = yes_topics(request.reality)
    busy = any(t in yes for t in ("jobb", "barn", "skole"))

    adaptations: list[str] = []
    if busy:
        adaptations.append(SHORTER)
    if goals.experience == "helt-ny" or len(yes) >= 3:
        adaptations.append(FEWER)
    if goals.focus and goals.focus != ["hele-kroppen"]:
        adaptations.append(FOCUS)
    adaptations = adaptations[:MAX_ADAPTATIONS]

    why = None
    if goals.weekly_goal is not None and goals.weekly_goal <= 2:
        why = "buddy.plan-why-few-days"
    elif FOCUS in adaptations:
        why = "buddy.plan-why-focus"
    elif goals.experience == "helt-ny":
        why = "buddy.plan-why-calm-start"

    options = [
        OptionAdvice(template_id=t, adaptations=list(adaptations), why_id=why)
        for t in request.offered
        if t in ids.templates
    ]
    general, topics = reality_lines(request, ids)
    chosen = next((topics[t] for t in yes if t in topics), None)
    if chosen is None and all_no(request.reality):
        chosen = topics.get("ledig")
    chosen = chosen or general
    return RawAdvice(options=options, reality_line_id=chosen)


def openrouter_runner(settings: Settings) -> Runner:
    """pydantic-ai on OpenRouter with a structured output; imported late so tests stay light."""
    from pydantic_ai import Agent
    from pydantic_ai.models.openrouter import OpenRouterModel
    from pydantic_ai.providers.openrouter import OpenRouterProvider

    model = OpenRouterModel(
        settings.ai_model, provider=OpenRouterProvider(api_key=settings.openrouter_api_key)
    )
    agent = Agent(model, output_type=RawAdvice, system_prompt=SYSTEM_PROMPT)
    ids = load_ids()

    async def run(request: AdviceRequest) -> RawAdvice:
        # Only goals, the four answers and the offered ids go in: never a name, email or history.
        prompt = {
            "goals": request.goals.model_dump(),
            "reality": request.reality.model_dump(),
            "offered_templates": [t for t in request.offered if t in ids.templates],
            "ask": request.ask,
            "allowed_reality_line_ids": sorted(allowed_reality_ids(request, ids)),
        }
        result = await agent.run(json.dumps(prompt, ensure_ascii=False))
        return result.output

    return run


def build_runner(settings: Settings) -> Runner:
    """The real runner with a key, the mock without one."""
    return openrouter_runner(settings) if settings.openrouter_api_key else mock_runner
