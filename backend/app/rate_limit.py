"""Sliding-window rate limits, kept in this process's memory.

A restart resets them; Railway runs one instance. Keys (emails, IPs, User ids) are never logged.
"""

import logging
import math
import time
from collections import deque
from collections.abc import Callable
from dataclasses import dataclass

from fastapi import Request

from app.errors import ApiError

logger = logging.getLogger("reproute.rate_limit")

_SWEEP_SECONDS = 60.0


@dataclass(frozen=True)
class Limit:
    """At most `hits` attempts per key in any `window_seconds`."""

    name: str
    hits: int
    window_seconds: int


class RateLimiter:
    def __init__(self, clock: Callable[[], float] = time.monotonic) -> None:
        self.clock = clock
        self._seen: dict[tuple[Limit, str], deque[float]] = {}
        self._next_sweep = 0.0

    def hit(self, *checks: tuple[Limit, str]) -> None:
        """Counts one attempt against every `(limit, key)`.

        If any of them is full it raises 429 `too_many_requests` with `Retry-After`, and counts
        nothing. There is no `await` here, so concurrent requests cannot slip in between.
        """
        now = self.clock()
        self._sweep(now)
        wait = 0.0
        for limit, key in checks:
            times = self._seen.get((limit, key))
            if times is None:
                continue
            while times and times[0] <= now - limit.window_seconds:
                times.popleft()
            if len(times) >= limit.hits:
                logger.info("rate limited", extra={"limit": limit.name})
                wait = max(wait, times[0] + limit.window_seconds - now)
        if wait > 0:
            raise ApiError(
                429,
                "too_many_requests",
                "Too many attempts. Try again later.",
                headers={"Retry-After": str(max(1, math.ceil(wait)))},
            )
        for check in checks:
            self._seen.setdefault(check, deque()).append(now)

    def __len__(self) -> int:
        """How many keys are held."""
        return len(self._seen)

    def _sweep(self, now: float) -> None:
        """Now and then, forgets every key whose attempts have all left the window."""
        if now < self._next_sweep:
            return
        self._next_sweep = now + _SWEEP_SECONDS
        expired = [
            (limit, key)
            for (limit, key), times in self._seen.items()
            if not times or times[-1] <= now - limit.window_seconds
        ]
        for entry in expired:
            del self._seen[entry]


def limiter_of(request: Request) -> RateLimiter:
    """FastAPI dependency: the app's one limiter."""
    return request.app.state.rate_limiter


def client_ip(request: Request) -> str:
    """The caller's address as the proxy forwards it (uvicorn reads `X-Forwarded-For`)."""
    return request.client.host if request.client else "unknown"
