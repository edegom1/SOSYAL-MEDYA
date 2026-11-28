from __future__ import annotations
import json, secrets, shutil, subprocess, time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from .. import db, director, jobqueue as jq, learning, llm, pipeline, scheduler, strategy
from .. import __version__
from ..config import ROOT, settings
from ..publishers import all_platforms, get as get_pub, tokens

HERE = Path(__file__).parent
security = HTTPBasic(auto_error=False)


def auth(creds: HTTPBasicCredentials | None = Depends(security)):
    if not settings.panel_password: return
    if not creds or not secrets.compare_digest(creds.password, settings.panel_password):
        raise HTTPException(401, headers={"WWW-Authenticate": "Basic"})


app = FastAPI(title="Otonom Sosyal Medya Ajansı", dependencies=[Depends(auth)])
app.mount("/static", StaticFiles(directory=HERE / "static"), name="static")
T = Jinja2Templates(directory=str(HERE / "templates"))
TZ = ZoneInfo(settings.tz)
STATE_TR = {"planned": "planlandı", "scheduled": "takvimde", "publishing": "yayınlanıyor", "verifying": "doğrulanıyor", "published": "yayında ✓", "failed": "BAŞARISIZ", "awaiting_approval": "onay bekliyor",
            "dry_run_done": "kuru çalıştırma (yayınlanmadı)", "manual_ready": "manuel paket hazır", "needs_review": "İNSAN KONTROLÜ"}
T.env.filters["dt"] = lambda ts: datetime.fromtimestamp(ts, TZ).strftime("%d.%m.%Y %H:%M") if ts else "—"
T.env.filters["pj"] = lambda o: json.dumps(o, ensure_ascii=False, indent=2)
T.env.filters["st"] = lambda s: STATE_TR.get(s, s)
T.env.filters["jl"] = lambda s: db.jload(s, {})
T.env.globals.update(STAGES=pipeline.STAGES, STAGE_TR={"detected": "Algılandı", "analysis": "Analiz", "research": "Araştırma", "strategy": "Strateji", "editing": "Düzenleme", "scheduling": "Takvim", "publishing": "Yayın", "monitoring": "İzleme", "learning": "Öğrenme"})
NAV = [("/", "Genel Bakış"), ("/videos", "Video Arşivi"), ("/calendar", "Yayın Takvimi"), ("/platform/instagram", "Instagram"), ("/platform/facebook", "Facebook"), ("/platform/youtube", "YouTube"), ("/platform/tiktok", "TikTok"),
       ("/trends", "Trend Araştırmaları"), ("/competitors", "Rakip Analizi"), ("/strategy", "AI Strateji Merkezi"), ("/reports", "Performans Raporları"), ("/settings", "Sistem Ayarları"), ("/system", "GitHub ve Sistem Durumu")]


def page(request: Request, name: str, **ctx):
    ctx.update(nav=NAV, path=request.url.path, dry=settings.dry_run, version=__version__)
    return T.TemplateResponse(request, name, ctx)


def videos_rows(limit=50):
    rows = [dict(r) for r in db.q("SELECT * FROM videos ORDER BY id DESC LIMIT ?", (limit,))]
    for r in rows:
        r["pubs"] = [dict(p) for p in db.q("SELECT id,platform,state FROM publications WHERE video_id=?", (r["id"],))]
        r["approvals"] = db.jload(r["needs_approval"], {})
    return rows


