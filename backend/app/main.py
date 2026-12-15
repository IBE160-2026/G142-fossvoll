"""RepRoute API. All routes live under /api; Caddy forwards /api/* unchanged."""

import logging
import sys
from collections.abc import AsyncIterator, Mapping
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import ConfigError, Settings, check_production_settings, get_settings
from app.db import DatabaseProbe, create_engine, create_session_factory
from app.errors import ApiError
from app.logging import configure_logging
from app.mail import MockMailer, build_mailer
from app.modules.ai.router import router as ai_router
from app.modules.ai.runner import build_runner
from app.modules.identity.dev_router import router as identity_dev_router
from app.modules.identity.router import router as identity_router
from app.modules.push.router import router as push_router
from app.modules.push.sender import build_sender
from app.modules.sync.router import router as sync_router
from app.rate_limit import RateLimiter

logger = logging.getLogger("reproute")

# A database that does not answer within this counts as unreachable.
HEALTH_DB_TIMEOUT_SECONDS = 2.0

_ERROR_CODES = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    422: "validation_error",
    429: "too_many_requests",
}


def error_response(
    status_code: int, code: str, message: str, headers: Mapping[str, str] | None = None
) -> JSONResponse:
    """The API error shape: {"error": {"code", "message"}}."""
    return JSONResponse(
        status_code=status_code,
        content={"error": {"code": code, "message": message}},
        headers=headers,
    )


api = APIRouter(prefix="/api")


@api.get("/health")
async def health(request: Request) -> dict[str, str | None]:
    """Says that the app answers, that the database does, and which revision it is at."""
    try:
        revision = await request.app.state.database_probe.revision(HEALTH_DB_TIMEOUT_SECONDS)
    except Exception as exc:
        # Only the type: the message of a database error can name the host and user.
        logger.warning("database unreachable", extra={"reason": type(exc).__name__})
        raise ApiError(503, "database_unavailable", "The database cannot be reached.") from None
    return {"status": "ok", "db": "ok", "revision": revision}


api.include_router(identity_router)
api.include_router(sync_router)
api.include_router(ai_router)
api.include_router(push_router)


def _register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def api_error(_: Request, exc: ApiError) -> JSONResponse:
        return error_response(exc.status_code, exc.code, exc.message, headers=exc.headers)

    @app.exception_handler(StarletteHTTPException)
    async def http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = _ERROR_CODES.get(exc.status_code, "http_error")
        message = exc.detail if isinstance(exc.detail, str) else code.replace("_", " ")
        if exc.status_code == 404 and exc.detail == "Not Found":
            message = "The requested resource was not found."
        return error_response(exc.status_code, code, message, headers=exc.headers)

    @app.exception_handler(RequestValidationError)
    async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        return error_response(422, "validation_error", "The request is not valid.")

    @app.exception_handler(Exception)
    async def unhandled_error(_: Request, exc: Exception) -> JSONResponse:
        # Starlette re-raises after this handler, so uvicorn logs the traceback once.
        return error_response(500, "internal_error", "Something went wrong.")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings.log_level)
    check_production_settings(settings)

    is_prod = settings.is_production
    engine = create_engine(settings.async_database_url)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        yield
        await engine.dispose()

    app = FastAPI(
        lifespan=lifespan,
        title="RepRoute API",
        docs_url=None if is_prod else "/api/docs",
        redoc_url=None,
        openapi_url=None if is_prod else "/api/openapi.json",
    )
    app.state.settings = settings
    app.state.engine = engine
    app.state.session_factory = create_session_factory(engine)
    app.state.database_probe = DatabaseProbe(engine)
    app.state.ai_runner = build_runner(settings)
    app.state.push_sender = build_sender(settings)
    app.state.rate_limiter = RateLimiter()
    app.state.mailer = build_mailer(settings)
    app.include_router(api)
    # The mock's mail holds live reset links, so production never serves it.
    if not is_prod and isinstance(app.state.mailer, MockMailer):
        app.include_router(identity_dev_router, prefix="/api")
    _register_error_handlers(app)
    logger.info("app configured", extra={"app_env": settings.app_env})
    return app


def _create_app_or_exit() -> FastAPI:
    try:
        return create_app()
    except ConfigError as exc:
        logger.error("refusing to start", extra={"reason": str(exc)})
        sys.exit(1)


app = _create_app_or_exit()
