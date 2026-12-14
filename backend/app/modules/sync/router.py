import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.modules.identity.deps import current_user_id
from app.modules.sync import service
from app.modules.sync.schemas import PullResponse, PushRequest, PushResponse

router = APIRouter(prefix="/sync", tags=["sync"])

PULL_LIMIT = 200


@router.post("/push", response_model=PushResponse)
async def push(
    body: PushRequest,
    user_id: Annotated[uuid.UUID, Depends(current_user_id)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> PushResponse:
    return PushResponse(results=await service.push(session, user_id, body.records))


@router.get("/pull", response_model=PullResponse)
async def pull(
    user_id: Annotated[uuid.UUID, Depends(current_user_id)],
    session: Annotated[AsyncSession, Depends(get_session)],
    cursor: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=500)] = PULL_LIMIT,
) -> PullResponse:
    records, new_cursor, more = await service.pull(session, user_id, cursor, limit)
    return PullResponse(records=records, cursor=new_cursor, more=more)
