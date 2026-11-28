"""TikTok Content Posting API (Direct Post, FILE_UPLOAD). Kaynak: developers.tiktok.com/doc/content-posting-api-get-started
NOT: Denetimden geçmemiş istemciler yalnızca SELF_ONLY (özel) paylaşabilir; sistem bunu açıkça raporlar, başarılı-herkese-açık gibi göstermez."""
from __future__ import annotations
import time, urllib.parse
from pathlib import Path
import httpx
from ..config import settings
from . import tokens
from .base import Publisher, NotConnected, PublishError, raise_for

API = "https://open.tiktokapis.com"
SCOPES = "user.info.basic,video.publish,video.upload,video.list"


class TikTok(Publisher):
    platform = "tiktok"
    def configured(self): return bool(settings.tiktok_key and settings.tiktok_secret)
    def connected(self): return bool(tokens.get("tiktok").get("refresh_token"))

    def auth_url(self, redirect, state):
        return "https://www.tiktok.com/v2/auth/authorize/?" + urllib.parse.urlencode({"client_key": settings.tiktok_key, "scope": SCOPES, "response_type": "code", "redirect_uri": redirect, "state": state})

    def _tok(self, data: dict):
        r = httpx.post(f"{API}/v2/oauth/token/", data={"client_key": settings.tiktok_key, "client_secret": settings.tiktok_secret, **data}, headers={"Content-Type": "application/x-www-form-urlencoded"}, timeout=30)
        j = raise_for(r, "TikTok token")
        if "access_token" not in j: raise PublishError(f"TikTok token hatası: {j}")
        tokens.put("tiktok", {"access_token": j["access_token"], "refresh_token": j["refresh_token"], "open_id": j.get("open_id"), "expires_at": time.time() + j["expires_in"] - 120})

    def auth_finish(self, code, redirect):
        self._tok({"code": code, "grant_type": "authorization_code", "redirect_uri": redirect}); return {"open_id": tokens.get("tiktok").get("open_id")}

    def refresh(self):
        t = tokens.get("tiktok")
        if not t.get("refresh_token"): raise NotConnected("TikTok yetkilendirilmemiş")
        self._tok({"grant_type": "refresh_token", "refresh_token": t["refresh_token"]}); return True

    def _h(self):
        t = tokens.get("tiktok")
        if not t.get("refresh_token"): raise NotConnected("TikTok yetkilendirilmemiş")
        if time.time() >= t.get("expires_at", 0): self.refresh(); t = tokens.get("tiktok")
        return {"Authorization": f"Bearer {t['access_token']}", "Content-Type": "application/json; charset=UTF-8"}

    def creator_info(self) -> dict:
        return raise_for(httpx.post(f"{API}/v2/post/publish/creator_info/query/", headers=self._h(), timeout=30), "creator_info").get("data", {})

    def account_info(self):
        try: ci = self.creator_info(); return {"name": ci.get("creator_nickname"), "privacy_options": ci.get("privacy_level_options")}
        except Exception as e: return {"error": str(e)[:100]}

    def publish(self, video, cover, content, progress, prior):
        h = self._h(); size = video.stat().st_size
        ci = self.creator_info(); opts = ci.get("privacy_level_options") or ["SELF_ONLY"]
        want = settings.tiktok_privacy if settings.tiktok_privacy in opts else ("SELF_ONLY" if "SELF_ONLY" in opts else opts[0])
        maxd = ci.get("max_video_post_duration_sec")
        if maxd and content.get("_duration", 0) > maxd: raise PublishError(f"Video süresi hesap sınırını aşıyor ({maxd} sn)")
        if prior.get("publish_id"):
            pid = prior["publish_id"]; up = prior.get("upload_url")
        else:
            chunk = size if size <= 64 * 2**20 else 32 * 2**20
            total = max(1, size // chunk)
            body = {"post_info": {"title": content["caption"][:2200], "privacy_level": want, "disable_duet": False, "disable_comment": False, "disable_stitch": False, "video_cover_timestamp_ms": int(content.get("cover_ms", 1000))},
                    "source_info": {"source": "FILE_UPLOAD", "video_size": size, "chunk_size": chunk, "total_chunk_count": total}}
            j = raise_for(httpx.post(f"{API}/v2/post/publish/video/init/", headers=h, json=body, timeout=60), "TikTok init")
            if j.get("error", {}).get("code") not in (None, "ok"): raise PublishError(f"TikTok init: {j['error']}")
            pid, up = j["data"]["publish_id"], j["data"]["upload_url"]
            progress({"publish_id": pid, "upload_url": up, "external_id": pid})
            chunk_n = total
            with video.open("rb") as fh:
                for i in range(chunk_n):
                    start = i * chunk
                    data = fh.read(chunk if i < chunk_n - 1 else size - start)
                    end = start + len(data) - 1
                    try:
                        r = httpx.put(up, content=data, headers={"Content-Type": "video/mp4", "Content-Length": str(len(data)), "Content-Range": f"bytes {start}-{end}/{size}"}, timeout=900)
                    except httpx.HTTPError as e:
                        raise PublishError(f"TikTok yükleme bağlantı hatası: {e}", unknown_state=True)
                    if r.status_code not in (200, 201, 206): raise_for(r, "TikTok yükle")
        st = self._poll(h, pid)
        return {"external_id": pid, "url": None, "visibility": "private" if want == "SELF_ONLY" else "public",
                "note": ("TikTok uygulaması denetlenene kadar paylaşım yalnızca 'Sadece ben' görünür." if want == "SELF_ONLY" else "") + (f" post_id={st.get('post_id')}" if st.get("post_id") else ""), "post_id": st.get("post_id")}

    def _poll(self, h, pid, tries=30) -> dict:
        from ..jobqueue import Retry
        for _ in range(tries):
            j = raise_for(httpx.post(f"{API}/v2/post/publish/status/fetch/", headers=h, json={"publish_id": pid}, timeout=30), "TikTok durum").get("data", {})
            s = j.get("status")
            if s == "PUBLISH_COMPLETE": return {"post_id": (j.get("publicaly_available_post_id") or [None])[0]}
            if s == "FAILED": raise PublishError(f"TikTok yayın başarısız: {j.get('fail_reason')}")
            time.sleep(4)
        raise Retry("TikTok hâlâ işliyor", 120)

    def verify(self, external_id):
        j = raise_for(httpx.post(f"{API}/v2/post/publish/status/fetch/", headers=self._h(), json={"publish_id": external_id}, timeout=30), "TikTok doğrulama").get("data", {})
        return {"ok": j.get("status") == "PUBLISH_COMPLETE", "state": j.get("status"), "note": j.get("fail_reason") or ""}

    def metrics(self, external_id, published_at):
        post_id = None
        # publish_id → post_id eşlemesi için durumdan al
        j = raise_for(httpx.post(f"{API}/v2/post/publish/status/fetch/", headers=self._h(), json={"publish_id": external_id}, timeout=30), "durum").get("data", {})
        ids = j.get("publicaly_available_post_id") or []
        if not ids: return None  # özel/denetimsiz paylaşımlar için ölçüm alınamaz
        r = httpx.post(f"{API}/v2/video/query/", params={"fields": "id,view_count,like_count,comment_count,share_count"}, headers=self._h(), json={"filters": {"video_ids": [str(ids[0])]}}, timeout=30)
        v = (raise_for(r, "TikTok video query").get("data", {}).get("videos") or [None])[0]
        if not v: return None
        return {"views": float(v.get("view_count", 0)), "likes": float(v.get("like_count", 0)), "comments": float(v.get("comment_count", 0)), "shares": float(v.get("share_count", 0))}
