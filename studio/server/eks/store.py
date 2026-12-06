"""Proje arşivi: her proje data/projects/<id>/ altında bir klasör ve project.json.

Klasör yapısı:
  original/   -> yüklenen orijinal video (salt okunur, asla değiştirilmez)
  work/       -> analiz çıktıları, önizlemeler, ara dosyalar
  assets/     -> kullanıcının yüklediği müzik / ortam sesi
  output/     -> dışa aktarılan video, kapaklar, altyazı, yayın paketi
"""
from __future__ import annotations

import copy
import json
import os
import re
import shutil
import threading
import time
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any

from . import config

_lock = threading.RLock()


def now_iso() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def default_project(pid: str, name: str) -> dict:
    return {
        "id": pid,
        "name": name,
        "created_at": now_iso(),
        "updated_at": now_iso(),
        "status": "yeni",            # yeni | analiz | hazir
        "source": None,
        "analysis": None,
        "transcript": None,
        "director": None,
        "edit": {"cuts": []},
        "frame": {"mode": "auto", "crop_x": 0.5, "zoom": 1.0, "auto_face": True,
                  "watermark": {"enabled": False, "x": 0, "y": 0, "w": 0, "h": 0, "source": ""}},
        "look": {"preset": "dogal_nostalji", "intensity": 100, "temperature": 25, "contrast": 5,
                 "brightness": 0, "saturation": -6, "sharpness": 10, "grain": 10, "vignette": 15,
                 "vhs": 0, "analog": 0, "date_stamp": False, "date_text": "12 OCA 1995"},
        "audio": {"denoise": "orta", "clarity": True, "leveling": True, "limiter": True,
                  "smooth_cuts": True, "fades": True, "target_lufs": -14, "speech_gain_db": 0,
                  "ambience": {"type": "", "volume": 18, "custom_file": ""},
                  "music": {"file": "", "name": "", "volume": 15, "ducking": True, "licensed": False}},
        "subtitles": {"enabled": True, "mode": "sentence", "cues": [],
                      "style": {"font": "montserrat", "size": 64, "color": "#FFFFFF",
                                "highlight": "#FFD54A", "outline_color": "#000000", "outline": 4,
                                "background": "shadow", "bg_opacity": 55, "y_percent": 72,
                                "uppercase": False}},
        "hook": {"enabled": True, "text": "", "font": "bebas", "size": 104, "color": "#FFFFFF",
                 "accent": "#FFD54A", "y_percent": 24, "animation": "pop", "start": 0.0,
                 "duration": 2.6, "background": "box", "suggestions": []},
        "cover": {"candidates": [], "selected_t": None, "title": "", "subtitle": "",
                  "variants": [], "selected_variant": None},
        "publish": {"title": "", "description": "", "hashtags": [], "pinned_comment": "",
                    "alternatives": {}, "ai_label_confirmed": False},
        "outro": {"enabled": True, "mode": "extend", "duration": 3.5, "question": "",
                  "cta": "Yorumlara yaz, takip etmeyi unutma!", "show_logo": True, "show_handle": True,
                  "suggestions": []},
        "export": {"quality": "yuksek", "fade_out_video": False},
        "renders": [],
    }


def slugify(text: str) -> str:
    tr = str.maketrans("çğıöşüÇĞİÖŞÜ", "cgiosuCGIOSU")
    s = re.sub(r"[^a-zA-Z0-9]+", "-", text.translate(tr)).strip("-").lower()
    return s[:50] or "video"


def project_dir(pid: str) -> Path:
    if not re.fullmatch(r"[a-z0-9\-]+", pid):
        raise KeyError(pid)
    return config.PROJECTS / pid


def create(name: str) -> dict:
    pid = time.strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
    d = project_dir(pid)
    for sub in ("original", "work", "assets", "output"):
        (d / sub).mkdir(parents=True, exist_ok=True)
    doc = default_project(pid, name.strip() or "Yeni Proje")
    save(doc)
    return doc


def load(pid: str) -> dict:
    p = project_dir(pid) / "project.json"
    if not p.exists():
        raise KeyError(pid)
    with _lock:
        doc = json.loads(p.read_text(encoding="utf-8"))
    # eski projelere yeni alanları ekle
    base = default_project(doc["id"], doc.get("name", ""))
    for k, v in base.items():
        if k not in doc:
            doc[k] = v
        elif isinstance(v, dict) and isinstance(doc[k], dict):
            for kk, vv in v.items():
                doc[k].setdefault(kk, vv)
    return doc


def _clean(o):
    """JSON'a yazılamayan sonsuz/NaN değerleri (ör. sessiz kayıtta -inf dB) None yapar."""
    import math
    if isinstance(o, float):
        return o if math.isfinite(o) else None
    if isinstance(o, dict):
        return {k: _clean(v) for k, v in o.items()}
    if isinstance(o, list):
        return [_clean(v) for v in o]
    return o


def save(doc: dict) -> dict:
    doc.update(_clean(doc))
    doc["updated_at"] = now_iso()
    d = project_dir(doc["id"])
    d.mkdir(parents=True, exist_ok=True)
    tmp = d / "project.json.tmp"
    with _lock:
        tmp.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
        os.replace(tmp, d / "project.json")
    return doc


def deep_merge(dst: dict, src: dict) -> dict:
    for k, v in src.items():
        if isinstance(v, dict) and isinstance(dst.get(k), dict):
            deep_merge(dst[k], v)
        else:
            dst[k] = copy.deepcopy(v)
    return dst


# Kullanıcının düzenleyebileceği bölümler (analiz/kaynak gibi alanlar korunur)
EDITABLE = {"name", "edit", "frame", "look", "audio", "subtitles", "hook", "cover", "publish", "export", "outro"}


def update(pid: str, patch: dict[str, Any]) -> dict:
    with _lock:
        doc = load(pid)
        for k, v in patch.items():
            if k not in EDITABLE:
                continue
            if isinstance(v, dict) and isinstance(doc.get(k), dict):
                deep_merge(doc[k], v)
            else:
                doc[k] = v
        return save(doc)


def mutate(pid: str, fn) -> dict:
    """Kilit altında yükle → değiştir → kaydet."""
    with _lock:
        doc = load(pid)
        fn(doc)
        return save(doc)


def list_all() -> list[dict]:
    out = []
    if not config.PROJECTS.exists():
        return out
    for d in config.PROJECTS.iterdir():
        if (d / "project.json").exists():
            try:
                doc = load(d.name)
            except Exception:
                continue
            a = doc.get("analysis") or {}
            out.append({
                "id": doc["id"], "name": doc["name"], "created_at": doc["created_at"],
                "updated_at": doc["updated_at"], "status": doc["status"],
                "duration": a.get("duration"), "thumb": a.get("poster"),
                "source": (doc.get("source") or {}).get("filename"),
                "renders": len(doc.get("renders") or []),
                "has_cover": bool((doc.get("cover") or {}).get("selected_variant")),
                "has_subtitles": bool((doc.get("subtitles") or {}).get("cues")),
            })
    out.sort(key=lambda x: x["created_at"], reverse=True)
    return out


def delete(pid: str) -> None:
    d = project_dir(pid)
    if d.exists():
        for f in d.rglob("*"):
            try:
                f.chmod(0o644 if f.is_file() else 0o755)
            except OSError:
                pass
        shutil.rmtree(d)


def source_path(doc: dict) -> Path:
    return project_dir(doc["id"]) / "original" / doc["source"]["stored_name"]
