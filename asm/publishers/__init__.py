from .youtube import YouTube
from .meta import Facebook, Instagram
from .tiktok import TikTok
from .base import NotConnected, PublishError, Publisher

_REG: dict[str, Publisher] = {}


def get(platform: str) -> Publisher:
    if not _REG:
        for c in (YouTube, Facebook, Instagram, TikTok):
            _REG[c.platform] = c()
    return _REG[platform]


def all_platforms() -> list[str]:
    return ["instagram", "facebook", "youtube", "tiktok"]
