from __future__ import annotations
import argparse, shutil, subprocess, sys, time
from pathlib import Path
from . import db, jobqueue as jq, log, pipeline, scheduler, watcher
from .config import settings


def doctor() -> int:
    ok = True
    def line(name, good, detail=""):
        nonlocal ok; ok &= bool(good) or name.startswith("(opsiyonel)")
        print(f"{'✔' if good else '✘'} {name} {detail}")
    line("ffmpeg", shutil.which("ffmpeg"), shutil.which("ffmpeg") or "— kurun: https://ffmpeg.org")
    line("ffprobe", shutil.which("ffprobe"))
    if shutil.which("ffmpeg"):
        flt = subprocess.run(["ffmpeg", "-hide_banner", "-filters"], capture_output=True, text=True).stdout
        for f in ("drawtext", "subtitles", "loudnorm", "afftdn"): line(f"ffmpeg filtresi: {f}", f" {f} " in flt)
    line("Veritabanı", db.conn(), str(settings.db_path))
    line("İzlenen klasör", settings.watch_dir.exists(), str(settings.watch_dir))
    from . import editor; line("(opsiyonel) yazı tipi (kapak/altyazı)", editor.font_path(), str(editor.font_path()))
    try: import faster_whisper; w = True  # noqa
    except Exception: w = False
    line("(opsiyonel) faster-whisper (otomatik altyazı)", w, "" if w else "— pip install faster-whisper")
    line("(opsiyonel) ANTHROPIC_API_KEY (görsel analiz, kanca, metin kalitesi)", bool(settings.anthropic_key))
    line("(opsiyonel) YOUTUBE_API_KEY (rakip/trend verisi)", bool(settings.youtube_api_key))
    from .publishers import all_platforms, get
    for pl in all_platforms():
        a = get(pl); line(f"(opsiyonel) {pl}: uygulama anahtarı", a.configured()); line(f"(opsiyonel) {pl}: hesap yetkili", a.connected())
    print(f"\nMod: {'KURU ÇALIŞTIRMA (gerçek yayın yok)' if settings.dry_run else 'CANLI YAYIN'}")
    return 0 if ok else 1


def process_until_idle(timeout: float = 3600, ignore_future: bool = True) -> None:
    """Test/CLI: şu an çalışabilir tüm işler bitene dek kuyruğu işler."""
    t0 = time.time()
    while time.time() - t0 < timeout:
        if not jq.run_one():
            if not db.q1("SELECT 1 FROM jobs WHERE status='pending' AND run_at<=?", (time.time(),)): return
            time.sleep(0.5)


def run_all() -> None:
    log.setup(); jq.recover()
    import uvicorn
    from .web.app import app
    workers = [jq.Worker(f"worker-{i}") for i in range(2)]
    parts = [*workers, watcher.Watcher(), scheduler.Scheduler()]
    for p in parts: p.start()
    print(f"Panel: http://{settings.panel_host}:{settings.panel_port}   Klasör: {settings.watch_dir}   Mod: {'KURU ÇALIŞTIRMA' if settings.dry_run else 'CANLI'}")
    try: uvicorn.run(app, host=settings.panel_host, port=settings.panel_port, log_level="warning")
    finally:
        for p in parts: p.stop()


def main(argv=None) -> int:
    ap = argparse.ArgumentParser("asm"); sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("run"); sub.add_parser("doctor"); sub.add_parser("backup")
    i = sub.add_parser("ingest"); i.add_argument("file")
    sub.add_parser("process")
    a = ap.parse_args(argv)
    if a.cmd == "run": run_all()
    elif a.cmd == "doctor": return doctor()
    elif a.cmd == "backup": print(scheduler.backup_db())
    elif a.cmd == "ingest": print("video id:", pipeline.ingest(Path(a.file)))
    elif a.cmd == "process": jq.recover(); process_until_idle()
    return 0