@app.get("/", response_class=HTMLResponse)
def home(request: Request):
    stats = {"videos": db.q1("SELECT COUNT(*) n FROM videos")["n"], "published": db.q1("SELECT COUNT(*) n FROM publications WHERE state='published'")["n"],
             "scheduled": db.q1("SELECT COUNT(*) n FROM publications WHERE state='scheduled'")["n"], "attention": db.q1("SELECT COUNT(*) n FROM publications WHERE state IN ('failed','needs_review','awaiting_approval')")["n"]}
    last = db.q1("SELECT * FROM videos ORDER BY id DESC LIMIT 1")
    detail = video_detail_ctx(last["id"]) if last else None
    perf = [dict(r) for r in db.q("SELECT p.platform,p.id,m.views,m.engagement_rate FROM publications p JOIN metrics m ON m.publication_id=p.id AND m.id=(SELECT MAX(id) FROM metrics WHERE publication_id=p.id) ORDER BY m.fetched_at DESC LIMIT 6")]
    events = [dict(r) for r in db.q("SELECT * FROM events ORDER BY id DESC LIMIT 12")]
    return page(request, "home.html", stats=stats, videos=videos_rows(8), detail=detail, perf=perf, events=events, queue=jq.stats(), watch=str(settings.watch_dir))


@app.get("/partial/videos", response_class=HTMLResponse)
def partial_videos(request: Request): return page(request, "_videos.html", videos=videos_rows(8))


@app.post("/upload")
async def upload(file: UploadFile = File(...), topic: str = Form(""), keywords: str = Form("")):
    name = Path(file.filename or "video.mp4").name
    if Path(name).suffix.lower() not in pipeline.VIDEO_EXT: raise HTTPException(400, "Desteklenmeyen dosya türü")
    tmp = settings.watch_dir / f".{name}.upload"
    with tmp.open("wb") as f: shutil.copyfileobj(file.file, f)
    dest = settings.watch_dir / name
    if topic or keywords:
        dest.with_suffix(".json").write_text(json.dumps({"topic": topic or None, "keywords": [k.strip() for k in keywords.split(",") if k.strip()]}, ensure_ascii=False), encoding="utf-8")
    tmp.replace(dest)   # tamamlanınca ad değişir → izleyici yarım dosyayı almaz
    return RedirectResponse("/", 303)


def video_detail_ctx(vid: int):
    v = db.q1("SELECT * FROM videos WHERE id=?", (vid,))
    if not v: return None
    v = dict(v)
    st = pipeline.get_strategy(vid); an = pipeline.get_analysis(vid)
    pubs = [dict(p) | {"c": db.jload(p["content"], {})} for p in db.q("SELECT * FROM publications WHERE video_id=? ORDER BY scheduled_at", (vid,))]
    res = [dict(r) | {"data": db.jload(r["data"], [])} for r in db.q("SELECT * FROM research WHERE video_id=?", (vid,))]
    rn = {r["platform"]: dict(r) | {"spec": db.jload(r["spec"], {})} for r in db.q("SELECT * FROM renders WHERE video_id=?", (vid,))}
    ev = [dict(r) for r in db.q("SELECT * FROM events WHERE video_id=? ORDER BY id", (vid,))]
    return {"v": v, "st": st, "an": an, "pubs": pubs, "res": res, "rn": rn, "ev": ev, "approvals": db.jload(v["needs_approval"], {})}


@app.get("/videos", response_class=HTMLResponse)
def videos(request: Request): return page(request, "videos.html", videos=videos_rows(300))


@app.get("/videos/{vid}", response_class=HTMLResponse)
def video(request: Request, vid: int):
    d = video_detail_ctx(vid)
    if not d: raise HTTPException(404)
    return page(request, "video.html", d=d)


@app.get("/media/{vid}/{platform}/{kind}")
def media(vid: int, platform: str, kind: str):
    r = db.q1("SELECT path,cover_path FROM renders WHERE video_id=? AND platform=?", (vid, platform))
    if not r: raise HTTPException(404)
    p = Path(r["path"] if kind == "video" else r["cover_path"])
    if not p.exists(): raise HTTPException(404)
    return FileResponse(p)


@app.post("/videos/{vid}/retry")
def retry(vid: int): pipeline.retry_video(vid); return RedirectResponse(f"/videos/{vid}", 303)


