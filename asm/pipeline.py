"""Uçtan uca iş akışı: tespit → analiz → araştırma → strateji → düzenleme → takvim → yayın → doğrulama → ölçüm → öğrenme.
Her adım ayrı kalıcı iş (job); çökme/yeniden başlatmada kaldığı yerden devam eder."""
from __future__ import annotations
import hashlib, json, os, shutil, stat, time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from . import analysis, db, editor, jobqueue as jq, learning, log, research, safety, strategy, timing
from .config import ROOT, settings
from .jobqueue import Fatal, Retry, register
from .publishers import NotConnected, PublishError, all_platforms, get as get_pub
from .publishers import manual

L = log.get("pipeline")
STAGES = ["detected", "analysis", "research", "strategy", "editing", "scheduling", "publishing", "monitoring", "learning"]
VIDEO_EXT = {".mp4", ".mov", ".mkv", ".avi", ".webm", ".m4v"}


def policy() -> dict:
    return db.kv_get("policy", {"auto_publish": True, "approval_when_heuristic": True, "trim_silence": True, "story": True})


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()


def ingest(path: Path) -> int | None:
    """Yeni videoyu kaydeder (içerik özetiyle tekilleştirir), orijinali salt-okunur saklar, analizi kuyruğa alır."""
    digest = sha256(path)
    row = db.q1("SELECT id FROM videos WHERE sha256=?", (digest,))
    if row:
        L.info("%s zaten işlenmiş (video #%s), atlandı", path.name, row["id"]); return None
    dest = settings.originals / f"{digest[:12]}_{path.name}"
    if not dest.exists():
        shutil.copy2(path, dest)
        try: os.chmod(dest, stat.S_IRUSR | stat.S_IRGRP | stat.S_IROTH)
        except OSError: pass
    for ext in (".json", ".txt"):   # yan dosya ipuçlarını da sakla
        s = path.with_suffix(ext)
        if s.exists(): shutil.copy2(s, dest.with_suffix(ext))
    vid = db.ex("INSERT INTO videos(sha256,filename,original_path,working_path,created_at,updated_at) VALUES(?,?,?,?,?,?)", (digest, path.name, str(dest), str(dest), time.time(), time.time()))
    db.event(vid, f"Video algılandı: {path.name}")
    jq.enqueue("analyze", {"video_id": vid}, dedupe_key=f"analyze:{vid}")
    return vid


def _vid(p: dict) -> dict:
    v = db.q1("SELECT * FROM videos WHERE id=?", (p["video_id"],))
    if not v: raise Fatal("video yok")
    return dict(v)


def _stage(vid: int, stage: str, status: str = "processing") -> None:
    db.set_video(vid, stage=stage, status=status, error=None)


def _fail_video(vid: int, msg: str) -> None:
    db.set_video(vid, status="failed", error=msg[:500]); db.event(vid, f"HATA: {msg[:300]}", "error")


@register("analyze")
def h_analyze(p):
    v = _vid(p); _stage(v["id"], "analysis")
    try:
        data = analysis.analyze(Path(v["working_path"]), settings.outputs / str(v["id"]) / "analysis")
    except RuntimeError as e:
        _fail_video(v["id"], str(e)); raise Fatal(str(e))
    db.ex("INSERT OR REPLACE INTO analyses(video_id,data,created_at) VALUES(?,?,?)", (v["id"], db.jdump(data), time.time()))
    db.event(v["id"], f"Analiz tamam: {data['duration']:.1f}s {data['width']}x{data['height']}, {data['scene_cuts']} sahne kesmesi")
    jq.enqueue("research", p, dedupe_key=f"research:{v['id']}")


def get_analysis(vid: int) -> dict:
    r = db.q1("SELECT data FROM analyses WHERE video_id=?", (vid,))
    return db.jload(r["data"], {}) if r else {}


@register("research")
def h_research(p):
    v = _vid(p); _stage(v["id"], "research")
    an = get_analysis(v["id"])
    hint = strategy.read_hint(Path(v["working_path"]))
    res = research.run(v["id"], hint)
    db.event(v["id"], f"Araştırma: {len(res['sources_ok'])}/{res['sources_total']} kaynak başarılı (veri kalitesi: {res['data_quality']})")
    jq.enqueue("strategize", p, dedupe_key=f"strategize:{v['id']}")


