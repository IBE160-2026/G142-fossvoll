import json
from pathlib import Path

import pytest

from app.modules.ai.ids import load_ids
from scripts.sync_ai_ids import TARGET, build_snapshot

CONTENT = Path(__file__).resolve().parents[2] / "content"


@pytest.mark.skipif(not CONTENT.exists(), reason="content/ is not in this checkout")
def test_the_id_snapshot_equals_content() -> None:
    """The backend cannot read `content/` when it deploys, so a copy of the ids is kept here."""
    assert json.loads(TARGET.read_text()) == build_snapshot(CONTENT), (
        "run `uv run python scripts/sync_ai_ids.py` from backend/"
    )


def test_the_snapshot_holds_what_the_story_allows() -> None:
    ids = load_ids()
    assert ids.adaptations == {
        "adaptation.fewer-sets",
        "adaptation.shorter-workouts",
        "adaptation.focus-first",
    }
    assert len(ids.plan_why) == 3
    assert set(ids.reality_conflict_topics) == {"jobb", "barn", "skole", "travle-helger"}
    assert set(ids.reality_ok_topics) == {"jobb", "barn", "skole", "travle-helger", "ledig"}
