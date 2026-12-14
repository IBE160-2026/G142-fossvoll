import re
import uuid

from pydantic import BaseModel, Field, field_validator

# The same plain shape the client checks: something, "@", a dotted domain, no spaces.
_EMAIL_SHAPE = re.compile(r"^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$")
MIN_PASSWORD_CHARS = 8
MAX_PASSWORD_BYTES = 72  # bcrypt ignores everything after 72 bytes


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
        if len(value) < MIN_PASSWORD_CHARS or len(value.encode()) > MAX_PASSWORD_BYTES:
            raise ValueError("invalid password")
        return value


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