@register("strategize")
def h_strategize(p):
    v = _vid(p); _stage(v["id"], "strategy")
    an = get_analysis(v["id"])
    hint = strategy.read_hint(Path(v["working_path"]))
    rows = db.q("SELECT source,status,data,note FROM research WHERE video_id=?", (v["id"],))
    res = {"results": {r["source"]: {"status": r["status"], "data": db.jload(r["data"], []), "note": r["note"]} for r in rows}}
    terms = research.trend_terms(res)
    u = strategy.understand(an, hint)
    hooks = strategy.generate_hooks(u, an, terms)
    chosen, ranked = strategy.select_hook(hooks, u, an, terms, learning.hook_bias())
    content = strategy.build_platform_content(u, chosen, terms, an, {pl: learning.top_tags(pl) for pl in all_platforms()})
    verdicts, approvals = {}, {}
    for pl in all_platforms():
        c = content[pl]; c["cover_text"] = c.get("cover_text") or chosen["text"]
        vd = safety.check(pl, c, u, an); verdicts[pl] = vd
        if vd["decision"] != "ok": approvals[pl] = [i["message"] for i in vd["issues"] if i["severity"] in ("approval", "block")]
    pol = policy()
    if u.get("source") == "heuristic" and pol.get("approval_when_heuristic", True) and not settings.dry_run:
        for pl in all_platforms(): approvals.setdefault(pl, []).append("Görsel/anlamsal içerik taraması yapılamadı (LLM yok) — telif/uygunluk riski nedeniyle onay gerekli")
    strat = {"understanding": u, "hooks": ranked, "chosen_hook": chosen, "content": content, "safety": verdicts, "approvals": approvals,
             "research_summary": {"terms": terms[:30], "sources": {k: v["status"] for k, v in res["results"].items()}}, "generated_with": u.get("source")}
    db.ex("INSERT OR REPLACE INTO strategies(video_id,data,created_at) VALUES(?,?,?)", (v["id"], db.jdump(strat), time.time()))
    db.set_video(v["id"], needs_approval=db.jdump(approvals) if approvals else None)
    db.event(v["id"], f"Strateji hazır. Seçilen kanca: «{chosen['text']}» ({chosen['type']}); onay gereken platform: {list(approvals) or 'yok'}")
    jq.enqueue("render", p, dedupe_key=f"render:{v['id']}")


def get_strategy(vid: int) -> dict:
    r = db.q1("SELECT data FROM strategies WHERE video_id=?", (vid,))
    return db.jload(r["data"], {}) if r else {}


@register("render")
def h_render(p):
    v = _vid(p); _stage(v["id"], "editing")
    an, st = get_analysis(v["id"]), get_strategy(v["id"])
    src = Path(v["working_path"]); out_dir = settings.outputs / str(v["id"])
    words = editor.transcribe(src)
    if words is None: db.event(v["id"], "Konuşma tanıma (faster-whisper) kurulu değil: otomatik altyazı atlandı", "warn")
    music = editor.pick_music(ROOT / "assets" / "music")
    rendered: dict[str, tuple[Path, dict]] = {}
    for pl in all_platforms():
        c = st["content"][pl]
        var = editor.variant_for(pl, c, an)
        if var not in rendered:
            outp = out_dir / f"{var}.mp4"
            if not outp.exists():
                spec = editor.render(src, an, st["chosen_hook"], var, outp, music, words, trim_silence=policy().get("trim_silence", True))
                (out_dir / f"{var}.json").write_text(db.jdump(spec), encoding="utf-8")
            else:
                spec = db.jload((out_dir / f"{var}.json").read_text(encoding="utf-8"), {})
            rendered[var] = (outp, spec)
        size = (1280, 720) if var == "horizontal" else (1080, 1920)
        cover = editor.make_cover(src, an, c.get("cover_text") or st["chosen_hook"]["text"], size, out_dir / f"cover_{pl}.jpg")
        outp, spec = rendered[var]
        db.ex("INSERT OR REPLACE INTO renders(video_id,platform,variant,path,cover_path,spec,created_at) VALUES(?,?,?,?,?,?,?)", (v["id"], pl, var, str(outp), str(cover), db.jdump(spec), time.time()))
    db.event(v["id"], f"Düzenleme tamam: {', '.join(rendered)} sürümleri + 4 kapak (orijinal değiştirilmedi)")
    jq.enqueue("plan", p, dedupe_key=f"plan:{v['id']}")


