"""Yayın akışı: çift paylaşım koruması, belirsiz durum, başarısızlığı başarılı gösterme, resmi API istek akışları (sahte HTTP)."""
import json, time, httpx, pytest
from pathlib import Path
from asm import db, jobqueue as jq, pipeline
from asm.publishers import base, tokens, youtube, tiktok, meta
from asm import publishers
from asm.config import settings


class Fake(base.Publisher):
    platform = "youtube"
    def __init__(self, mode="ok"): self.mode, self.calls = mode, 0; self.connected_ = True
    def configured(self): return True
    def connected(self): return self.connected_
    def publish(self, video, cover, content, progress, prior):
        self.calls += 1
        if self.mode == "unknown": progress({}); raise base.PublishError("bağlantı koptu", unknown_state=True)
        if self.mode == "fatal": raise base.PublishError("400 kötü istek")
        if self.mode == "notconn": raise base.NotConnected("yetki yok")
        progress({"external_id": "VID1"}); return {"external_id": "VID1", "url": "https://x/VID1", "visibility": "public", "note": ""}
    def verify(self, external_id): return {"ok": True, "state": "processed"}


@pytest.fixture
def pub(tmp_path):
    (tmp_path / "v.mp4").write_bytes(b"x" * 100)
    vid = db.ex("INSERT INTO videos(sha256,filename,created_at) VALUES('h','a.mp4',0)")
    db.ex("INSERT INTO renders(video_id,platform,variant,path,cover_path) VALUES(?,?,?,?,?)", (vid, "youtube", "vertical", str(tmp_path / "v.mp4"), None))
    pid = db.ex("INSERT INTO publications(video_id,platform,state,scheduled_at,content) VALUES(?,?,?,?,?)", (vid, "youtube", "scheduled", time.time(), json.dumps({"title": "t", "description": "d", "tags": []})))
    return pid


def live(monkeypatch, fake):
    settings.dry_run = False
    monkeypatch.setattr(pipeline, "get_pub", lambda pl: fake)


def test_dry_run_never_marks_published(pub):
    pipeline.h_publish({"pub_id": pub})
    assert db.q1("SELECT state FROM publications WHERE id=?", (pub,))["state"] == "dry_run_done"


def test_no_double_publish(pub, monkeypatch):
    f = Fake(); live(monkeypatch, f)
    pipeline.h_publish({"pub_id": pub}); pipeline.h_publish({"pub_id": pub}); pipeline.h_publish({"pub_id": pub})
    assert f.calls == 1
    assert db.q1("SELECT state FROM publications WHERE id=?", (pub,))["state"] == "verifying"
    db.ex("UPDATE jobs SET run_at=0 WHERE kind='verify'")
    while jq.run_one(): pass
    r = db.q1("SELECT state,verified FROM publications WHERE id=?", (pub,))
    assert r["state"] == "published" and r["verified"] == 1
    assert db.q1("SELECT COUNT(*) n FROM jobs WHERE kind='metrics'")["n"] == 4


def test_unknown_state_stops_and_asks_human(pub, monkeypatch):
    f = Fake("unknown"); live(monkeypatch, f)
    pipeline.h_publish({"pub_id": pub})
    r = db.q1("SELECT state,error FROM publications WHERE id=?", (pub,))
    assert r["state"] == "needs_review" and "YOK" in r["error"]
    pipeline.h_publish({"pub_id": pub}); assert f.calls == 1


def test_failure_not_shown_as_success(pub, monkeypatch):
    f = Fake("fatal"); live(monkeypatch, f)
    pipeline.h_publish({"pub_id": pub})
    assert db.q1("SELECT state FROM publications WHERE id=?", (pub,))["state"] == "failed"


def test_not_connected_gives_manual_package(pub, monkeypatch):
    f = Fake(); f.connected_ = False; live(monkeypatch, f)
    pipeline.h_publish({"pub_id": pub})
    assert db.q1("SELECT state FROM publications WHERE id=?", (pub,))["state"] == "manual_ready" and f.calls == 0
    assert list(settings.manual.rglob("TALIMAT.txt"))


def test_retry_after_crash_reuses_upload(pub, monkeypatch):
    f = Fake(); live(monkeypatch, f)
    db.kv_set(f"progress:{pub}", {"external_id": "VID1"})       # önceki deneme yüklemiş, sonra çökmüş
    pipeline.h_publish({"pub_id": pub})
    assert f.calls == 0 and db.q1("SELECT state,external_id FROM publications WHERE id=?", (pub,))["external_id"] == "VID1"


# ---------------- resmi API istek akışı (sahte sunucu; CANLI API ile test EDİLMEDİ) ----------------
class Router:
    def __init__(self, routes): self.routes, self.log = routes, []
    def __call__(self, method):
        def f(url, **kw):
            self.log.append((method, url, kw))
            for (m, frag), resp in self.routes.items():
                if m == method and frag in url:
                    return resp(kw) if callable(resp) else resp
            raise AssertionError(f"beklenmeyen istek {method} {url}")
        return f


