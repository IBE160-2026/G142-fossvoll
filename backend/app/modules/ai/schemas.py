import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel

ID_PATTERN = r"^[a-z0-9][a-z0-9.\-]{0,59}$"
_ID = re.compile(ID_PATTERN)


class _Wire(BaseModel):
    """camelCase on the wire, snake_case in Python."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class _Strict(_Wire):
    # Unknown fields are refused, so a name, an email or a history can never be sent.
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class Goals(_Strict):
    experience: str | None = Field(default=None, pattern=ID_PATTERN)
    objective: str | None = Field(default=None, pattern=ID_PATTERN)
    focus: list[str] = Field(default_factory=list, max_length=12)
    weekly_goal: int | None = Field(default=None, ge=1, le=7)
    equipment: list[str] = Field(default_factory=list, max_length=40)

    @field_validator("focus", "equipment")
    @classmethod
    def _ids_only(cls, values: list[str]) -> list[str]:
        # Content ids, nothing else: free text never reaches the prompt.
        if not all(_ID.match(value) for value in values):
            raise ValueError("ids only")
        return values


class Reality(_Strict):
    jobb: bool | None = None
    travle_helger: bool | None = Field(default=None, alias="travle-helger")
    barn: bool | None = None
    skole: bool | None = None


class AdviceRequest(_Strict):
    goals: Goals
    reality: Reality
    offered: list[str] = Field(default_factory=list, max_length=5)
    ask: list[Literal["options", "reality"]] = Field(
        default_factory=lambda: ["options", "reality"], max_length=2
    )

    @field_validator("offered")
    @classmethod
    def _ids_only(cls, values: list[str]) -> list[str]:
        if not all(_ID.match(value) for value in values):
            raise ValueError("ids only")
        return values


class OptionAdvice(_Wire):
    template_id: str
    adaptations: list[str] = Field(default_factory=list)
    why_id: str | None = None


class RawAdvice(_Wire):
    """What the AI returns, before any id is checked."""

    options: list[OptionAdvice] | None = None
    reality_line_id: str | None = None


class AdviceResponse(RawAdvice):
    """The same shape, once every id has been checked against the content."""
