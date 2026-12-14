import asyncio
import logging
import time
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Request

from app.config import Settings, settings_of
from app.errors import ApiError
from app.modules.ai.ids import load_ids
from app.modules.ai.schemas import AdviceRequest, AdviceResponse
from app.modules.ai.validate import InvalidAdvice, validate_advice
from app.modules.identity.deps import current_user_id
from app.rate_limit import Limit, RateLimiter, limiter_of

logger = logging.getLogger("reproute.ai")

router = APIRouter(prefix="/ai", tags=["ai"])

ADVICE_PER_USER = Limit("ai-advice-user", 30, 60 * 60)


@router.post("/advice", response_model=AdviceResponse)
async def advice(
    body: AdviceRequest,
    request: Request,
    user_id: Annotated[uuid.UUID, Depends(current_user_id)],
    settings: Annotated[Settings, Depends(settings_of)],
    limiter: Annotated[RateLimiter, Depends(limiter_of)],
) -> AdviceResponse:
    """Ids only, and only ones the content allows. The request body is never logged."""
    if not settings.feature_ai:
        raise ApiError(503, "ai_disabled", "AI is turned off.")
    limiter.hit((ADVICE_PER_USER, str(user_id)))
    started = time.monotonic()
    try:
        raw = await asyncio.wait_for(request.app.state.ai_runner(body), settings.ai_timeout_seconds)
    except TimeoutError:
        logger.info("ai timeout", extra={"user_id": str(user_id), "ms": _ms(started)})
        raise ApiError(503, "ai_unavailable", "AI did not answer in time.") from None
    except Exception as cause:  # a provider or network failure: the app falls back to the rules
        logger.warning(
            "ai failed", extra={"user_id": str(user_id), "error_type": type(cause).__name__}
        )
        raise ApiError(503, "ai_unavailable", "AI is not available.") from None
    try:
        checked = validate_advice(body, raw, load_ids())
    except InvalidAdvice as cause:
        logger.warning("ai invalid output", extra={"user_id": str(user_id), "reason": str(cause)})
        raise ApiError(
            502, "ai_invalid_output", "AI gave an answer that was not allowed."
        ) from None
    logger.info("ai advice", extra={"user_id": str(user_id), "ms": _ms(started)})
    return checked


def _ms(started: float) -> int:
    return round((time.monotonic() - started) * 1000)
