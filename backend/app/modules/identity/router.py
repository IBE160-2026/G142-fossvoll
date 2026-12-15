import logging
import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import Settings, settings_of
from app.db import get_session
from app.errors import ApiError
from app.modules.identity import reset
from app.modules.identity.deps import current_user_id
from app.modules.identity.models import PasswordReset, User
from app.modules.identity.schemas import (
    DeleteAccountRequest,
    ExportAccount,
    ExportOut,
    ForgotRequest,
    ForgotResponse,
    LoginRequest,
    RegisterRequest,
    RegisterResponse,
    ResetRequest,
    ResetResponse,
    ResetTokenRequest,
    UserOut,
)
from app.modules.identity.service import DUMMY_HASH, hash_password, make_token, verify_password
from app.modules.push.models import PushGreeting, PushSubscription
from app.modules.sync import service as sync_service
from app.modules.sync.models import Record
from app.rate_limit import Limit, RateLimiter, client_ip, limiter_of

logger = logging.getLogger("reproute.identity")

router = APIRouter(prefix="/identity", tags=["identity"])

FIFTEEN_MINUTES = 15 * 60
ONE_HOUR = 60 * 60
LOGIN_PER_EMAIL = Limit("login-email", 5, FIFTEEN_MINUTES)
FORGOT_PER_EMAIL = Limit("forgot-email", 3, ONE_HOUR)
# A stolen token alone must not allow guessing the password that guards the deletion.
DELETE_PER_USER = Limit("delete-user", 5, FIFTEEN_MINUTES)