@register("plan")
def h_plan(p):
    v = _vid(p); _stage(v["id"], "scheduling")
    st = get_strategy(v["id"]); an = get_analysis(v["id"])
    approvals = st.get("approvals", {})
    taken = [r["scheduled_at"] for r in db.q("SELECT scheduled_at FROM publications WHERE state IN ('scheduled','publishing') AND scheduled_at>?", (time.time() - 3600,))]
    for pl in all_platforms():
        if db.q1("SELECT 1 FROM publications WHERE video_id=? AND platform=?", (v["id"], pl)): continue
        c = dict(st["content"][pl]); c["_duration"] = an["duration"]; c["cover_ms"] = 1000
        ts, why = timing.choose(pl, taken); taken.append(ts)
        c["_timing"] = why
        needs = pl in approvals
        state = "awaiting_approval" if (needs or not policy().get("auto_publish", True)) else "scheduled"
        pid = db.ex("INSERT INTO publications(video_id,platform,state,scheduled_at,content,hook_type) VALUES(?,?,?,?,?,?)", (v["id"], pl, state, ts, db.jdump(c), st["chosen_hook"]["type"]))
        if state == "scheduled": jq.enqueue("publish", {"pub_id": pid}, run_at=ts, dedupe_key=f"publish:{pid}", max_attempts=6)
        db.event(v["id"], f"{pl}: {why['local_time']} ({why['basis']}, {why['mode']}) → {state}")
    pending = db.q1("SELECT COUNT(*) n FROM publications WHERE video_id=? AND state='awaiting_approval'", (v["id"],))["n"]
    db.set_video(v["id"], stage="publishing", status="awaiting_approval" if pending else "scheduled")


def approve(pub_id: int) -> None:
    """Kullanıcı onayı: bekleyen yayını takvime alır."""
    r = db.q1("SELECT * FROM publications WHERE id=? AND state='awaiting_approval'", (pub_id,))
    if not r: return
    ts = max(r["scheduled_at"], time.time() + 120)
    db.ex("UPDATE publications SET state='scheduled', scheduled_at=? WHERE id=?", (ts, pub_id))
    jq.enqueue("publish", {"pub_id": pub_id}, run_at=ts, dedupe_key=f"publish:{pub_id}", max_attempts=6)
    db.event(r["video_id"], f"{r['platform']} yayını kullanıcı tarafından onaylandı")
    left = db.q1("SELECT COUNT(*) n FROM publications WHERE video_id=? AND state='awaiting_approval'", (r["video_id"],))["n"]
    if not left: db.set_video(r["video_id"], status="scheduled", needs_approval=None)


def _progress_cb(pub_id: int):
    def cb(d: dict):
        cur = db.kv_get(f"progress:{pub_id}", {}); cur.update(d); db.kv_set(f"progress:{pub_id}", cur)
        if d.get("external_id"): db.ex("UPDATE publications SET external_id=? WHERE id=?", (d["external_id"], pub_id))
    return cb


