"""Rewrites `app/modules/ai/content_ids.json` from the app's `content/` files.

The backend deploys with `backend/` as its root and cannot read `content/`, so the AI module
keeps a snapshot of the ids it may accept. `tests/test_ai_ids.py` fails when the snapshot and
`content/` differ; run this script (from `backend/`) to bring the snapshot up to date.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TARGET = Path(__file__).resolve().parents[1] / "app" / "modules" / "ai" / "content_ids.json"

GENERAL = {"ok": "buddy.reality-ok", "conflict": "buddy.reality-conflict"}


def build_snapshot(content: Path) -> dict:
    splits = json.loads((content / "splits.nb.json").read_text())["splits"]
    adaptations = json.loads((content / "adaptations.nb.json").read_text())["adaptations"]
    lines = json.loads((content / "buddy.nb.json").read_text())["lines"]

    def topics(category: str) -> dict[str, str]:
        return {line["topic"]: line["id"] for line in lines if line["category"] == category}

    return {
        "templates": [split["id"] for split in splits],
        "adaptations": [a["id"] for a in adaptations],
        "plan_why": [line["id"] for line in lines if line["category"] == "plan-why"],
        "reality_ok": {"general": GENERAL["ok"], "topics": topics("reality-ok-topic")},
        "reality_conflict": {
            "general": GENERAL["conflict"],
            "topics": topics("reality-conflict-topic"),
        },
    }


if __name__ == "__main__":
    TARGET.write_text(
        json.dumps(build_snapshot(ROOT / "content"), indent=2, ensure_ascii=False) + "\n"
    )
    print(f"wrote {TARGET}")
