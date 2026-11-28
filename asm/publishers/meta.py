"""Meta Graph API: Facebook Page (Reels API / videos) ve Instagram Content Publishing (REELS, resumable upload). Tek OAuth ile ikisi de bağlanır.
Kaynak: developers.facebook.com/docs/instagram-platform/content-publishing , /docs/video-api/guides/reels-publishing"""
from __future__ import annotations
import time, urllib.parse
from pathlib import Path
import httpx
from ..config import settings
from . import tokens
from .base import Publisher, NotConnected, PublishError, raise_for

SCOPES = ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "publish_video", "read_insights", "instagram_basic", "instagram_content_publish", "instagram_manage_insights", "business_management"]


def G(path: str) -> str:
    return f"https://graph.facebook.com/{settings.meta_ver}/{path.lstrip('/')}"


class MetaAuth:
    @staticmethod
    def configured(): return bool(settings.meta_id and settings.meta_secret)
    @staticmethod
    def auth_url(redirect, state):
        return f"https://www.facebook.com/{settings.meta_ver}/dialog/oauth?" + urllib.parse.urlencode({"client_id": settings.meta_id, "redirect_uri": redirect, "state": state, "scope": ",".join(SCOPES), "response_type": "code"})

    @staticmethod
    def finish(code, redirect) -> dict:
        r = httpx.get(G("oauth/access_token"), params={"client_id": settings.meta_id, "client_secret": settings.meta_secret, "redirect_uri": redirect, "code": code}, timeout=30)
        short = raise_for(r, "Meta token")["access_token"]
        r = httpx.get(G("oauth/access_token"), params={"grant_type": "fb_exchange_token", "client_id": settings.meta_id, "client_secret": settings.meta_secret, "fb_exchange_token": short}, timeout=30)
        j = raise_for(r, "Meta uzun ömürlü token")
        user_token = j["access_token"]
        pages = raise_for(httpx.get(G("me/accounts"), params={"fields": "id,name,access_token,instagram_business_account{id,username}", "access_token": user_token}, timeout=30), "sayfalar").get("data", [])
        if not pages: raise PublishError("Yetkili Facebook Sayfası bulunamadı (sayfa yöneticisi olmalısınız)")
        pg = pages[0]
        ig = pg.get("instagram_business_account") or {}
        tokens.put("meta", {"user_token": user_token, "user_expires_at": time.time() + j.get("expires_in", 5184000) - 3600, "page_id": pg["id"], "page_name": pg["name"], "page_token": pg["access_token"],
                            "ig_user_id": ig.get("id"), "ig_username": ig.get("username"), "pages_available": [{"id": p["id"], "name": p["name"]} for p in pages]})
        return tokens.get("meta")

    @staticmethod
    def refresh():
        t = tokens.get("meta")
        if not t.get("user_token"): raise NotConnected("Meta yetkilendirilmemiş")
        if t.get("user_expires_at", 0) - time.time() > 15 * 86400: return False
        r = httpx.get(G("oauth/access_token"), params={"grant_type": "fb_exchange_token", "client_id": settings.meta_id, "client_secret": settings.meta_secret, "fb_exchange_token": t["user_token"]}, timeout=30)
        j = raise_for(r, "Meta token yenileme")
        tokens.put("meta", {"user_token": j["access_token"], "user_expires_at": time.time() + j.get("expires_in", 5184000) - 3600})
        return True


def _read(video: Path):
    return video.read_bytes()