@router.post("/register", status_code=201, response_model=RegisterResponse)
async def register(
    body: RegisterRequest,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> RegisterResponse:
    per_ip = Limit("register-ip", settings.rate_limit_register_per_ip, ONE_HOUR)
    limiter.hit((per_ip, client_ip(request)))
    user = User(email=body.email, password_hash=await hash_password(body.password))
    session.add(user)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise ApiError(409, "email_taken", "This email is already in use.") from None
    # Never log the email, password or token (AR-28); the user id is enough to follow a request.
    logger.info("account created", extra={"user_id": str(user.id)})
    return RegisterResponse(
        token=make_token(user.id, settings.jwt_secret),
        user=UserOut(id=user.id, email=user.email),
    )


@router.post("/login", response_model=RegisterResponse)
async def login(
    body: LoginRequest,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> RegisterResponse:
    # Before the database and bcrypt, so a refused guess costs nothing.
    per_ip = Limit("login-ip", settings.rate_limit_login_per_ip, FIFTEEN_MINUTES)
    limiter.hit((per_ip, client_ip(request)), (LOGIN_PER_EMAIL, body.email))
    user = await session.scalar(select(User).where(User.email == body.email))
    # An unknown email is checked against a dummy hash: same work, same answer as a wrong password.
    matches = await verify_password(body.password, user.password_hash if user else DUMMY_HASH)
    if user is None or not matches:
        raise ApiError(401, "invalid_credentials", "Wrong email or password.")
    logger.info("signed in", extra={"user_id": str(user.id)})
    return RegisterResponse(
        token=make_token(user.id, settings.jwt_secret, user.password_changed_at),
        user=UserOut(id=user.id, email=user.email),
    )


@router.post("/forgot", status_code=202, response_model=ForgotResponse)
async def forgot(
    body: ForgotRequest,
    request: Request,
    background: BackgroundTasks,
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> ForgotResponse:
    """The same answer for every email. The account is looked up only after it has been sent."""
    per_ip = Limit("forgot-ip", settings.rate_limit_forgot_per_ip, ONE_HOUR)
    limiter.hit((per_ip, client_ip(request)), (FORGOT_PER_EMAIL, body.email))
    background.add_task(
        reset.send_link,
        request.app.state.session_factory,
        request.app.state.mailer,
        settings.app_base_url,
        body.email,
    )
    return ForgotResponse()


def _limit_reset(
    request: Request,
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> None:
    """Checking a link and using it share one count per address."""
    per_ip = Limit("reset-ip", settings.rate_limit_reset_per_ip, ONE_HOUR)
    limiter.hit((per_ip, client_ip(request)))


def _dead_link() -> ApiError:
    # One answer for unknown, expired, used and voided links.
    return ApiError(400, "reset_link_invalid", "This link has expired or has been used.")


@router.post("/reset/check", response_model=ResetResponse)
async def check_reset_link(
    body: ResetTokenRequest,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> ResetResponse:
    """Whether a link still works, so the page can say so before a password is typed."""
    _limit_reset(request, settings, limiter)
    if not await reset.link_is_live(session, body.token):
        raise _dead_link()
    return ResetResponse()


@router.post("/reset", response_model=ResetResponse)
async def reset_password(
    body: ResetRequest,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> ResetResponse:
    _limit_reset(request, settings, limiter)
    user_id = await reset.use_link(session, body.token, body.password)
    if user_id is None:
        raise _dead_link()
    logger.info("password reset", extra={"user_id": str(user_id)})
    return ResetResponse()


def _limit_export(
    request: Request,
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> None:
    per_ip = Limit("export-ip", settings.rate_limit_export_per_ip, ONE_HOUR)
    limiter.hit((per_ip, client_ip(request)))


@router.get("/export", response_model=ExportOut, dependencies=[Depends(_limit_export)])
async def export_data(
    response: Response,
    user_id: Annotated[uuid.UUID, Depends(current_user_id)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ExportOut:
    """Everything held about the signed-in User, as one file (NFR-5). Only their own rows."""
    user = await session.get(User, user_id)
    if user is None:  # `current_user_id` has just found it; only a deletion in between gets here
        raise ApiError(401, "unauthorized", "Sign in to continue.")
    now = datetime.now(UTC)
    response.headers["Content-Disposition"] = (
        f'attachment; filename="reproute-data-{now:%Y-%m-%d}.json"'
    )
    response.headers["Cache-Control"] = "no-store"
    logger.info("data exported", extra={"user_id": str(user_id)})
    return ExportOut(
        exported_at=sync_service.iso(now) or "",
        account=ExportAccount(email=user.email, created_at=sync_service.iso(user.created_at) or ""),
        records=await sync_service.all_records(session, user_id),
    )


def _limit_delete(
    request: Request,
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> None:
    per_ip = Limit("delete-ip", settings.rate_limit_delete_per_ip, ONE_HOUR)
    limiter.hit((per_ip, client_ip(request)))


@router.delete("/account", status_code=204, dependencies=[Depends(_limit_delete)])
async def delete_account(
    body: DeleteAccountRequest,
    user_id: Annotated[uuid.UUID, Depends(current_user_id)],
    session: Annotated[AsyncSession, Depends(get_session)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> Response:
    """Deletes the signed-in User and every row of theirs, for good (NFR-5).

    The password is checked first and answers as at sign-in. Nothing is deleted unless it
    matches; then all of it goes in one transaction.
    """
    limiter.hit((DELETE_PER_USER, str(user_id)))
    user = await session.get(User, user_id)
    if user is None:  # `current_user_id` has just found it; only a deletion in between gets here
        raise ApiError(401, "unauthorized", "Sign in to continue.")
    if not await verify_password(body.password, user.password_hash):
        raise ApiError(401, "invalid_credentials", "Wrong email or password.")
    # Explicit, in dependency order: no row may outlive the User, whatever the foreign keys do.
    for table in (Record, PushSubscription, PushGreeting, PasswordReset):
        await session.execute(delete(table).where(table.user_id == user_id))
    await session.execute(delete(User).where(User.id == user_id))
    await session.commit()
    logger.info("account deleted", extra={"user_id": str(user_id)})
    return Response(status_code=204)
