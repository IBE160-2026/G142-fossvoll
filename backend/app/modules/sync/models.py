import uuid
from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, Index, Integer, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Record(Base):
    """One synced record: an editable (last-write-wins) or an event, by `(user_id, type, id)`."""

    __tablename__ = "records"
    __table_args__ = (
        UniqueConstraint("user_id", "type", "id", name="uq_records_user_type_id"),
        Index("ix_records_user_seq", "user_id", "seq"),
    )

    # The device-made id (UUIDv7, or a singleton's fixed id) is not unique alone: a Session's
    # SessionStarted and SessionFinished share it. The table's own key is a surrogate.
    pk: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id: Mapped[str] = mapped_column(String(64), nullable=False)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id"), nullable=False)
    type: Mapped[str] = mapped_column(String(64), nullable=False)
    schema_version: Mapped[int] = mapped_column(Integer, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    device_id: Mapped[str] = mapped_column(String(64), nullable=False)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    data: Mapped[dict] = mapped_column(JSON, nullable=False)
    # Per-User, strictly increasing over every stored change (a pull cursor).
    seq: Mapped[int] = mapped_column(Integer, nullable=False)
