"""Who delivers a push: a deterministic mock, or Web Push with VAPID (pywebpush).

The sender only ever carries the weekly greeting. A mock records sends instead of delivering
them, so the app and the tests run with zero secrets (AD-14).
"""

import asyncio
import json
import logging
from dataclasses import dataclass, field
from typing import Literal, Protocol

from app.config import Settings

logger = logging.getLogger("reproute.push")

Delivery = Literal["sent", "gone", "failed"]

# A fixed, throwaway P-256 public key (no private half exists) so a browser can subscribe in a
# local run. Nothing is delivered with it: the mock sender is in use whenever it is served.
MOCK_PUBLIC_KEY = (
    "BGb35EU7CkVpthdNMuM9U8umBhCMKdBXDs43T1MilueVESAsqPVzpZbyXx9G1qdJf6CEFTbzshjxG-Erzwejj_E"
)
DEFAULT_VAPID_SUBJECT = "mailto:admin@reproute.invalid"


@dataclass(frozen=True)
class Target:
    """Where one device's push goes."""

    endpoint: str
    p256dh: str
    auth: str


class PushSender(Protocol):
    mode: str
    public_key: str

    async def send(self, target: Target, payload: dict[str, str]) -> Delivery: ...


@dataclass
class MockSender:
    """Records every send (in memory and as a log line) and never touches the network."""

    mode: str = "mock"
    public_key: str = MOCK_PUBLIC_KEY
    sent: list[tuple[str, dict[str, str]]] = field(default_factory=list)

    async def send(self, target: Target, payload: dict[str, str]) -> Delivery:
        self.sent.append((target.endpoint, payload))
        logger.info("push mock send", extra={"body": payload.get("body", "")})
        return "sent"


class WebPushSender:
    """Real delivery through pywebpush (blocking, so run in a thread)."""

    mode = "vapid"

    def __init__(self, public_key: str, private_key: str, subject: str) -> None:
        self.public_key = public_key
        self._private_key = private_key
        self._subject = subject

    async def send(self, target: Target, payload: dict[str, str]) -> Delivery:
        return await asyncio.to_thread(self._send_blocking, target, payload)

    def _send_blocking(self, target: Target, payload: dict[str, str]) -> Delivery:
        from pywebpush import WebPushException, webpush

        try:
            webpush(
                subscription_info={
                    "endpoint": target.endpoint,
                    "keys": {"p256dh": target.p256dh, "auth": target.auth},
                },
                data=json.dumps(payload),
                vapid_private_key=self._private_key,
                vapid_claims={"sub": self._subject},
                ttl=12 * 3600,
                timeout=10,
            )
        except WebPushException as exc:
            status = getattr(exc.response, "status_code", None)
            logger.warning("push failed", extra={"status": status})
            return "gone" if status in (404, 410) else "failed"
        except Exception as exc:  # network or key trouble: try again at the next run
            logger.warning("push failed", extra={"error_type": type(exc).__name__})
            return "failed"
        return "sent"


def build_sender(settings: Settings) -> PushSender:
    """Web Push when both VAPID keys are set, else the mock."""
    if settings.vapid_public_key and settings.vapid_private_key:
        return WebPushSender(
            settings.vapid_public_key,
            settings.vapid_private_key,
            settings.vapid_subject or DEFAULT_VAPID_SUBJECT,
        )
    return MockSender()
