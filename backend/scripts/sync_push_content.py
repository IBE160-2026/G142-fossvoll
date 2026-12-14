"""Rewrites `app/modules/push/greetings.json` from the weekly greeting lines in `content/`.

The backend deploys with `backend/` as its root and cannot read `content/`, so the push module
keeps a snapshot of the reviewed greeting lines. `tests/test_push_content.py` fails when the
snapshot and `content/` differ; run this script (from `backend/`) to bring it up to date.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TARGET = Path(__file__).resolve().parents[1] / "app" / "modules" / "push" / "greetings.json"


def build_snapshot(content: Path) -> dict:
    lines = json.loads((content / "buddy.nb.json").read_text())["lines"]
    (title,) = (line["text"] for line in lines if line["category"] == "weekly-greeting-title")
    return {
        "title": title,
        "messages": [
            {"id": line["id"], "text": line["text"]}
            for line in lines
            if line["category"] == "weekly-greeting"
        ],
    }


if __name__ == "__main__":
    TARGET.write_text(
        json.dumps(build_snapshot(ROOT / "content"), indent=2, ensure_ascii=False) + "\n"
    )
    print(f"wrote {TARGET}")
