from pathlib import Path

import pytest

from app.modules.push.greetings import load_greetings, pick_greeting
from scripts.sync_push_content import TARGET, build_snapshot

CONTENT = Path(__file__).resolve().parents[2] / "content"


@pytest.mark.skipif(not CONTENT.exists(), reason="content/ is not in this checkout")
def test_the_greeting_snapshot_equals_content() -> None:
    """The backend cannot read `content/` when it deploys, so a copy of the lines is kept here."""
    import json

    assert json.loads(TARGET.read_text()) == build_snapshot(CONTENT), (
        "run `uv run python scripts/sync_push_content.py` from backend/"
    )


def test_the_reviewed_set_has_the_first_line_and_a_rotation() -> None:
    greetings = load_greetings()
    assert greetings.title == "Buddy"
    texts = [m.text for m in greetings.messages]
    assert "Ny uke! Buddy har vannflaska klar." in texts
    assert len(texts) >= 3
    for text in texts:
        assert text.count("!") <= 1


def test_a_user_and_week_always_get_the_same_line_and_the_set_rotates() -> None:
    assert pick_greeting("u1", "2026-W51") == pick_greeting("u1", "2026-W51")
    seen = {pick_greeting("u1", f"2026-W{week:02d}").id for week in range(1, 53)}
    assert len(seen) > 1
