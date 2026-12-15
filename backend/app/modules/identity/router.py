import logging
from typing import Annotated

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import Settings, settings_of
from app.db import get_session
from app.errors import ApiError
from app.modules.identity.models import User
from app.modules.identity.schemas import LoginRequest, RegisterRequest, RegisterResponse, UserOut
from app.modules.identity.service import DUMMY_HASH, hash_password, make_token, verify_password
from app.rate_limit import Limit, RateLimiter, client_ip, limiter_of

logger = logging.getLogger("reproute.identity")

router = APIRouter(prefix="/identity", tags=["identity"])

FIFTEEN_MINUTES = 15 * 60
LOGIN_PER_EMAIL = Limit("login-email", 5, FIFTEEN_MINUTES)


@router.post("/register", status_code=201, response_model=RegisterResponse)
async def register(
    body: RegisterRequest,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> RegisterResponse:
    per_ip = Limit("register-ip", settings.rate_limit_register_per_ip, 60 * 60)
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
        token=make_token(user.id, settings.jwt_secret),
        user=UserOut(id=user.id, email=user.email),
    )