@app.post("/publication/{pid}/approve")
def approve(pid: int):
    pipeline.approve(pid); r = db.q1("SELECT video_id FROM publications WHERE id=?", (pid,)); return RedirectResponse(f"/videos/{r['video_id']}" if r else "/", 303)


@app.post("/publication/{pid}/reject")
def reject(pid: int):
    r = db.q1("SELECT video_id FROM publications WHERE id=?", (pid,))
    db.ex("UPDATE publications SET state='failed', error='Kullanıcı reddetti' WHERE id=? AND state='awaiting_approval'", (pid,)); return RedirectResponse(f"/videos/{r['video_id']}" if r else "/", 303)


@app.post("/publication/{pid}/resolve")
def resolve(pid: int, outcome: str = Form(...)):
    """needs_review durumundaki yayını insan çözer: 'published' (platformda var) veya 'failed' (yok → yeniden denenebilir)."""
    r = db.q1("SELECT * FROM publications WHERE id=?", (pid,))
    if r and r["state"] == "needs_review":
        if outcome == "exists": db.ex("UPDATE publications SET state='published', verified=0, published_at=?, error='Kullanıcı platformda mevcut olduğunu bildirdi (API doğrulaması yok)' WHERE id=?", (time.time(), pid))
        else:
            db.kv_set(f"progress:{pid}", {}); db.ex("UPDATE publications SET state='scheduled', error=NULL WHERE id=?", (pid,))
            db.ex("DELETE FROM jobs WHERE dedupe_key=?", (f"publish:{pid}",)); jq.enqueue("publish", {"pub_id": pid}, dedupe_key=f"publish:{pid}", max_attempts=6)
    return RedirectResponse(f"/videos/{r['video_id']}" if r else "/", 303)


@app.get("/calendar", response_class=HTMLResponse)
def calendar(request: Request):
    pubs = [dict(p) | {"title": (db.jload(p["content"], {}).get("title") or db.jload(p["content"], {}).get("caption", ""))[:70], "why": db.jload(p["content"], {}).get("_timing", {})} for p in
            db.q("SELECT p.*, v.filename FROM publications p JOIN videos v ON v.id=p.video_id ORDER BY p.scheduled_at DESC LIMIT 200")]
    return page(request, "calendar.html", pubs=pubs, weekly=director.weekly_calendar())


@app.get("/platform/{pl}", response_class=HTMLResponse)
def platform(request: Request, pl: str):
    if pl not in all_platforms(): raise HTTPException(404)
    api = get_pub(pl)
    rows = [dict(r) for r in db.q("""SELECT p.id,p.state,p.url,p.published_at,p.hook_type,p.video_id,m.* FROM publications p LEFT JOIN metrics m ON m.publication_id=p.id AND m.id=(SELECT MAX(id) FROM metrics WHERE publication_id=p.id)
                                     WHERE p.platform=? ORDER BY p.id DESC LIMIT 100""", (pl,))]
    learned = [dict(r) for r in db.q("SELECT category,key,n,score FROM learnings WHERE platform=? ORDER BY category,score DESC", (pl,))]
    info = {}
    if api.connected():
        try: info = api.account_info()
        except Exception as e: info = {"error": str(e)[:100]}
    return page(request, "platform.html", pl=pl, rows=rows, learned=learned, configured=api.configured(), connected=api.connected(), info=info, n_measured=learning.sufficiency().get(pl, 0), min_pubs=learning.MIN_PUBS)


@app.get("/trends", response_class=HTMLResponse)
def trends(request: Request):
    return page(request, "trends.html", cache=db.kv_get("trend_cache"), notes=db.kv_get("manual_research_notes", []))


@app.post("/trends/refresh")
def trends_refresh(): director.refresh_trends(); return RedirectResponse("/trends", 303)


@app.post("/trends/note")
def trends_note(source: str = Form(...), note: str = Form(...)):
    n = db.kv_get("manual_research_notes", []); n.insert(0, {"source": source, "note": note, "ts": time.time()}); db.kv_set("manual_research_notes", n[:100]); return RedirectResponse("/trends", 303)


