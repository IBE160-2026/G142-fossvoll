"""Outgoing mail: Resend when there is a key, otherwise a mock that only remembers.

Nothing here logs an address, a subject or a body: a mail can carry a reset link.
"""

import logging
from collections import deque
from dataclasses import dataclass
from typing import Protocol

import httpx

from app.config import Settings

logger = logging.getLogger("reproute.mail")

RESEND_URL = "https://api.resend.com/emails"
_TIMEOUT_SECONDS = 10.0
_KEPT = 200


@dataclass(frozen=True)
class Mail:
    to: str
    subject: str
    text: str


class Mailer(Protocol):
    async def send(self, mail: Mail) -> None:
        """Hands the mail over; raises when it was not accepted."""


class MockMailer:
    """Keeps the latest mails in memory and sends nothing."""

    def __init__(self) -> None:
        self.sent: deque[Mail] = deque(maxlen=_KEPT)

    async def send(self, mail: Mail) -> None:
        self.sent.append(mail)

    def latest(self, to: str) -> Mail | None:
        return next((mail for mail in reversed(self.sent) if mail.to == to), None)


class ResendMailer:
    def __init__(
        self, api_key: str, sender: str, transport: httpx.AsyncBaseTransport | None = None
    ) -> None:
        self._api_key = api_key
        self._sender = sender
        self._transport = transport

    async def send(self, mail: Mail) -> None:
        async with httpx.AsyncClient(timeout=_TIMEOUT_SECONDS, transport=self._transport) as client:
            response = await client.post(
                RESEND_URL,
                headers={"Authorization": f"Bearer {self._api_key}"},
                json={
                    "from": self._sender,
                    "to": [mail.to],
                    "subject": mail.subject,
                    "text": mail.text,
                },
            )
        response.raise_for_status()


def build_mailer(settings: Settings) -> Mailer:
    if settings.resend_api_key:
        return ResendMailer(settings.resend_api_key, settings.mail_from or "")
    if settings.is_production:
        logger.warning("no mail key: password reset mails are not sent")
    return MockMailer()