@register("publish")
def h_publish(p):
    pub = db.q1("SELECT * FROM publications WHERE id=?", (p["pub_id"],))
    if not pub: raise Fatal("yayın kaydı yok")
    pid, pl, vid = pub["id"], pub["platform"], pub["video_id"]
    # ---- Çift paylaşım koruması ----
    if pub["state"] in ("published", "verifying", "dry_run_done", "manual_ready", "needs_review", "awaiting_approval", "failed"):
        L.info("yayın #%s zaten '%s', atlandı", pid, pub["state"]); return
    content = db.jload(pub["content"], {})
    rn = db.q1("SELECT * FROM renders WHERE video_id=? AND platform=?", (vid, pl))
    if not rn: raise Retry("render henüz hazır değil", 60)
    video, cover = Path(rn["path"]), Path(rn["cover_path"]) if rn["cover_path"] else None
    when = content.get("_timing", {}).get("local_time", "")
    db.ex("UPDATE publications SET state='publishing', attempts=attempts+1, started_at=?, error=NULL WHERE id=?", (time.time(), pid))
    prior = db.kv_get(f"progress:{pid}", {})
    if settings.dry_run:
        d = manual.package(vid, pl, video, cover, content, when, "KURU ÇALIŞTIRMA (ASM_DRY_RUN=true): gerçek yayın yapılmadı")
        db.ex("UPDATE publications SET state='dry_run_done', error=? WHERE id=?", (f"Gerçek yayın yapılmadı. Paket: {d}", pid))
        db.event(vid, f"{pl}: kuru çalıştırma — yayın SİMÜLE edildi, paket hazır: {d}"); _video_rollup(vid); return
    pub_api = get_pub(pl)
    if not pub_api.connected():
        d = manual.package(vid, pl, video, cover, content, when, f"{pl} hesabı yetkilendirilmemiş")
        db.ex("UPDATE publications SET state='manual_ready', error=? WHERE id=?", (f"Hesap bağlı değil; manuel paket: {d}", pid))
        db.event(vid, f"{pl}: hesap bağlı değil → manuel yayın paketi hazırlandı", "warn"); _video_rollup(vid); return
    try:
        if prior.get("external_id"):  # önceki deneme yüklemişti → yeniden yükleme, doğrula
            chk = pub_api.verify(prior["external_id"])
            if chk.get("ok"):
                res = {"external_id": prior["external_id"], "url": chk.get("url"), "visibility": chk.get("visibility", "public"), "note": "önceki denemede yüklenmişti; yeniden yüklenmedi"}
            else:
                raise PublishError(f"Önceki yükleme doğrulanamadı: {chk}", unknown_state=True)
        else:
            res = pub_api.publish(video, cover, content, _progress_cb(pid), prior)
    except NotConnected as e:
        d = manual.package(vid, pl, video, cover, content, when, str(e))
        db.ex("UPDATE publications SET state='manual_ready', error=? WHERE id=?", (str(e), pid)); _video_rollup(vid); return
    except PublishError as e:
        if e.unknown_state:
            db.ex("UPDATE publications SET state='needs_review', error=? WHERE id=?", (f"Sonuç belirsiz, çift paylaşımı önlemek için otomatik tekrar YOK. Platformu kontrol edin. {e}", pid))
            db.event(vid, f"{pl}: sonuç belirsiz → insan kontrolü gerekiyor", "error"); _video_rollup(vid); return
        if e.retryable:
            db.ex("UPDATE publications SET state='scheduled', error=? WHERE id=?", (str(e)[:400], pid))
            raise Retry(str(e), 120)
        db.ex("UPDATE publications SET state='failed', error=? WHERE id=?", (str(e)[:600], pid)); db.event(vid, f"{pl}: yayın BAŞARISIZ: {str(e)[:200]}", "error")
        _video_rollup(vid); return
    except Retry:
        db.ex("UPDATE publications SET state='scheduled' WHERE id=?", (pid,)); raise
    db.ex("UPDATE publications SET state='verifying', external_id=?, url=?, error=? WHERE id=?", (res["external_id"], res.get("url"), res.get("note") or None, pid))
    db.event(vid, f"{pl}: yüklendi (id={res['external_id']}, görünürlük={res.get('visibility')}); API ile doğrulanıyor")
    jq.enqueue("verify", {"pub_id": pid, "visibility": res.get("visibility")}, run_at=time.time() + 30, dedupe_key=f"verify:{pid}", max_attempts=12)


