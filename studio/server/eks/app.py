"""EskilerdenKimKaldı Studio — HTTP API ve arayüz sunucusu."""
from __future__ import annotations

import hashlib
import io
import os
import zipfile
from pathlib import Path

from fastapi import Body, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from . import __version__, ambience, config, content, cover, ff, jobs, looks, pipeline, render, store, subtitles, transcribe
from .timeline import TimeMap, keep_segments

config.ensure_dirs()
app = FastAPI(title="EskilerdenKimKaldı Studio", version=__version__)


def _doc(pid: str) -> dict:
    try:
        return store.load(pid)
    except KeyError:
        raise HTTPException(404, "Proje bulunamadı")


def _safe(pid: str, rel: str) -> Path:
    base = store.project_dir(pid).resolve()
    p = (base / rel.split("?")[0]).resolve()
    if base not in p.parents and p != base:
        raise HTTPException(403, "Geçersiz yol")
    if not p.is_file():
        raise HTTPException(404, "Dosya yok")
    return p


# ------------------------------------------------------------------ sistem
@app.get("/api/health")
def health():
    return {"version": __version__, "ffmpeg": ff.version(), "whisper": transcribe.available(),
            "models": transcribe.MODELS, "downloaded_models": transcribe.downloaded_models(),
            "default_model": config.WHISPER_MODEL, "channel": config.CHANNEL,
            "fonts": {k: v[3] for k, v in config.FONTS.items()},
            "presets": looks.PRESETS, "ambience": ambience.TYPES, "cover_templates": cover.TEMPLATES}


@app.get("/api/brand/logo")
def brand_logo():
    from . import brand
    p = brand.logo_round(320)
    if not p:
        raise HTTPException(404)
    return FileResponse(p, media_type="image/png")


# ------------------------------------------------------------------ projeler
@app.get("/api/projects")
def list_projects():
    return store.list_all()


