from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class PushConfig(BaseModel):
    """What the app needs to subscribe. `mock` means no real push goes out (no VAPID keys)."""

    mode: str
    public_key: str

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class SubscriptionKeys(BaseModel):
    p256dh: str = Field(min_length=1, max_length=128)
    auth: str = Field(min_length=1, max_length=64)


class SubscribeRequest(BaseModel):
    """A browser's `PushSubscription.toJSON()`."""

    model_config = ConfigDict(extra="ignore")

    endpoint: str = Field(min_length=10, max_length=2048, pattern=r"^https://")
    keys: SubscriptionKeys


class UnsubscribeRequest(BaseModel):
    endpoint: str = Field(min_length=1, max_length=2048)
