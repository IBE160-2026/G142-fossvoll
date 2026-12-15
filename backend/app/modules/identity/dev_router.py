"""For local runs and the e2e only: reads what the mock mailer was given.

`app.main` mounts this only outside production and only when the mailer is the mock.
"""

from dataclasses import asdict

from fastapi import APIRouter, Request

from app.errors import ApiError
from app.modules.identity.schemas import ForgotRequest

router = APIRouter(prefix="/identity/dev", tags=["dev"])


# A POST, so the address is in the body and never in the access log.
@router.post("/mail")
async def latest_mail(body: ForgotRequest, request: Request) -> dict[str, str]:
    mail = request.app.state.mailer.latest(body.email)
    if mail is None:
        raise ApiError(404, "not_found", "No mail to that address.")
    return asdict(mail)
