"""The ids the AI may choose between: a snapshot of `content/` (see `scripts/sync_ai_ids.py`)."""

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

_SNAPSHOT = Path(__file__).with_name("content_ids.json")

MAX_ADAPTATIONS = 2


@dataclass(frozen=True)
class AiIds:
    templates: frozenset[str]
    adaptations: frozenset[str]
    plan_why: frozenset[str]
    reality_ok_general: str
    reality_ok_topics: dict[str, str]
    reality_conflict_general: str
    reality_conflict_topics: dict[str, str]


@lru_cache
def load_ids() -> AiIds:
    raw = json.loads(_SNAPSHOT.read_text())
    return AiIds(
        templates=frozenset(raw["templates"]),
        adaptations=frozenset(raw["adaptations"]),
        plan_why=frozenset(raw["plan_why"]),
        reality_ok_general=raw["reality_ok"]["general"],
        reality_ok_topics=dict(raw["reality_ok"]["topics"]),
        reality_conflict_general=raw["reality_conflict"]["general"],
        reality_conflict_topics=dict(raw["reality_conflict"]["topics"]),
    )
