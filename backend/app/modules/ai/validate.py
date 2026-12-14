"""Every id the AI returns is checked here; anything else is refused (AR-23)."""

from app.modules.ai.ids import MAX_ADAPTATIONS, AiIds
from app.modules.ai.schemas import AdviceRequest, AdviceResponse, RawAdvice, Reality

QUESTIONS = ("jobb", "travle_helger", "barn", "skole")
# The topic id of a question (the wire and content name the busy weekends "travle-helger").
TOPIC = {"jobb": "jobb", "travle_helger": "travle-helger", "barn": "barn", "skole": "skole"}
BASE_MAX = 6
MIN_MAX = 2


class InvalidAdvice(ValueError):
    """The AI answered with something outside the allowed ids."""


def yes_topics(reality: Reality) -> list[str]:
    return [TOPIC[q] for q in QUESTIONS if getattr(reality, q) is True]


def is_conflict(reality: Reality, weekly_goal: int | None) -> bool:
    """The Weekly Goal is above what the answers leave room for: 6 minus the yeses, at least 2."""
    realistic = max(MIN_MAX, BASE_MAX - len(yes_topics(reality)))
    return weekly_goal is not None and weekly_goal > realistic


def all_no(reality: Reality) -> bool:
    """All four questions answered, and every answer "nei"."""
    return all(getattr(reality, q) is False for q in QUESTIONS)


def reality_lines(request: AdviceRequest, ids: AiIds) -> tuple[str, dict[str, str]]:
    """The general line of the case (conflict or not) and its topic lines by topic."""
    if is_conflict(request.reality, request.goals.weekly_goal):
        return ids.reality_conflict_general, ids.reality_conflict_topics
    return ids.reality_ok_general, ids.reality_ok_topics


def allowed_reality_ids(request: AdviceRequest, ids: AiIds) -> set[str]:
    """The general line of the case, the topic lines of every question answered "ja", and
    `ledig` only when there is no conflict and all four answers are "nei"."""
    general, topics = reality_lines(request, ids)
    allowed = {general}
    allowed.update(topics[t] for t in yes_topics(request.reality) if t in topics)
    if all_no(request.reality) and "ledig" in topics:
        allowed.add(topics["ledig"])
    return allowed


def validate_advice(request: AdviceRequest, raw: RawAdvice, ids: AiIds) -> AdviceResponse:
    """The answer with every id checked, or `InvalidAdvice`. Only the parts asked for come back."""
    options = None
    if "options" in request.ask:
        options = _check_options(request, raw, ids)
    line = None
    if "reality" in request.ask:
        if raw.reality_line_id not in allowed_reality_ids(request, ids):
            raise InvalidAdvice("reality line")
        line = raw.reality_line_id
    return AdviceResponse(options=options, reality_line_id=line)


def _check_options(request: AdviceRequest, raw: RawAdvice, ids: AiIds):
    offered = [t for t in request.offered if t in ids.templates]
    if raw.options is None:
        raise InvalidAdvice("options missing")
    # Reorder and drop down to two, never add a template that was not offered.
    wanted = min(2, len(offered))
    if not offered or not wanted <= len(raw.options) <= len(offered):
        raise InvalidAdvice("option count")
    seen: set[str] = set()
    for option in raw.options:
        if option.template_id not in offered or option.template_id in seen:
            raise InvalidAdvice("template")
        seen.add(option.template_id)
        if len(option.adaptations) > MAX_ADAPTATIONS or len(set(option.adaptations)) != len(
            option.adaptations
        ):
            raise InvalidAdvice("adaptations")
        if not all(a in ids.adaptations for a in option.adaptations):
            raise InvalidAdvice("adaptation id")
        if option.why_id is not None and option.why_id not in ids.plan_why:
            raise InvalidAdvice("why id")
    return raw.options
