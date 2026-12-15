"""The weekly-greeting job: `python -m app.modules.push.cron`.

A Railway cron service runs it every 15 minutes (UTC) and it exits when done. It sends the
weekly greeting to each opted-in User whose local Monday 08:00 has passed and who has not had
this Week's greeting (AD-13), and nothing else.
"""

import asyncio
import logging
from datetime import UTC, datetime

from app.config import get_settings
from app.db import create_engine, create_session_factory
from app.logging import configure_logging
from app.modules.push.sender import build_sender
from app.modules.push.service import send_due_greetings

logger = logging.getLogger("reproute.push")


async def run() -> None:
    settings = get_settings()
    engine = create_engine(settings.async_database_url)
    try:
        sender = build_sender(settings)
        logger.info("push job start", extra={"mode": sender.mode})
        await send_due_greetings(create_session_factory(engine), sender, datetime.now(UTC))
    finally:
        await engine.dispose()


def main() -> None:
    configure_logging(get_settings().log_level)
    asyncio.run(run())


if __name__ == "__main__":
    main()