class Facebook(Publisher):
    platform = "facebook"
    def configured(self): return MetaAuth.configured()
    def connected(self): return bool(tokens.get("meta").get("page_token"))
    def auth_url(self, redirect, state): return MetaAuth.auth_url(redirect, state)
    def auth_finish(self, code, redirect): return {"page": MetaAuth.finish(code, redirect).get("page_name")}
    def refresh(self): return MetaAuth.refresh()
    def account_info(self): t = tokens.get("meta"); return {"name": t.get("page_name"), "id": t.get("page_id")}

    def _t(self):
        t = tokens.get("meta")
        if not t.get("page_token"): raise NotConnected("Facebook Sayfası yetkilendirilmemiş")
        return t

    def publish(self, video, cover, content, progress, prior):
        t = self._t(); pid, tok = t["page_id"], t["page_token"]
        desc = content["caption"]
        if content.get("format") == "reel":
            r = httpx.post(G(f"{pid}/video_reels"), data={"upload_phase": "start", "access_token": tok}, timeout=60)
            j = raise_for(r, "FB reel başlat"); vid, up = j["video_id"], j["upload_url"]
            progress({"external_id": vid})
            r = httpx.post(up, content=_read(video), headers={"Authorization": f"OAuth {tok}", "offset": "0", "file_size": str(video.stat().st_size)}, timeout=900)
            raise_for(r, "FB reel yükle")
            r = httpx.post(G(f"{pid}/video_reels"), data={"upload_phase": "finish", "video_id": vid, "video_state": "PUBLISHED", "description": desc, "access_token": tok}, timeout=60)
            raise_for(r, "FB reel bitir")
        else:
            try:
                with video.open("rb") as fh:
                    files = {"source": (video.name, fh, "video/mp4")}
                    if cover and cover.exists(): files["thumb"] = (cover.name, cover.read_bytes(), "image/jpeg")
                    r = httpx.post(f"https://graph-video.facebook.com/{settings.meta_ver}/{pid}/videos", data={"description": desc, "title": desc.split("\n")[0][:100], "access_token": tok}, files=files, timeout=1800)
            except httpx.HTTPError as e:
                raise PublishError(f"FB yükleme bağlantı hatası: {e}", unknown_state=True)
            vid = raise_for(r, "FB video yükle")["id"]
            progress({"external_id": vid})
        return {"external_id": vid, "url": f"https://www.facebook.com/{pid}/videos/{vid}", "visibility": "public", "note": ""}

    def verify(self, external_id):
        t = self._t()
        r = httpx.get(G(external_id), params={"fields": "status,permalink_url", "access_token": t["page_token"]}, timeout=20)
        j = raise_for(r, "FB doğrulama"); st = (j.get("status") or {}).get("video_status")
        return {"ok": st in ("ready", "published", "upload_complete", "processing"), "state": st, "note": "" if st == "ready" else f"durum: {st}", "url": j.get("permalink_url")}

    def metrics(self, external_id, published_at):
        t = self._t(); out: dict = {}
        r = httpx.get(G(external_id), params={"fields": "views,likes.summary(true).limit(0),comments.summary(true).limit(0)", "access_token": t["page_token"]}, timeout=20)
        j = raise_for(r, "FB istatistik")
        out.update(views=float(j.get("views", 0) or 0), likes=float(j.get("likes", {}).get("summary", {}).get("total_count", 0)), comments=float(j.get("comments", {}).get("summary", {}).get("total_count", 0)))
        try:
            ins = raise_for(httpx.get(G(f"{external_id}/video_insights"), params={"metric": "total_video_avg_time_watched,total_video_views", "access_token": t["page_token"]}, timeout=20), "insights")
            for m in ins.get("data", []):
                v = (m.get("values") or [{}])[0].get("value")
                if m["name"] == "total_video_avg_time_watched" and v is not None: out["avg_view_s"] = float(v) / 1000
        except Exception as e:
            out["_insights_note"] = str(e)[:100]
        return out


