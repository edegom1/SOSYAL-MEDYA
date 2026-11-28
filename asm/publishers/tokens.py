"""OAuth token deposu: data/secrets/tokens.json (gitignore'da, 0600). Tokenlar asla loglanmaz/commit edilmez."""
from __future__ import annotations
import json, os, threading, time
from ..config import settings

_lock = threading.Lock()


def _path():
    return settings.secrets / "tokens.json"


def load_all() -> dict:
    p = _path()
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def get(name: str) -> dict:
    return load_all().get(name, {})


def put(name: str, data: dict) -> None:
    with _lock:
        all_ = load_all()
        all_[name] = {**all_.get(name, {}), **data, "saved_at": time.time()}
        p = _path()
        tmp = p.with_suffix(".tmp")
        tmp.write_text(json.dumps(all_, indent=2), encoding="utf-8")
        try: os.chmod(tmp, 0o600)
        except OSError: pass
        os.replace(tmp, p)


def delete(name: str) -> None:
    with _lock:
        all_ = load_all(); all_.pop(name, None)
        _path().write_text(json.dumps(all_, indent=2), encoding="utf-8")
