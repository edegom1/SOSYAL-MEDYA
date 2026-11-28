from __future__ import annotations
from pathlib import Path
from typing import Callable
import httpx


class NotConnected(Exception):
    """Hesap yetkilendirilmemiş."""

class PublishError(Exception):
    def __init__(self, msg: str, retryable: bool = False, unknown_state: bool = False):
        super().__init__(msg); self.retryable = retryable
        self.unknown_state = unknown_state  # istek gitti ama sonuç bilinmiyor → çift paylaşım riski; otomatik tekrar YOK


def raise_for(r: httpx.Response, what: str) -> dict:
    if r.status_code in (429, 500, 502, 503, 504):
        raise PublishError(f"{what}: geçici hata {r.status_code}: {r.text[:200]}", retryable=True)
    if r.status_code >= 400:
        raise PublishError(f"{what}: {r.status_code}: {r.text[:400]}")
    try:
        return r.json() if r.content else {}
    except Exception:
        return {}


class Publisher:
    platform = ""
    def configured(self) -> bool: raise NotImplementedError          # uygulama anahtarları var mı
    def connected(self) -> bool: raise NotImplementedError           # kullanıcı yetkilendirmiş mi
    def auth_url(self, redirect: str, state: str) -> str: raise NotImplementedError
    def auth_finish(self, code: str, redirect: str) -> dict: raise NotImplementedError
    def refresh(self) -> bool: return False
    def publish(self, video: Path, cover: Path | None, content: dict, progress: Callable[[dict], None], prior: dict) -> dict:
        """-> {external_id, url, visibility, note}. progress(): kısmi ilerlemeyi (container id vb.) kalıcı kaydeder."""
        raise NotImplementedError
    def verify(self, external_id: str) -> dict:
        """-> {ok: bool, state: str, note}"""
        raise NotImplementedError
    def metrics(self, external_id: str, published_at: float) -> dict | None: return None
    def account_info(self) -> dict: return {}