@app.post("/api/projects")
async def create_project(name: str = Form(...), file: UploadFile = File(...),
                         model: str = Form(config.WHISPER_MODEL), auto: bool = Form(True)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in config.ALLOWED_VIDEO_EXT:
        raise HTTPException(400, "Desteklenen formatlar: MP4, MOV, WEBM")
    doc = store.create(name)
    pid = doc["id"]
    dst = store.project_dir(pid) / "original" / f"kaynak{ext}"
    h = hashlib.sha256()
    size = 0
    with open(dst, "wb") as out:
        while chunk := await file.read(1024 * 1024 * 4):
            out.write(chunk)
            h.update(chunk)
            size += len(chunk)
    try:
        ff.probe(dst)
    except ff.FFmpegError as e:
        store.delete(pid)
        raise HTTPException(400, f"Video okunamadı: {e}")
    os.chmod(dst, 0o444)  # orijinal salt okunur: asla değiştirilmez

    def upd(d):
        d["source"] = {"filename": file.filename, "stored_name": dst.name, "size": size, "sha256": h.hexdigest()}
        d["status"] = "analiz"
    store.mutate(pid, upd)
    if auto:
        jobs.submit(pid, "pipeline", lambda p: pipeline.full_prepare(pid, model, p))
    else:
        jobs.submit(pid, "analyze", lambda p: pipeline.run_analysis(pid, p))
    return store.load(pid)


@app.get("/api/projects/{pid}")
def get_project(pid: str):
    return _doc(pid)


@app.patch("/api/projects/{pid}")
def patch_project(pid: str, patch: dict = Body(...)):
    _doc(pid)
    return store.update(pid, patch)


@app.delete("/api/projects/{pid}")
def delete_project(pid: str):
    _doc(pid)
    store.delete(pid)
    return {"ok": True}


@app.get("/api/projects/{pid}/source")
def source(pid: str):
    doc = _doc(pid)
    p = store.source_path(doc)
    mt = {".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm"}.get(p.suffix.lower(), "video/mp4")
    return FileResponse(p, media_type=mt)


@app.get("/api/projects/{pid}/file/{rel:path}")
def project_file(pid: str, rel: str, download: bool = False):
    p = _safe(pid, rel)
    return FileResponse(p, filename=p.name if download else None)


# ------------------------------------------------------------------ işlemler
@app.post("/api/projects/{pid}/analyze")
def analyze(pid: str):
    _doc(pid)
    return jobs.submit(pid, "analyze", lambda p: pipeline.run_analysis(pid, p))


@app.post("/api/projects/{pid}/transcribe")
def do_transcribe(pid: str, body: dict = Body(default={})):
    _doc(pid)
    if not transcribe.available():
        raise HTTPException(400, "faster-whisper kurulu değil (pip install faster-whisper)")
    if jobs.active(pid, "transcribe"):
        raise HTTPException(409, "Konuşma tanıma zaten çalışıyor")
    model = body.get("model") or config.WHISPER_MODEL
    if model not in transcribe.MODELS:
        raise HTTPException(400, "Bilinmeyen model")
    return jobs.submit(pid, "transcribe", lambda p: pipeline.run_transcribe(pid, model, p))


@app.post("/api/projects/{pid}/subtitles/rebuild")
def rebuild_cues(pid: str, body: dict = Body(default={})):
    mode = body.get("mode", "sentence")

    def upd(d):
        d["subtitles"]["mode"] = mode
        d["subtitles"]["cues"] = subtitles.build_cues(d.get("transcript"), "word" if mode == "word" else "sentence")
    _doc(pid)
    return store.mutate(pid, upd)


@app.post("/api/projects/{pid}/director")
def director(pid: str):
    _doc(pid)
    return pipeline.refresh_director(pid)


@app.post("/api/projects/{pid}/publish/suggest")
def publish_suggest(pid: str):
    doc = _doc(pid)
    pub = content.publish_texts(doc)

    def upd(d):
        d["publish"].update({k: pub[k] for k in ("title", "description", "hashtags", "pinned_comment",
                                                 "alternatives", "themes", "ai_notice")})
        d["publish"]["suggested_hashtags"] = pub["hashtags"]
    return store.mutate(pid, upd)


@app.post("/api/projects/{pid}/look/preview")
def look_preview(pid: str, body: dict = Body(...)):
    doc = _doc(pid)
    look = {**doc["look"], **(body.get("look") or {})}
    try:
        return render.look_preview(pid, float(body.get("t", 1.0)), look)
    except ff.FFmpegError as e:
        raise HTTPException(500, str(e))


@app.post("/api/projects/{pid}/preview-clip")
def preview_clip(pid: str, body: dict = Body(...)):
    _doc(pid)
    t, sec = float(body.get("t", 0)), float(body.get("seconds", 5))
    return jobs.submit(pid, "preview", lambda p: render.preview_clip(pid, t, min(15.0, sec), p))


@app.post("/api/projects/{pid}/audio/preview")
def audio_preview(pid: str, body: dict = Body(...)):
    _doc(pid)
    try:
        return render.audio_preview(pid, float(body.get("t", 0)), min(20.0, float(body.get("seconds", 10))),
                                    body.get("audio") or {})
    except ff.FFmpegError as e:
        raise HTTPException(500, str(e))


@app.post("/api/projects/{pid}/upload-audio")
async def upload_audio(pid: str, kind: str = Form(...), file: UploadFile = File(...)):
    _doc(pid)
    ext = Path(file.filename or "").suffix.lower()
    if ext not in config.ALLOWED_AUDIO_EXT:
        raise HTTPException(400, "Desteklenen ses formatları: MP3, WAV, M4A, AAC, OGG, FLAC")
    name = f"{'muzik' if kind == 'music' else 'ortam'}_{store.slugify(Path(file.filename).stem)}{ext}"
    dst = store.project_dir(pid) / "assets" / name
    dst.write_bytes(await file.read())
    try:
        ff.probe(dst)
    except ff.FFmpegError:
        dst.unlink(missing_ok=True)
        raise HTTPException(400, "Ses dosyası okunamadı")

    def upd(d):
        if kind == "music":
            d["audio"]["music"].update({"file": name, "name": file.filename})
        else:
            d["audio"]["ambience"].update({"type": "ozel", "custom_file": name})
    return store.mutate(pid, upd)


@app.get("/api/ambience/{kind}")
def ambience_file(kind: str):
    if kind not in ambience.TYPES:
        raise HTTPException(404)
    return FileResponse(ambience.path_for(kind), media_type="audio/wav")


@app.post("/api/projects/{pid}/cover/render")
def cover_render(pid: str, body: dict = Body(...)):
    doc = _doc(pid)
    t = float(body.get("t", doc["cover"].get("selected_t") or 1.0))
    title = body.get("title") or doc["cover"].get("title") or doc["hook"].get("text") or doc["name"]
    sub = body.get("subtitle", doc["cover"].get("subtitle", ""))
    variants = cover.render_covers(pid, t, title, sub)

    def upd(d):
        d["cover"].update({"selected_t": t, "title": title, "subtitle": sub, "variants": variants})
        if not d["cover"].get("selected_variant") or d["cover"]["selected_variant"] not in [v["key"] for v in variants]:
            d["cover"]["selected_variant"] = variants[0]["key"]
    return store.mutate(pid, upd)


@app.post("/api/projects/{pid}/watermark/preset")
def watermark_preset(pid: str, body: dict = Body(default={})):
    from . import analysis as an
    doc = _doc(pid)
    a = doc["analysis"]
    wm = (a.get("watermark") if body.get("kind") == "auto" else None) or an.gemini_preset(a)

    def upd(d):
        d["frame"]["watermark"] = {**wm, "enabled": True}
    return store.mutate(pid, upd)


@app.post("/api/projects/{pid}/render")
def do_render(pid: str):
    doc = _doc(pid)
    if not doc.get("analysis"):
        raise HTTPException(400, "Önce analiz tamamlanmalı")
    if jobs.active(pid, "render"):
        raise HTTPException(409, "Dışa aktarma zaten çalışıyor")
    return jobs.submit(pid, "render", lambda p: render.render(pid, p))


@app.get("/api/projects/{pid}/subtitles.srt")
def srt(pid: str):
    doc = _doc(pid)
    tmap = TimeMap(keep_segments(doc["analysis"]["duration"], doc["edit"].get("cuts", [])))
    return PlainTextResponse(subtitles.to_srt(doc, tmap), headers={
        "Content-Disposition": 'attachment; filename="altyazi.srt"'})


def publish_text(doc: dict) -> str:
    p = doc["publish"]
    return (f"BAŞLIK\n{p.get('title', '')}\n\nAÇIKLAMA\n{p.get('description', '')}\n\n"
            f"HASHTAG\n{' '.join(p.get('hashtags', []))}\n\nSABİTLENECEK YORUM\n{p.get('pinned_comment', '')}\n\n"
            f"NOT\n{p.get('ai_notice', '')}\n\nKanal: {config.CHANNEL['name']} {config.CHANNEL['handle']}\n")


@app.get("/api/projects/{pid}/package")
def package(pid: str):
    doc = _doc(pid)
    pdir = store.project_dir(pid)
    if not doc.get("renders"):
        raise HTTPException(400, "Önce videoyu dışa aktarın")
    buf = io.BytesIO()
    slug = store.slugify(doc["name"])
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_STORED) as z:
        z.write(pdir / doc["renders"][0]["file"], f"{slug}.mp4")
        sv = doc["cover"].get("selected_variant")
        for v in doc["cover"].get("variants", []):
            if v["key"] == sv:
                z.write(pdir / v["png"], "kapak.png")
                z.write(pdir / v["jpg"], "kapak.jpg")
        tmap = TimeMap(keep_segments(doc["analysis"]["duration"], doc["edit"].get("cuts", [])))
        z.writestr("altyazi.srt", subtitles.to_srt(doc, tmap))
        z.writestr("yayin_metni.txt", publish_text(doc))
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/zip", headers={
        "Content-Disposition": f'attachment; filename="{slug}_tiktok_paketi.zip"'})


# ------------------------------------------------------------------ görevler
@app.get("/api/jobs")
def list_jobs(project_id: str):
    return jobs.for_project(project_id)


@app.get("/api/jobs/{jid}")
def get_job(jid: str):
    j = jobs.get(jid)
    if not j:
        raise HTTPException(404)
    return j


# ------------------------------------------------------------------ arayüz
app.mount("/fonts", StaticFiles(directory=config.FONTS_DIR), name="fonts")
if config.WEB_DIST.exists():
    app.mount("/assets", StaticFiles(directory=config.WEB_DIST / "assets"), name="assets")

    @app.get("/{full:path}")
    def spa(full: str):
        f = (config.WEB_DIST / full).resolve()
        if full and f.is_file() and config.WEB_DIST.resolve() in f.parents:
            return FileResponse(f)
        return FileResponse(config.WEB_DIST / "index.html")
else:
    @app.get("/")
    def no_ui():
        return JSONResponse({"mesaj": "Arayüz derlenmemiş. 'cd studio/web && npm install && npm run build' çalıştırın."})
