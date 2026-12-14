import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.modules.identity.deps import current_user_id
from app.modules.push import service
from app.modules.push.schemas import PushConfig, SubscribeRequest, UnsubscribeRequest

router = APIRouter(prefix="/push", tags=["push"])


@router.get("/config", response_model=PushConfig, response_model_by_alias=True)
async def config(request: Request) -> PushConfig:
    """The public key a browser subscribes with. Public: it holds nothing private."""
    sender = request.app.state.push_sender
    return PushConfig(mode=sender.mode, public_key=sender.public_key)


@router.post("/subscribe", status_code=204)
async def subscribe(
    body: SubscribeRequest,
    user_id: Annotated[uuid.UUID, Depends(current_user_id)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> Response:
    await service.subscribe(session, user_id, body)
    return Response(status_code=204)


@router.post("/unsubscribe", status_code=204)
async def unsubscribe(
    body: UnsubscribeRequest,
    user_id: Annotated[uuid.UUID, Depends(current_user_id)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> Response:
    await service.unsubscribe(session, user_id, body.endpoint)
    return Response(status_code=204)
