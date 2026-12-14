"""The reviewed greeting lines: a snapshot of `content/` (see `scripts/sync_push_content.py`)."""

import hashlib
import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

_SNAPSHOT = Path(__file__).with_name("greetings.json")


@dataclass(frozen=True)
class Greeting:
    id: str
    text: str


@dataclass(frozen=True)
class GreetingSet:
    title: str
    messages: tuple[Greeting, ...]


@lru_cache
def load_greetings() -> GreetingSet:
    raw = json.loads(_SNAPSHOT.read_text())
    return GreetingSet(
        title=raw["title"],
        messages=tuple(Greeting(m["id"], m["text"]) for m in raw["messages"]),
    )


def pick_greeting(user_id: object, week: str) -> Greeting:
    """Deterministic and spread out: the same User and Week always get the same line.

    Which line it is never depends on how last Week went (the text is the same either way).
    """
    messages = load_greetings().messages
    digest = hashlib.sha256(f"{user_id}:{week}".encode()).digest()
    return messages[int.from_bytes(digest[:4], "big") % len(messages)]