class Instagram(Publisher):
    platform = "instagram"
    def configured(self): return MetaAuth.configured()
    def connected(self): t = tokens.get("meta"); return bool(t.get("ig_user_id") and t.get("page_token"))
    def auth_url(self, redirect, state): return MetaAuth.auth_url(redirect, state)
    def auth_finish(self, code, redirect): return {"ig": MetaAuth.finish(code, redirect).get("ig_username")}
    def refresh(self): return MetaAuth.refresh()
    def account_info(self): t = tokens.get("meta"); return {"name": t.get("ig_username"), "id": t.get("ig_user_id")}

    def _t(self):
        t = tokens.get("meta")
        if not t.get("ig_user_id"): raise NotConnected("Instagram Professional hesabı bağlı Facebook Sayfası ile yetkilendirilmemiş")
        return t

    def _container(self, t, video: Path, kind: str, caption: str, extra: dict, progress) -> str:
        tok = t["page_token"]
        data = {"media_type": kind, "upload_type": "resumable", "access_token": tok, **extra}
        if caption: data["caption"] = caption
        cid = raise_for(httpx.post(G(f"{t['ig_user_id']}/media"), data=data, timeout=60), "IG container")["id"]
        progress({"container_id": cid})
        r = httpx.post(f"https://rupload.facebook.com/ig-api-upload/{settings.meta_ver}/{cid}", content=_read(video), headers={"Authorization": f"OAuth {tok}", "offset": "0", "file_size": str(video.stat().st_size)}, timeout=900)
        raise_for(r, "IG video yükle")
        return cid

    def _wait(self, t, cid: str, tries: int = 40):
        from ..jobqueue import Retry
        for _ in range(tries):
            j = raise_for(httpx.get(G(cid), params={"fields": "status_code,status", "access_token": t["page_token"]}, timeout=20), "IG durum")
            sc = j.get("status_code")
            if sc == "FINISHED": return
            if sc in ("ERROR", "EXPIRED"): raise PublishError(f"IG işleme hatası: {j.get('status')}")
            time.sleep(5)
        raise Retry("IG video hâlâ işleniyor", 120)

    def publish(self, video, cover, content, progress, prior):
        t = self._t()
        extra = {"share_to_feed": "true"}
        if content.get("cover_ms") is not None: extra["thumb_offset"] = str(int(content["cover_ms"]))
        cid = prior.get("container_id") or self._container(t, video, "REELS", content["caption"], extra, progress)
        self._wait(t, cid)
        try:
            r = httpx.post(G(f"{t['ig_user_id']}/media_publish"), data={"creation_id": cid, "access_token": t["page_token"]}, timeout=60)
        except httpx.HTTPError as e:
            raise PublishError(f"IG yayınlama bağlantı hatası: {e}", unknown_state=True)
        mid = raise_for(r, "IG yayınla")["id"]
        progress({"external_id": mid})
        note = ""
        if content.get("story") and video.stat().st_size < 100 * 2**20:
            try:
                sc = self._container(t, video, "STORIES", "", {}, lambda d: None); self._wait(t, sc)
                raise_for(httpx.post(G(f"{t['ig_user_id']}/media_publish"), data={"creation_id": sc, "access_token": t["page_token"]}, timeout=60), "IG story")
                note = "Story de paylaşıldı"
            except Exception as e:
                note = f"Story paylaşılamadı: {str(e)[:100]}"
        link = raise_for(httpx.get(G(mid), params={"fields": "permalink", "access_token": t["page_token"]}, timeout=20), "permalink").get("permalink")
        return {"external_id": mid, "url": link, "visibility": "public", "note": note}

    def verify(self, external_id):
        t = self._t()
        j = raise_for(httpx.get(G(external_id), params={"fields": "permalink,media_type", "access_token": t["page_token"]}, timeout=20), "IG doğrulama")
        return {"ok": bool(j.get("permalink")), "state": "published" if j.get("permalink") else "unknown", "note": "", "url": j.get("permalink")}

    def metrics(self, external_id, published_at):
        t = self._t(); out: dict = {}
        r = httpx.get(G(f"{external_id}/insights"), params={"metric": "views,reach,likes,comments,shares,saved,ig_reels_avg_watch_time,ig_reels_video_view_total_time", "access_token": t["page_token"]}, timeout=30)
        j = raise_for(r, "IG insights")
        m = {x["name"]: (x.get("values") or [{}])[0].get("value") for x in j.get("data", [])}
        out.update(views=float(m.get("views") or 0), likes=float(m.get("likes") or 0), comments=float(m.get("comments") or 0), shares=float(m.get("shares") or 0), saves=float(m.get("saved") or 0))
        if m.get("ig_reels_avg_watch_time") is not None: out["avg_view_s"] = float(m["ig_reels_avg_watch_time"]) / 1000
        return out
