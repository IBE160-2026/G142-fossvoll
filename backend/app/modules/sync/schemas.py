import json
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel

MAX_BATCH = 200
MAX_DATA_BYTES = 100_000
TYPE_PATTERN = r"^[A-Za-z][A-Za-z0-9]{0,63}$"


class _Wire(BaseModel):
    """camelCase on the wire (AD-7), snake_case in Python."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class PushRecord(_Wire):
    """One pushed change. `userId` is never read from the client (the JWT decides)."""

    id: str = Field(min_length=1, max_length=64)
    type: str = Field(pattern=TYPE_PATTERN)
    schema_version: int = Field(ge=1)
    updated_at: datetime
    device_id: str = Field(min_length=1, max_length=64)
    deleted_at: datetime | None = None
    data: dict[str, Any]

    @field_validator("updated_at", "deleted_at")
    @classmethod
    def _aware(cls, value: datetime | None) -> datetime | None:
        if value is not None and value.tzinfo is None:
            raise ValueError("timestamps carry a time zone")
        return value

    @field_validator("data")
    @classmethod
    def _small(cls, value: dict[str, Any]) -> dict[str, Any]:
        if len(json.dumps(value)) > MAX_DATA_BYTES:
            raise ValueError("record is too large")
        return value


class PushRequest(_Wire):
    records: list[PushRecord] = Field(max_length=MAX_BATCH)


PushStatus = Literal["stored", "duplicate", "stale", "rejected"]


class PushResult(_Wire):
    id: str
    type: str
    status: PushStatus


class PushResponse(_Wire):
    results: list[PushResult]


class PulledRecord(_Wire):
    id: str
    type: str
    schema_version: int
    user_id: str
    updated_at: str
    device_id: str
    deleted_at: str | None
    data: dict[str, Any]
    seq: int


class PullResponse(_Wire):
    records: list[PulledRecord]
    cursor: int
    more: bool
