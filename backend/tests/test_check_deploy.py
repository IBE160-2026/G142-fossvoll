"""Story 8.6: the deploy job's wait for the live app. A fake clock stands in for the real one."""

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from alembic.config import Config
from alembic.script import ScriptDirectory
from alembic.util import CommandError

from scripts import check_deploy
from scripts.check_deploy import Answer, fetch, newest_revision, wait_for_deploy

URL = "https://app.example/api/health"
VERSIONS = Path(__file__).resolve().parents[1] / "alembic" / "versions"


def healthy(revision: str) -> Answer:
    return Answer(200, json.dumps({"status": "ok", "db": "ok", "revision": revision}))


class Live:
    """Answers in order, repeating the last one. Each request and sleep moves the clock."""

    def __init__(self, *answers: Answer, request_takes: float = 0.0) -> None:
        self.answers = list(answers)
        self.request_takes = request_takes
        self.now = 1000.0
        self.asked = 0

    def fetch(self, url: str, timeout: float) -> Answer:
        assert url == URL
        self.now += min(self.request_takes, timeout)
        self.asked += 1
        return self.answers[min(self.asked, len(self.answers)) - 1]

    def clock(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        self.now += seconds

    def wait(self, revision: str = "0042") -> tuple[bool, Answer]:
        return wait_for_deploy(URL, revision, fetch=self.fetch, clock=self.clock, sleep=self.sleep)


def test_it_passes_on_the_first_right_answer() -> None:
    live = Live(healthy("0042"))
    assert live.wait() == (True, healthy("0042"))
    assert live.asked == 1


def test_it_waits_past_the_old_app_and_a_restart() -> None:
    live = Live(
        Answer(200, '{"status":"ok"}'),
        Answer(502, "<html>Bad gateway</html>"),
        Answer(None, "URLError: refused"),
        healthy("0041"),
        healthy("0042"),
    )
    assert live.wait()[0]
    assert live.asked == 5


@pytest.mark.parametrize(
    "answer",
    [
        healthy("0041"),
        Answer(200, '{"status":"ok","db":"ok","revision":null}'),
        Answer(200, '{"status":"ok","revision":"0042"}'),
        Answer(503, '{"error":{"code":"database_unavailable","message":"..."}}'),
        Answer(503, '{"status":"ok","db":"ok","revision":"0042"}'),
        Answer(200, "<html>a page, not the API</html>"),
        Answer(200, '["ok"]'),
        Answer(None, "TimeoutError: timed out"),
    ],
)
def test_it_gives_up_after_five_minutes_with_the_last_answer(answer: Answer) -> None:
    live = Live(answer)
    assert live.wait() == (False, answer)
    assert live.now - 1000.0 == 300


def test_slow_answers_do_not_stretch_the_five_minutes() -> None:
    live = Live(Answer(None, "TimeoutError: timed out"), request_takes=60)
    assert not live.wait()[0]
    assert live.now - 1000.0 <= 305


def test_the_last_attempt_still_has_time_to_hear_the_answer() -> None:
    given: list[float] = []
    live = Live(healthy("0041"))

    def slow_fetch(url: str, timeout: float) -> Answer:
        given.append(timeout)
        return live.fetch(url, timeout)

    wait_for_deploy(URL, "0042", fetch=slow_fetch, clock=live.clock, sleep=live.sleep)
    assert given[-1] == 5 and max(given) == 10


def write_migration(directory: Path, revision: str, down_revision: str | None) -> None:
    (directory / f"{revision}_test.py").write_text(
        f"revision = {revision!r}\ndown_revision = {down_revision!r}\n"
    )


def test_the_newest_revision_follows_the_chain_not_the_names(tmp_path: Path) -> None:
    versions = tmp_path / "alembic" / "versions"
    versions.mkdir(parents=True)
    ini = tmp_path / "alembic.ini"
    ini.write_text("[alembic]\nscript_location = %(here)s/alembic\n")
    write_migration(versions, "zzz", None)
    write_migration(versions, "aaa", "zzz")
    assert newest_revision(ini) == "aaa"

    write_migration(versions, "bbb", "zzz")
    with pytest.raises(CommandError):
        newest_revision(ini)


def test_the_repo_has_one_newest_revision() -> None:
    assert list(VERSIONS.glob(f"{newest_revision()}_*.py"))


def test_the_repo_has_exactly_one_alembic_head() -> None:
    # Two stories that both build on the same migration give two heads, and the deploy then fails.
    heads = ScriptDirectory.from_config(Config(check_deploy.ALEMBIC_INI)).get_heads()
    assert len(heads) == 1, f"alembic heads shows {heads}: rebase one migration on the other"


@pytest.mark.parametrize("app_url", [None, "", "app.example"])
def test_a_missing_or_bare_app_url_fails_at_once(app_url, monkeypatch, capsys) -> None:
    monkeypatch.delenv("APP_URL", raising=False)
    if app_url is not None:
        monkeypatch.setenv("APP_URL", app_url)
    assert check_deploy.main([]) == 1
    assert "APP_URL" in capsys.readouterr().err


@pytest.fixture
def server():
    """A real HTTP server whose next answer the test chooses."""
    answer = {"status": 200, "body": "", "path": ""}

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            answer["path"] = self.path
            self.send_response(answer["status"])
            self.end_headers()
            self.wfile.write(answer["body"].encode())

        def log_message(self, *args: object) -> None:
            pass

    httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{httpd.server_port}", answer
    httpd.shutdown()
    httpd.server_close()


def test_fetch_keeps_the_body_of_an_error_status(server) -> None:
    url, answer = server
    answer.update(status=503, body="database gone")
    assert fetch(url, 2) == Answer(503, "database gone")


def test_fetch_of_a_closed_port_is_no_answer() -> None:
    got = fetch("http://127.0.0.1:1/api/health", 2)
    assert got.status is None
    assert "refused" in got.body.lower()


@pytest.mark.parametrize(("status", "exit_code", "stream"), [(200, 0, "out"), (503, 1, "err")])
def test_the_command_prints_the_last_response(
    server, status, exit_code, stream, monkeypatch, capsys
) -> None:
    url, answer = server
    body = healthy(newest_revision()).body
    answer.update(status=status, body=body)
    monkeypatch.setenv("APP_URL", url + "/")
    assert check_deploy.main(["--timeout", "0.2", "--interval", "0.05"]) == exit_code
    printed = capsys.readouterr()
    assert f"last response: HTTP {status}: {body}" in printed.out
    assert ("OK:" if exit_code == 0 else "FAILED:") in getattr(printed, stream)
    assert answer["path"] == "/api/health"