def R(status=200, js=None, headers=None):
    return httpx.Response(status, json=js if js is not None else {}, headers=headers or {}, request=httpx.Request("GET", "http://x"))


def test_youtube_resumable_flow(tmp_path, monkeypatch):
    settings.google_id, settings.google_secret = "id", "sec"
    tokens.put("youtube", {"access_token": "AT", "refresh_token": "RT", "expires_at": time.time() + 999})
    v = tmp_path / "v.mp4"; v.write_bytes(b"0" * 1000); cover = tmp_path / "c.jpg"; cover.write_bytes(b"jpg")
    rt = Router({("POST", "upload/youtube/v3/videos"): R(200, {}, {"Location": "https://up/session"}), ("PUT", "https://up/session"): R(200, {"id": "YT123", "status": {"privacyStatus": "public"}}),
                 ("POST", "thumbnails/set"): R(200, {})})
    for m in ("post", "put", "get"): monkeypatch.setattr(httpx, m, rt(m.upper()))
    prog = []
    res = youtube.YouTube().publish(v, cover, {"title": "T", "description": "D", "tags": ["a"], "is_short": True}, prog.append, {})
    assert res["external_id"] == "YT123" and res["url"] == "https://youtu.be/YT123"
    init = rt.log[0][2]["json"]; assert init["snippet"]["title"] == "T" and "#Shorts" in init["snippet"]["description"] and init["status"]["selfDeclaredMadeForKids"] is False
    assert {"upload_url": "https://up/session"} in prog and {"external_id": "YT123"} in prog


def test_youtube_token_refresh(monkeypatch):
    settings.google_id, settings.google_secret = "id", "sec"
    tokens.put("youtube", {"access_token": "old", "refresh_token": "RT", "expires_at": 0})
    monkeypatch.setattr(httpx, "post", Router({("POST", "oauth2.googleapis.com/token"): R(200, {"access_token": "new", "expires_in": 3600})})("POST"))
    youtube.YouTube()._h(); assert tokens.get("youtube")["access_token"] == "new" and tokens.get("youtube")["refresh_token"] == "RT"


def test_tiktok_private_when_unaudited(tmp_path, monkeypatch):
    settings.tiktok_key, settings.tiktok_secret, settings.tiktok_privacy = "k", "s", "PUBLIC_TO_EVERYONE"
    tokens.put("tiktok", {"access_token": "AT", "refresh_token": "RT", "expires_at": time.time() + 999})
    v = tmp_path / "v.mp4"; v.write_bytes(b"0" * 2000)
    rt = Router({("POST", "creator_info/query"): R(200, {"data": {"privacy_level_options": ["SELF_ONLY"]}}),
                 ("POST", "video/init"): R(200, {"data": {"publish_id": "P1", "upload_url": "https://up/t"}, "error": {"code": "ok"}}), ("PUT", "https://up/t"): R(201),
                 ("POST", "status/fetch"): R(200, {"data": {"status": "PUBLISH_COMPLETE", "publicaly_available_post_id": []}})})
    for m in ("post", "put"): monkeypatch.setattr(httpx, m, rt(m.upper()))
    monkeypatch.setattr("time.sleep", lambda s: None)
    res = tiktok.TikTok().publish(v, None, {"caption": "c"}, lambda d: None, {})
    assert res["visibility"] == "private" and "yalnızca" in res["note"].lower()                 # herkese açık gibi gösterilmez
    init = [c for c in rt.log if "video/init" in c[1]][0][2]["json"]; assert init["post_info"]["privacy_level"] == "SELF_ONLY" and init["source_info"]["video_size"] == 2000


def test_instagram_resumable_reel(tmp_path, monkeypatch):
    settings.meta_id, settings.meta_secret = "i", "s"
    tokens.put("meta", {"page_token": "PT", "page_id": "PG", "ig_user_id": "IG1", "user_token": "U", "user_expires_at": time.time() + 9e6})
    v = tmp_path / "v.mp4"; v.write_bytes(b"0" * 500)
    rt = Router({("POST", "IG1/media_publish"): R(200, {"id": "M1"}), ("POST", "IG1/media"): R(200, {"id": "C1"}), ("POST", "rupload.facebook.com"): R(200, {"success": True}),
                 ("GET", "/C1"): R(200, {"status_code": "FINISHED"}), ("GET", "/M1"): R(200, {"permalink": "https://instagram.com/reel/abc"})})
    for m in ("post", "get"): monkeypatch.setattr(httpx, m, rt(m.upper()))
    res = meta.Instagram().publish(v, None, {"caption": "cap", "cover_ms": 1000}, lambda d: None, {})
    assert res["external_id"] == "M1" and res["url"].endswith("abc")
    create = [c for c in rt.log if c[1].endswith("IG1/media")][0][2]["data"]
    assert create["media_type"] == "REELS" and create["upload_type"] == "resumable" and create["thumb_offset"] == "1000"