@app.get("/competitors", response_class=HTMLResponse)
def competitors(request: Request):
    from .. import research
    return page(request, "competitors.html", comps=[dict(r) for r in db.q("SELECT * FROM competitors ORDER BY platform,handle")], yt=research.youtube_competitors() if settings.youtube_api_key else None)


@app.post("/competitors/add")
def comp_add(platform: str = Form(...), handle: str = Form(...), notes: str = Form("")):
    db.ex("INSERT OR REPLACE INTO competitors(platform,handle,notes,updated_at) VALUES(?,?,?,?)", (platform, handle.strip(), notes, time.time())); return RedirectResponse("/competitors", 303)


@app.post("/competitors/{cid}/delete")
def comp_del(cid: int): db.ex("DELETE FROM competitors WHERE id=?", (cid,)); return RedirectResponse("/competitors", 303)


@app.get("/strategy", response_class=HTMLResponse)
def strat(request: Request):
    return page(request, "strategy.html", ideas=[dict(r) for r in db.q("SELECT * FROM ideas ORDER BY id DESC LIMIT 40")], weekly=director.weekly_calendar(), hooks=learning.hook_bias(),
                llm_on=llm.available(), channel=strategy.channel_profile())


@app.post("/strategy/propose")
def strat_propose(): director.propose(); return RedirectResponse("/strategy", 303)


@app.post("/strategy/idea/{iid}/{status}")
def idea_status(iid: int, status: str):
    if status in ("proposed", "accepted", "rejected", "done"): db.ex("UPDATE ideas SET status=? WHERE id=?", (status, iid))
    return RedirectResponse("/strategy", 303)


@app.get("/reports", response_class=HTMLResponse)
def reports(request: Request, days: int = 7):
    files = sorted(settings.reports.glob("*.md"), reverse=True)[:20]
    return page(request, "reports.html", live=learning.report(days), days=days, files=[f.name for f in files])


@app.post("/reports/generate")
def reports_gen(days: int = Form(7)): jq.enqueue("report", {"days": days}); return RedirectResponse("/reports", 303)


@app.get("/reports/file/{name}", response_class=HTMLResponse)
def report_file(request: Request, name: str):
    p = settings.reports / Path(name).name
    if not p.exists(): raise HTTPException(404)
    return page(request, "reports.html", live=p.read_text(encoding="utf-8"), days=0, files=[f.name for f in sorted(settings.reports.glob("*.md"), reverse=True)[:20]])


@app.get("/settings", response_class=HTMLResponse)
def settings_page(request: Request):
    accounts = []
    for pl in all_platforms():
        a = get_pub(pl); accounts.append({"pl": pl, "configured": a.configured(), "connected": a.connected()})
    return page(request, "settings.html", channel=strategy.channel_profile(), policy=pipeline.policy(), accounts=accounts, yt_privacy=db.kv_get("yt_privacy", "public"), llm_on=llm.available(), llm_cost=llm.month_cost(), budget=settings.llm_budget,
                redirect=settings.public_base_url, watch=str(settings.watch_dir), tiktok_privacy=settings.tiktok_privacy)


@app.post("/settings/channel")
def set_channel(name: str = Form(""), niche: str = Form(""), tone: str = Form(""), language: str = Form("tr"), forbidden: str = Form(""), cta: str = Form(""), posts_per_week: int = Form(3)):
    db.kv_set("channel_profile", {"name": name, "niche": niche, "tone": tone, "language": language, "forbidden": [f.strip() for f in forbidden.split(",") if f.strip()], "cta": cta, "posts_per_week": posts_per_week}); return RedirectResponse("/settings", 303)