@register("verify")
def h_verify(p):
    pub = db.q1("SELECT * FROM publications WHERE id=?", (p["pub_id"],))
    if not pub or pub["state"] == "published": return
    api = get_pub(pub["platform"])
    chk = api.verify(pub["external_id"])
    if not chk.get("ok"):
        if chk.get("state") in ("failed", "rejected", "not_found", "FAILED"):
            db.ex("UPDATE publications SET state='failed', error=? WHERE id=?", (f"Doğrulama başarısız: {chk}", pub["id"])); db.event(pub["video_id"], f"{pub['platform']}: doğrulama BAŞARISIZ {chk}", "error"); _video_rollup(pub["video_id"]); return
        raise Retry(f"henüz hazır değil: {chk.get('state')}", 120)
    note = " | ".join(x for x in (pub["error"], chk.get("note"), "Görünürlük: özel (platform kısıtı)" if p.get("visibility") in ("private", "SELF_ONLY") else "") if x)
    db.ex("UPDATE publications SET state='published', verified=1, published_at=?, url=COALESCE(?,url), error=? WHERE id=?", (time.time(), chk.get("url"), note or None, pub["id"]))
    db.event(pub["video_id"], f"{pub['platform']}: YAYINLANDI ve API ile doğrulandı")
    for hrs in (1, 24, 72, 168):
        jq.enqueue("metrics", {"pub_id": pub["id"], "age_h": hrs}, run_at=time.time() + hrs * 3600, dedupe_key=f"metrics:{pub['id']}:{hrs}", max_attempts=5)
    _video_rollup(pub["video_id"])


def _video_rollup(vid: int) -> None:
    sts = [r["state"] for r in db.q("SELECT state FROM publications WHERE video_id=?", (vid,))]
    if not sts: return
    if all(s in ("published", "dry_run_done", "manual_ready", "failed", "needs_review") for s in sts):
        if any(s == "failed" for s in sts) or any(s == "needs_review" for s in sts): db.set_video(vid, status="attention", stage="monitoring")
        else: db.set_video(vid, status="done" if not settings.dry_run else "dry_run_done", stage="monitoring")


@register("metrics")
def h_metrics(p):
    pub = db.q1("SELECT * FROM publications WHERE id=?", (p["pub_id"],))
    if not pub or pub["state"] != "published": return
    api = get_pub(pub["platform"])
    m = api.metrics(pub["external_id"], pub["published_at"] or time.time())
    if not m:
        db.event(pub["video_id"], f"{pub['platform']}: ölçüm alınamadı (platform kısıtı/özel paylaşım)", "warn"); return
    views = m.get("views") or 0
    inter = sum(m.get(k) or 0 for k in ("likes", "comments", "shares", "saves"))
    er = inter / views if views else None
    db.ex("INSERT INTO metrics(publication_id,fetched_at,views,avg_view_s,view_pct,likes,comments,shares,saves,followers_gained,engagement_rate,raw) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
          (pub["id"], time.time(), m.get("views"), m.get("avg_view_s"), m.get("view_pct"), m.get("likes"), m.get("comments"), m.get("shares"), m.get("saves"), m.get("followers_gained"), er, db.jdump(m)))
    db.set_video(pub["video_id"], stage="learning")
    learning.update_all()


@register("__on_failed__")
def h_on_failed(p):
    job = p["job"]
    if job["kind"] == "publish":
        pl = db.jload(job["payload"], {})
        db.ex("UPDATE publications SET state='failed', error=? WHERE id=? AND state NOT IN ('published','verifying')", (f"Tüm denemeler tükendi: {p['error'][:300]}", pl.get("pub_id")))
        pub = db.q1("SELECT video_id FROM publications WHERE id=?", (pl.get("pub_id"),))
        if pub: _video_rollup(pub["video_id"])
    elif job["kind"] in ("analyze", "research", "strategize", "render", "plan"):
        v = db.jload(job["payload"], {}).get("video_id")
        if v: _fail_video(v, f"{job['kind']} başarısız: {p['error']}")


def retry_video(vid: int) -> None:
    """Başarısız bir videonun akışını baştan (kuyruk dedupe anahtarlarını temizleyerek) yeniden başlatır."""
    for k in ("analyze", "research", "strategize", "render", "plan"):
        db.ex("DELETE FROM jobs WHERE dedupe_key=? AND status IN ('failed','done')", (f"{k}:{vid}",))
    jq.enqueue("analyze", {"video_id": vid}, dedupe_key=f"analyze:{vid}")
    db.set_video(vid, status="queued", error=None)
