"""API errors. Raise `ApiError` in a route; `app.main` answers with the error shape."""


class ApiError(Exception):
    """An expected failure with its HTTP status, machine code and a short plain message."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