@app.post("/settings/policy")
def set_policy(auto_publish: str = Form("off"), approval_when_heuristic: str = Form("off"), trim_silence: str = Form("off"), yt_privacy: str = Form("public")):
    db.kv_set("policy", {"auto_publish": auto_publish == "on", "approval_when_heuristic": approval_when_heuristic == "on", "trim_silence": trim_silence == "on", "story": True})
    db.kv_set("yt_privacy", yt_privacy if yt_privacy in ("public", "unlisted", "private") else "public"); return RedirectResponse("/settings", 303)


KEY = {"youtube": "youtube", "instagram": "meta", "facebook": "meta", "tiktok": "tiktok"}


@app.get("/auth/{pl}/start")
def auth_start(pl: str):
    if pl not in KEY: raise HTTPException(404)
    api = get_pub(pl)
    if not api.configured(): raise HTTPException(400, f"{pl} için uygulama anahtarları .env içinde tanımlı değil")
    state = secrets.token_urlsafe(16); db.kv_set(f"oauth_state:{state}", {"pl": pl, "ts": time.time()})
    return RedirectResponse(api.auth_url(f"{settings.public_base_url}/auth/{KEY[pl]}/callback", state))


@app.get("/auth/{key}/callback")
def auth_cb(key: str, code: str = "", state: str = "", error: str = ""):
    st = db.kv_get(f"oauth_state:{state}")
    if not st or time.time() - st["ts"] > 900 or KEY.get(st["pl"]) != key: raise HTTPException(400, "Geçersiz/süresi dolmuş OAuth durumu")
    db.ex("DELETE FROM kv WHERE key=?", (f"oauth_state:{state}",))
    if error or not code: raise HTTPException(400, f"Yetkilendirme reddedildi: {error}")
    try: get_pub(st["pl"]).auth_finish(code, f"{settings.public_base_url}/auth/{key}/callback")
    except Exception as e: raise HTTPException(400, f"Token alınamadı: {str(e)[:300]}")
    return RedirectResponse("/settings", 303)


@app.post("/auth/{pl}/disconnect")
def auth_disc(pl: str): tokens.delete(KEY[pl]); return RedirectResponse("/settings", 303)


def _sh(cmd: list[str]) -> str:
    try: return subprocess.run(cmd, capture_output=True, text=True, timeout=10, cwd=ROOT).stdout.strip()
    except Exception as e: return f"(alınamadı: {type(e).__name__})"


@app.get("/system", response_class=HTMLResponse)
def system(request: Request):
    git = {"remote": _sh(["git", "remote", "-v"]) or "(uzak depo tanımlı değil)", "last": _sh(["git", "log", "-1", "--format=%h %s (%cd)", "--date=short"]), "tag": _sh(["git", "describe", "--tags", "--abbrev=0"]) or "(etiket yok)",
           "dirty": bool(_sh(["git", "status", "--porcelain"])), "branch": _sh(["git", "branch", "--show-current"]), "gh": _sh(["gh", "auth", "status"]) if shutil.which("gh") else "gh kurulu değil"}
    usage = shutil.disk_usage(settings.data_dir)
    failed = [dict(r) for r in db.q("SELECT kind,last_error,finished_at FROM jobs WHERE status='failed' ORDER BY id DESC LIMIT 10")]
    return page(request, "system.html", git=git, queue=jq.stats(), failed=failed, disk=usage, ffmpeg=_sh(["ffmpeg", "-version"]).splitlines()[:1], backups=sorted(p.name for p in settings.backups.glob("*.db"))[-5:],
                logs=Path(settings.logs / "asm.log").read_text(encoding="utf-8", errors="replace").splitlines()[-30:] if (settings.logs / "asm.log").exists() else [], data_dir=str(settings.data_dir))


@app.post("/system/backup")
def sys_backup(): scheduler.backup_db(); return RedirectResponse("/system", 303)


@app.get("/api/status")
def api_status():
    return JSONResponse({"queue": jq.stats(), "videos": [{"id": v["id"], "status": v["status"], "stage": v["stage"]} for v in videos_rows(20)], "dry_run": settings.dry_run})
