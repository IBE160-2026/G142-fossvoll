"""Settings from environment variables. Local runs need no secrets."""

from functools import lru_cache
from typing import Literal

from fastapi import Request
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# Dev-only default. Production refuses to start with it (see `check_production_settings`).
DEV_JWT_SECRET = "dev-only-insecure-jwt-secret-change-me"
MIN_JWT_SECRET_LENGTH = 32
DEV_DATABASE_URL = "postgresql+asyncpg://reproute:reproute@localhost:5432/reproute"
DEV_APP_BASE_URL = "http://localhost"


class ConfigError(RuntimeError):
    """The settings are not safe to start with. The message never contains secret values."""


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=None, extra="ignore")

    app_env: Literal["local", "test", "production"] = "local"
    jwt_secret: str = DEV_JWT_SECRET
    database_url: str = DEV_DATABASE_URL
    log_level: str = "INFO"
    # AI (Story 6.5): off with FEATURE_AI=false; without a key a deterministic mock answers.
    feature_ai: bool = True
    openrouter_api_key: str | None = None
    ai_model: str = "anthropic/claude-3.5-haiku"
    ai_timeout_seconds: float = 6.0
    # Web Push (Story 7.5): both keys set means real delivery; without them a mock records sends.
    vapid_public_key: str | None = None
    vapid_private_key: str | None = None
    vapid_subject: str | None = None
    # Password reset mail (Story 8.2): through Resend; without a key an in-memory mock keeps it.
    resend_api_key: str | None = None
    mail_from: str | None = None
    # The app's public address. Links in mail are built from this, never from a request header.
    app_base_url: str = DEV_APP_BASE_URL
    # Per client IP. Only the e2e stack raises them: every test there comes from one address.
    rate_limit_login_per_ip: int = Field(default=20, ge=1)
    rate_limit_register_per_ip: int = Field(default=10, ge=1)
    rate_limit_forgot_per_ip: int = Field(default=10, ge=1)
    rate_limit_reset_per_ip: int = Field(default=20, ge=1)
    rate_limit_export_per_ip: int = Field(default=10, ge=1)
    rate_limit_delete_per_ip: int = Field(default=10, ge=1)

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def async_database_url(self) -> str:
        """`DATABASE_URL` with the asyncpg driver, so a plain Supabase URL works as-is."""
        url = self.database_url
        for prefix in ("postgresql://", "postgres://"):
            if url.startswith(prefix):
                return "postgresql+asyncpg://" + url.removeprefix(prefix)
        return url


def check_production_settings(settings: Settings) -> None:
    """Raise `ConfigError` if production lacks `DATABASE_URL`, has a weak `JWT_SECRET`, would
    send mail without a sender or with links that do not point at an `https` address, or has
    only one of the two VAPID keys."""
    if bool(settings.vapid_public_key) != bool(settings.vapid_private_key):
        raise ConfigError("VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY must be set together")
    if not settings.is_production:
        return
    if settings.database_url == DEV_DATABASE_URL:
        raise ConfigError("DATABASE_URL must be set in production")
    secret = settings.jwt_secret
    if not secret or secret == DEV_JWT_SECRET:
        raise ConfigError("JWT_SECRET must be set to a non-default value in production")
    if len(secret) < MIN_JWT_SECRET_LENGTH:
        raise ConfigError(
            f"JWT_SECRET must be at least {MIN_JWT_SECRET_LENGTH} characters in production"
        )
    if settings.resend_api_key:
        if not settings.mail_from:
            raise ConfigError("MAIL_FROM must be set when RESEND_API_KEY is set")
        if not settings.app_base_url.startswith("https://"):
            raise ConfigError("APP_BASE_URL must be an https address when RESEND_API_KEY is set")


@lru_cache
def get_settings() -> Settings:
    return Settings()


def settings_of(request: Request) -> Settings:
    """FastAPI dependency: the settings this app was built with."""
    return request.app.state.settings
