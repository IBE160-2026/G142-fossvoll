"""Waits for the live app to answer, reach its database and be at the newest migration.

The CI deploy job runs this after the Railway deploys, with `APP_URL` set to the app's public
address. It passes on the first `/api/health` answer with `db: "ok"` and the revision of the
newest migration in `alembic/versions`, and fails if none comes within the time limit. Run from
`backend/`: `APP_URL=http://localhost uv run python scripts/check_deploy.py`.

It does not show that the newest code is serving: an older backend that can read the database
gives the same answer.
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory

ALEMBIC_INI = Path(__file__).resolve().parents[1] / "alembic.ini"

TIMEOUT_SECONDS = 300.0
INTERVAL_SECONDS = 10.0
REQUEST_TIMEOUT_SECONDS = 10.0
# The last attempt still gets this long, so that the last response is the app's own: health
# takes a few seconds to say that its database hangs.
MIN_REQUEST_TIMEOUT_SECONDS = 5.0
# Enough for any health answer; an error page from a proxy is cut off here.
MAX_BODY_CHARS = 500


@dataclass(frozen=True)
class Answer:
    """One attempt: the HTTP status (`None` if nothing came back) and the body or the error."""

    status: int | None
    body: str

    def __str__(self) -> str:
        head = "no answer" if self.status is None else f"HTTP {self.status}"
        return f"{head}: {self.body[:MAX_BODY_CHARS]}"


Fetch = Callable[[str, float], Answer]


def newest_revision(ini: Path = ALEMBIC_INI) -> str:
    """The head of the migrations in the repo. Alembic raises if there is more than one."""
    head = ScriptDirectory.from_config(Config(ini)).get_current_head()
    if head is None:
        raise RuntimeError("no migrations found")
    return head


def fetch(url: str, timeout: float) -> Answer:
    request = urllib.request.Request(url, headers={"User-Agent": "reproute-deploy-check"})
    try:
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return Answer(response.status, response.read().decode(errors="replace"))
        except urllib.error.HTTPError as error:
            return Answer(error.code, error.read().decode(errors="replace"))
    except Exception as error:  # Refused, reset, timed out, bad certificate: try again.
        return Answer(None, f"{type(error).__name__}: {error}")


def is_deployed(answer: Answer, revision: str) -> bool:
    if answer.status != 200:
        return False
    try:
        health = json.loads(answer.body)
    except ValueError:
        return False
    return (
        isinstance(health, dict) and health.get("db") == "ok" and health.get("revision") == revision
    )


def wait_for_deploy(
    url: str,
    revision: str,
    *,
    timeout: float = TIMEOUT_SECONDS,
    interval: float = INTERVAL_SECONDS,
    fetch: Fetch = fetch,
    clock: Callable[[], float] = time.monotonic,
    sleep: Callable[[float], None] = time.sleep,
) -> tuple[bool, Answer]:
    """Asks until the answer is right or the time is up. Returns that, and the last answer."""
    deadline = clock() + timeout
    while True:
        remaining = deadline - clock()
        answer = fetch(
            url, max(MIN_REQUEST_TIMEOUT_SECONDS, min(REQUEST_TIMEOUT_SECONDS, remaining))
        )
        if is_deployed(answer, revision):
            return True, answer
        remaining = deadline - clock()
        if remaining <= 0:
            return False, answer
        print(f"not yet: {answer}", flush=True)
        sleep(min(interval, remaining))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--timeout", type=float, default=TIMEOUT_SECONDS, help="seconds")
    parser.add_argument("--interval", type=float, default=INTERVAL_SECONDS, help="seconds")
    args = parser.parse_args(argv)

    app_url = os.environ.get("APP_URL", "").strip().rstrip("/")
    if not app_url.startswith(("https://", "http://")):
        print(
            "APP_URL must be the app's public address, starting with https://. "
            "In CI it is a repository variable (docs/deploy.md).",
            file=sys.stderr,
        )
        return 1

    url = f"{app_url}/api/health"
    revision = newest_revision()
    print(f"waiting up to {args.timeout:g} s for {url} at revision {revision}", flush=True)
    ok, answer = wait_for_deploy(url, revision, timeout=args.timeout, interval=args.interval)
    print(f"last response: {answer}")
    if not ok:
        print(f'FAILED: never saw db "ok" at revision {revision}', file=sys.stderr)
        return 1
    print("OK: the live app answers, reaches its database and is at the newest revision")
    return 0


if __name__ == "__main__":
    sys.exit(main())
