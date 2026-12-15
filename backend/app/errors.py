"""API errors. Raise `ApiError` in a route; `app.main` answers with the error shape."""

from collections.abc import Mapping


class ApiError(Exception):
    """An expected failure with its HTTP status, machine code and a short plain message."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.headers = headers
