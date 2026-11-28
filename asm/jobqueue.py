"""Kalıcı (SQLite) görev kuyruğu: yeniden deneme + üstel geri çekilme + çökme sonrası kilit kurtarma + tekilleştirme."""
from __future__ import annotations
import threading, time, traceback
from typing import Callable
from . import db, log

L = log.get("queue")
HANDLERS: dict[str, Callable[[dict], None]] = {}
STALE_LOCK_S = 3600


class Retry(Exception):
    """Handler'ın 'bir süre sonra tekrar dene' demesi için (deneme hakkından düşer)."""
    def __init__(self, msg: str, delay: float = 60):
        super().__init__(msg); self.delay = delay


class Fatal(Exception):
    """Tekrar denemenin anlamsız olduğu hata."""


def register(kind: str):
    def deco(fn):
        HANDLERS[kind] = fn
        return fn
    return deco


def enqueue(kind: str, payload: dict | None = None, run_at: float | None = None, dedupe_key: str | None = None,
            max_attempts: int = 4) -> int | None:
    """dedupe_key aynıysa ikinci kez eklenmez (çift işlemi önler). Mevcut bitmiş iş varsa None döner."""
    try:
        return db.ex("INSERT INTO jobs(kind,payload,run_at,dedupe_key,max_attempts,created_at) VALUES(?,?,?,?,?,?)",
                     (kind, db.jdump(payload or {}), run_at or time.time(), dedupe_key, max_attempts, time.time()))
    except Exception as e:  # UNIQUE ihlali
        if "UNIQUE" in str(e):
            return None
        raise


def recover() -> int:
    """Çökme/kapanma sonrası 'running' kalmış işleri tekrar sıraya al."""
    c = db.conn().execute("UPDATE jobs SET status='pending', locked_at=NULL WHERE status='running'")
    if c.rowcount:
        L.warning("%d yarım kalan iş yeniden sıraya alındı", c.rowcount)
    return c.rowcount


def _claim() -> dict | None:
    with db.transaction() as c:
        r = c.execute("SELECT * FROM jobs WHERE status='pending' AND run_at<=? ORDER BY run_at, id LIMIT 1", (time.time(),)).fetchone()
        if not r:
            return None
        c.execute("UPDATE jobs SET status='running', locked_at=?, attempts=attempts+1 WHERE id=?", (time.time(), r["id"]))
        return dict(r) | {"attempts": r["attempts"] + 1}


def run_one() -> bool:
    job = _claim()
    if not job:
        return False
    h = HANDLERS.get(job["kind"])
    payload = db.jload(job["payload"], {})
    try:
        if not h:
            raise Fatal(f"handler yok: {job['kind']}")
        h(payload)
        db.ex("UPDATE jobs SET status='done', finished_at=?, last_error=NULL WHERE id=?", (time.time(), job["id"]))
    except Retry as e:
        _fail(job, str(e), e.delay, count=True)
    except Fatal as e:
        db.ex("UPDATE jobs SET status='failed', last_error=?, finished_at=? WHERE id=?", (str(e), time.time(), job["id"]))
        L.error("job %s FATAL: %s", job["kind"], e)
    except Exception as e:
        L.error("job %s hata: %s\n%s", job["kind"], e, traceback.format_exc())
        _fail(job, f"{type(e).__name__}: {e}", min(30 * 2 ** (job["attempts"] - 1), 1800), count=True)
    return True


def _fail(job: dict, err: str, delay: float, count: bool) -> None:
    if job["attempts"] >= job["max_attempts"]:
        db.ex("UPDATE jobs SET status='failed', last_error=?, finished_at=? WHERE id=?", (err, time.time(), job["id"]))
        L.error("job %s #%s kalıcı olarak başarısız: %s", job["kind"], job["id"], err)
        on_failed = HANDLERS.get("__on_failed__")
        if on_failed:
            try: on_failed({"job": job, "error": err})
            except Exception: pass
    else:
        db.ex("UPDATE jobs SET status='pending', run_at=?, last_error=?, locked_at=NULL WHERE id=?", (time.time() + delay, err, job["id"]))


class Worker(threading.Thread):
    def __init__(self, name: str = "worker"):
        super().__init__(name=name, daemon=True)
        self.stop_ev = threading.Event()

    def run(self) -> None:
        while not self.stop_ev.is_set():
            try:
                if not run_one():
                    self.stop_ev.wait(1.5)
            except Exception:
                L.exception("worker döngü hatası"); self.stop_ev.wait(5)

    def stop(self) -> None:
        self.stop_ev.set()


def stats() -> dict:
    return {r["status"]: r["n"] for r in db.q("SELECT status, COUNT(*) n FROM jobs GROUP BY status")}
