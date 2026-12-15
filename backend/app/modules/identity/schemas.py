import re
import uuid

from pydantic import BaseModel, Field, field_validator

from app.modules.sync.schemas import PulledRecord, _Wire

# The same plain shape the client checks: something, "@", a dotted domain, no spaces.
_EMAIL_SHAPE = re.compile(r"^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$")
MIN_PASSWORD_CHARS = 8
MAX_PASSWORD_BYTES = 72  # bcrypt ignores everything after 72 bytes


def _new_password(value: str) -> str:
    """The rule for a password being set, at register and at reset."""
    if len(value) < MIN_PASSWORD_CHARS or len(value.encode()) > MAX_PASSWORD_BYTES:
        raise ValueError("invalid password")
    return value


class RegisterRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        email = value.strip().lower()
        if len(email) > 254 or not _EMAIL_SHAPE.match(email):
            raise ValueError("invalid email")
        return email

    @field_validator("password")
    @classmethod
    def _check_password(cls, value: str) -> str:
        return _new_password(value)


class LoginRequest(BaseModel):
    """Sign-in: no password policy here, so a wrong or odd password is just not a match."""

    email: str = Field(max_length=254)
    password: str = Field(max_length=1000)

    @field_validator("email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        return value.strip().lower()


class UserOut(BaseModel):
    id: uuid.UUID
    email: str


class RegisterResponse(BaseModel):
    token: str
    user: UserOut


class ForgotRequest(BaseModel):
    """No shape check: an address nobody has simply gets no mail."""

    email: str = Field(max_length=254)

    @field_validator("email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        return value.strip().lower()


class ForgotResponse(BaseModel):
    status: str = "accepted"


class ResetTokenRequest(BaseModel):
    # No length rule: a mangled link is a dead link, not an invalid request.
    token: str


class ResetRequest(ResetTokenRequest):
    password: str

    @field_validator("password")
    @classmethod
    def _check_password(cls, value: str) -> str:
        return _new_password(value)


class ResetResponse(BaseModel):
    status: str = "ok"


class DeleteAccountRequest(BaseModel):
    """Like sign-in: no password policy, a wrong or odd password is just not a match."""

    password: str = Field(max_length=1000)


class ExportAccount(_Wire):
    email: str
    created_at: str


class ExportOut(_Wire):
    """The download (Story 8.3): the account and every record in the sync envelope.

    Built field by field, so a password hash, a token or a reset link can never reach it.
    """

    format: str = "reproute-export"
    version: int = 1
    exported_at: str
    account: ExportAccount
    records: list[PulledRecord]
