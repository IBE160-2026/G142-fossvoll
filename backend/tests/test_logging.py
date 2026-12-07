import io
import json
import logging
import logging.config

from uvicorn.config import LOGGING_CONFIG

from app.logging import JsonFormatter, configure_logging


def _capture() -> tuple[logging.Logger, io.StringIO]:
    stream = io.StringIO()
    handler = logging.StreamHandler(stream)
    handler.setFormatter(JsonFormatter())
    logger = logging.getLogger("reproute.test")
    logger.handlers[:] = [handler]
    logger.propagate = False
    logger.setLevel(logging.INFO)
    return logger, stream


def test_log_record_is_one_json_line() -> None:
    logger, stream = _capture()
    logger.info("hello", extra={"path": "/api/health"})
    output = stream.getvalue()
    assert output.count("\n") == 1
    entry = json.loads(output)
    assert entry["level"] == "info"
    assert entry["message"] == "hello"
    assert entry["logger"] == "reproute.test"
    assert entry["path"] == "/api/health"
    assert entry["ts"].endswith("+00:00")


def test_sensitive_extra_fields_are_redacted() -> None:
    logger, stream = _capture()
    logger.info("login", extra={"password": "hunter2", "jwt_secret": "abc", "access_token": "t"})
    output = stream.getvalue()
    for value in ("hunter2", "abc", '"t"'):
        assert value not in output
    entry = json.loads(output)
    assert entry["password"] == "[redacted]"


def test_create_app_logs_json_to_stdout(capsys) -> None:
    from app.config import Settings
    from app.main import create_app

    create_app(Settings(app_env="test"))
    lines = [line for line in capsys.readouterr().out.splitlines() if line.strip()]
    assert lines
    assert all(json.loads(line)["ts"] for line in lines)


def test_uvicorn_loggers_write_json_to_stdout(capsys) -> None:
    logging.config.dictConfig(LOGGING_CONFIG)
    configure_logging("info")
    logging.getLogger("uvicorn.access").info(
        '%s - "%s %s HTTP/%s" %d', "127.0.0.1:1", "GET", "/api/health", "1.1", 200
    )
    logging.getLogger("uvicorn.error").info("Application startup complete.")
    lines = [line for line in capsys.readouterr().out.splitlines() if line.strip()]
    entries = [json.loads(line) for line in lines]
    assert [(e["logger"], e["message"]) for e in entries] == [
        ("uvicorn.access", '127.0.0.1:1 - "GET /api/health HTTP/1.1" 200'),
        ("uvicorn.error", "Application startup complete."),
    ]
