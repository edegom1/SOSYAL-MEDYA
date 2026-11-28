"""SQLite kalıcı depolama (WAL). Tüm sistem durumu burada tutulur; yeniden başlatmada kaldığı yerden devam eder."""
from __future__ import annotations
import json, sqlite3, threading, time
from contextlib import contextmanager
from typing import Any, Iterable
from .config import settings

SCHEMA = """
CREATE TABLE IF NOT EXISTS videos(
  id INTEGER PRIMARY KEY, sha256 TEXT UNIQUE NOT NULL, filename TEXT, original_path TEXT, working_path TEXT,
  status TEXT DEFAULT 'queued', stage TEXT DEFAULT 'detected', error TEXT, needs_approval TEXT,
  created_at REAL, updated_at REAL);
CREATE TABLE IF NOT EXISTS analyses(video_id INTEGER PRIMARY KEY, data TEXT, created_at REAL);
CREATE TABLE IF NOT EXISTS research(id INTEGER PRIMARY KEY, video_id INTEGER, source TEXT, status TEXT, data TEXT, note TEXT, fetched_at REAL);
CREATE TABLE IF NOT EXISTS strategies(video_id INTEGER PRIMARY KEY, data TEXT, created_at REAL);
CREATE TABLE IF NOT EXISTS renders(id INTEGER PRIMARY KEY, video_id INTEGER, platform TEXT, variant TEXT, path TEXT, cover_path TEXT, spec TEXT, created_at REAL,
  UNIQUE(video_id, platform));
CREATE TABLE IF NOT EXISTS publications(
  id INTEGER PRIMARY KEY, video_id INTEGER, platform TEXT, state TEXT DEFAULT 'planned',
  scheduled_at REAL, content TEXT, external_id TEXT, url TEXT, attempts INTEGER DEFAULT 0,
  error TEXT, hook_type TEXT, started_at REAL, published_at REAL, verified INTEGER DEFAULT 0,
  UNIQUE(video_id, platform));
CREATE TABLE IF NOT EXISTS metrics(id INTEGER PRIMARY KEY, publication_id INTEGER, fetched_at REAL, views REAL, avg_view_s REAL,
  view_pct REAL, likes REAL, comments REAL, shares REAL, saves REAL, followers_gained REAL, engagement_rate REAL, raw TEXT);
CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY, kind TEXT, payload TEXT, status TEXT DEFAULT 'pending', run_at REAL,
  attempts INTEGER DEFAULT 0, max_attempts INTEGER DEFAULT 4, last_error TEXT, locked_at REAL, dedupe_key TEXT UNIQUE,
  created_at REAL, finished_at REAL);
CREATE INDEX IF NOT EXISTS jobs_pick ON jobs(status, run_at);
CREATE TABLE IF NOT EXISTS learnings(platform TEXT, category TEXT, key TEXT, n INTEGER, score REAL, updated_at REAL, PRIMARY KEY(platform, category, key));
CREATE TABLE IF NOT EXISTS ideas(id INTEGER PRIMARY KEY, title TEXT, rationale TEXT, series TEXT, status TEXT DEFAULT 'proposed', source TEXT, created_at REAL);
CREATE TABLE IF NOT EXISTS competitors(id INTEGER PRIMARY KEY, platform TEXT, handle TEXT, notes TEXT, data TEXT, updated_at REAL, UNIQUE(platform, handle));
CREATE TABLE IF NOT EXISTS kv(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, ts REAL, video_id INTEGER, level TEXT, message TEXT);
CREATE TABLE IF NOT EXISTS llm_usage(id INTEGER PRIMARY KEY, ts REAL, model TEXT, in_tokens INTEGER, out_tokens INTEGER, cost_usd REAL);
"""

_local = threading.local()


def conn() -> sqlite3.Connection:
    c = getattr(_local, "c", None)
    path = str(settings.db_path)
    if c is None or getattr(_local, "p", None) != path:
        c = sqlite3.connect(path, timeout=30, isolation_level=None)  # autocommit; transaction() ile açıkça
        c.row_factory = sqlite3.Row
        c.execute("PRAGMA journal_mode=WAL"); c.execute("PRAGMA synchronous=NORMAL"); c.execute("PRAGMA busy_timeout=30000")
        c.executescript(SCHEMA)
        _local.c, _local.p = c, path
    return c


@contextmanager
def transaction():
    c = conn()
    c.execute("BEGIN IMMEDIATE")
    try:
        yield c
        c.execute("COMMIT")
    except BaseException:
        c.execute("ROLLBACK")
        raise


def q(sql: str, args: Iterable[Any] = ()) -> list[sqlite3.Row]:
    return conn().execute(sql, tuple(args)).fetchall()


def q1(sql: str, args: Iterable[Any] = ()) -> sqlite3.Row | None:
    return conn().execute(sql, tuple(args)).fetchone()


def ex(sql: str, args: Iterable[Any] = ()) -> int:
    cur = conn().execute(sql, tuple(args))
    return cur.lastrowid


def jdump(o: Any) -> str:
    return json.dumps(o, ensure_ascii=False, default=str)


def jload(s: str | None, default: Any = None) -> Any:
    if not s:
        return default
    try:
        return json.loads(s)
    except Exception:
        return default


def kv_get(key: str, default: Any = None) -> Any:
    r = q1("SELECT value FROM kv WHERE key=?", (key,))
    return jload(r["value"], default) if r else default


def kv_set(key: str, value: Any) -> None:
    ex("INSERT INTO kv(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (key, jdump(value)))


def event(video_id: int | None, message: str, level: str = "info") -> None:
    ex("INSERT INTO events(ts,video_id,level,message) VALUES(?,?,?,?)", (time.time(), video_id, level, message))


def set_video(video_id: int, **fields: Any) -> None:
    fields["updated_at"] = time.time()
    cols = ", ".join(f"{k}=?" for k in fields)
    ex(f"UPDATE videos SET {cols} WHERE id=?", (*fields.values(), video_id))
