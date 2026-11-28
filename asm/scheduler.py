"""Periyodik görevler: trend yenileme, token yenileme, yedekleme, haftalık/aylık rapor, içerik direktörü."""
from __future__ import annotations
import shutil, sqlite3, threading, time
from datetime import datetime
from zoneinfo import ZoneInfo
from . import db, director, jobqueue as jq, learning, log
from .config import settings
from .jobqueue import register
from .publishers import all_platforms, get as get_pub

L = log.get("scheduler")


def backup_db() -> str:
    dest = settings.backups / f"asm_{datetime.now():%Y%m%d_%H%M}.db"
    src = sqlite3.connect(str(settings.db_path)); dst = sqlite3.connect(str(dest))
    with dst: src.backup(dst)
    src.close(); dst.close()
    for old in sorted(settings.backups.glob("asm_*.db"))[:-14]: old.unlink(missing_ok=True)
    return str(dest)


@register("backup")
def h_backup(p): L.info("yedek: %s", backup_db())


@register("trend_refresh")
def h_trend(p): director.refresh_trends()


@register("token_refresh")
def h_tok(p):
    for pl in all_platforms():
        api = get_pub(pl)
        if api.connected() and api.configured():
            try: api.refresh()
            except Exception as e: db.event(None, f"{pl} token yenileme hatası: {str(e)[:120]}", "error")


@register("report")
def h_report(p):
    days = p.get("days", 7); f = settings.reports / f"rapor_{datetime.now():%Y%m%d}_{days}g.md"
    f.write_text(learning.report(days), encoding="utf-8")


@register("director")
def h_director(p): director.propose()


# (ad, aralık sn, görev kind, payload)
PERIODIC = [("trend_refresh", 6 * 3600, "trend_refresh", {}), ("token_refresh", 6 * 3600, "token_refresh", {}), ("backup", 24 * 3600, "backup", {}),
            ("report7", 7 * 86400, "report", {"days": 7}), ("report30", 30 * 86400, "report", {"days": 30}), ("director", 7 * 86400, "director", {})]


class Scheduler(threading.Thread):
    def __init__(self): super().__init__(name="scheduler", daemon=True); self.stop_ev = threading.Event()

    def tick(self) -> None:
        now = time.time()
        for name, every, kind, payload in PERIODIC:
            last = db.kv_get(f"periodic:{name}", 0)
            if now - last >= every:
                db.kv_set(f"periodic:{name}", now)
                jq.enqueue(kind, payload, dedupe_key=f"{kind}:{name}:{int(now//every)}")

    def run(self):
        while not self.stop_ev.is_set():
            try: self.tick()
            except Exception: L.exception("scheduler")
            self.stop_ev.wait(60)

    def stop(self): self.stop_ev.set()
