"""YouTube Data API v3 (resumable upload) + YouTube Analytics API. Kaynak: developers.google.com/youtube/v3
NOT: 28.07.2020 sonrası oluşturulan doğrulanmamış API projelerinin yüklediği videolar 'özel' kilitlenir (API denetimi gerekir)."""
from __future__ import annotations
import time, urllib.parse
from pathlib import Path
import httpx
from ..config import settings
from . import tokens
from .base import Publisher, NotConnected, PublishError, raise_for
from .. import db

SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly", "https://www.googleapis.com/auth/yt-analytics.readonly"]
CHUNK = 8 * 1024 * 1024


class YouTube(Publisher):
    platform = "youtube"
    def configured(self): return bool(settings.google_id and settings.google_secret)
    def connected(self): return bool(tokens.get("youtube").get("refresh_token"))

    def auth_url(self, redirect, state):
        q = {"client_id": settings.google_id, "redirect_uri": redirect, "response_type": "code", "scope": " ".join(SCOPES), "access_type": "offline", "prompt": "consent", "state": state}
        return "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode(q)

    def auth_finish(self, code, redirect):
        r = httpx.post("https://oauth2.googleapis.com/token", data={"code": code, "client_id": settings.google_id, "client_secret": settings.google_secret, "redirect_uri": redirect, "grant_type": "authorization_code"}, timeout=30)
        j = raise_for(r, "YouTube token")
        tokens.put("youtube", {"access_token": j["access_token"], "refresh_token": j.get("refresh_token") or tokens.get("youtube").get("refresh_token"), "expires_at": time.time() + j["expires_in"] - 60})
        return self.account_info()

    def refresh(self):
        t = tokens.get("youtube")
        if not t.get("refresh_token"): raise NotConnected("YouTube yetkilendirilmemiş")
        r = httpx.post("https://oauth2.googleapis.com/token", data={"client_id": settings.google_id, "client_secret": settings.google_secret, "refresh_token": t["refresh_token"], "grant_type": "refresh_token"}, timeout=30)
        j = raise_for(r, "YouTube token yenileme")
        tokens.put("youtube", {"access_token": j["access_token"], "expires_at": time.time() + j["expires_in"] - 60})
        return True

    def _h(self):
        t = tokens.get("youtube")
        if not t.get("refresh_token"): raise NotConnected("YouTube yetkilendirilmemiş")
        if time.time() >= t.get("expires_at", 0): self.refresh(); t = tokens.get("youtube")
        return {"Authorization": f"Bearer {t['access_token']}"}

    def account_info(self):
        try:
            r = httpx.get("https://www.googleapis.com/youtube/v3/channels", params={"part": "snippet,statistics", "mine": "true"}, headers=self._h(), timeout=20)
            it = (raise_for(r, "kanal").get("items") or [{}])[0]
            return {"name": it.get("snippet", {}).get("title"), "id": it.get("id"), "subs": it.get("statistics", {}).get("subscriberCount")}
        except Exception as e:
            return {"error": str(e)[:100]}

    def publish(self, video: Path, cover, content, progress, prior):
        h = self._h()
        size = video.stat().st_size
        desc = content.get("description", "")
        if content.get("is_short") and "#shorts" not in desc.lower(): desc += "\n#Shorts"
        privacy = db.kv_get("yt_privacy", "public")
        body = {"snippet": {"title": content["title"], "description": desc, "tags": content.get("tags", []), "categoryId": "22", "defaultLanguage": settings.language},
                "status": {"privacyStatus": privacy, "selfDeclaredMadeForKids": False}}
        if prior.get("upload_url"):
            upload_url = prior["upload_url"]
        else:
            r = httpx.post("https://www.googleapis.com/upload/youtube/v3/videos", params={"uploadType": "resumable", "part": "snippet,status"}, json=body,
                           headers={**h, "X-Upload-Content-Length": str(size), "X-Upload-Content-Type": "video/mp4"}, timeout=60)
            if r.status_code >= 400: raise_for(r, "YouTube başlatma")
            upload_url = r.headers["Location"]
            progress({"upload_url": upload_url})
        sent, res = 0, None
        with video.open("rb") as fh:
            while sent < size:
                chunk = fh.read(CHUNK)
                end = sent + len(chunk) - 1
                try:
                    r = httpx.put(upload_url, content=chunk, headers={"Content-Length": str(len(chunk)), "Content-Range": f"bytes {sent}-{end}/{size}", "Content-Type": "video/mp4"}, timeout=300)
                except httpx.HTTPError as e:
                    raise PublishError(f"YouTube yükleme bağlantı hatası: {e}", unknown_state=(sent + len(chunk) >= size))
                if r.status_code in (200, 201):
                    res = r.json(); break
                if r.status_code == 308:
                    sent = end + 1; continue
                raise_for(r, "YouTube yükleme")
        if not res or "id" not in res:
            raise PublishError("YouTube yükleme tamamlandı ama video kimliği alınamadı", unknown_state=True)
        vid = res["id"]
        progress({"external_id": vid})
        note = ""
        if cover and cover.exists():
            try:
                r = httpx.post("https://www.googleapis.com/upload/youtube/v3/thumbnails/set", params={"videoId": vid}, content=cover.read_bytes(), headers={**h, "Content-Type": "image/jpeg"}, timeout=60)
                raise_for(r, "thumbnail")
            except Exception as e:
                note = f"Thumbnail ayarlanamadı (hesap doğrulaması gerekebilir): {str(e)[:100]}"
        return {"external_id": vid, "url": f"https://youtu.be/{vid}", "visibility": res.get("status", {}).get("privacyStatus", privacy), "note": note}

    def verify(self, external_id):
        r = httpx.get("https://www.googleapis.com/youtube/v3/videos", params={"part": "status,processingDetails", "id": external_id}, headers=self._h(), timeout=20)
        it = (raise_for(r, "doğrulama").get("items") or [None])[0]
        if not it: return {"ok": False, "state": "not_found", "note": "Video kanalda bulunamadı"}
        st = it["status"]
        if st.get("uploadStatus") in ("failed", "rejected"): return {"ok": False, "state": st["uploadStatus"], "note": st.get("failureReason") or st.get("rejectionReason", "")}
        return {"ok": True, "state": st.get("uploadStatus"), "visibility": st.get("privacyStatus"), "note": "" if st.get("privacyStatus") == "public" else f"Görünürlük: {st.get('privacyStatus')} (API denetimi/ayar)"}

    def metrics(self, external_id, published_at):
        h = self._h()
        out: dict = {}
        d = httpx.get("https://www.googleapis.com/youtube/v3/videos", params={"part": "statistics", "id": external_id}, headers=h, timeout=20)
        it = (raise_for(d, "istatistik").get("items") or [None])[0]
        if it:
            s = it["statistics"]; out.update(views=float(s.get("viewCount", 0)), likes=float(s.get("likeCount", 0)), comments=float(s.get("commentCount", 0)))
        try:
            day = lambda t: time.strftime("%Y-%m-%d", time.gmtime(t))
            a = httpx.get("https://youtubeanalytics.googleapis.com/v2/reports", headers=h, timeout=30, params={
                "ids": "channel==MINE", "startDate": day(published_at - 86400), "endDate": day(time.time()), "filters": f"video=={external_id}",
                "metrics": "views,averageViewDuration,averageViewPercentage,likes,comments,shares,subscribersGained"})
            j = raise_for(a, "analytics")
            if j.get("rows"):
                c = [x["name"] for x in j["columnHeaders"]]; row = dict(zip(c, j["rows"][0]))
                out.update(views=float(row["views"]), avg_view_s=float(row["averageViewDuration"]), view_pct=float(row["averageViewPercentage"]), likes=float(row["likes"]), comments=float(row["comments"]), shares=float(row["shares"]), followers_gained=float(row["subscribersGained"]))
        except Exception as e:
            out["_analytics_note"] = f"Analytics API alınamadı: {str(e)[:100]}"
        return out or None
