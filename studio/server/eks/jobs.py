"""Arka plan görevleri (analiz, konuşma tanıma, dışa aktarma) ve ilerleme takibi."""
from __future__ import annotations

import threading
import time
import traceback
import uuid
from concurrent.futures import ThreadPoolExecutor
from typing import Callable

_jobs: dict[str, dict] = {}
_lock = threading.Lock()
_pool = ThreadPoolExecutor(max_workers=2, thread_name_prefix="eks-job")

KIND_LABEL = {"analyze": "Video analizi", "transcribe": "Türkçe konuşma tanıma", "render": "TikTok dışa aktarma",
              "preview": "Önizleme klibi", "pipeline": "Otomatik hazırlık"}


def submit(project_id: str, kind: str, fn: Callable[[Callable[[float, str], None]], object]) -> dict:
    jid = uuid.uuid4().hex[:10]
    job = {"id": jid, "project_id": project_id, "kind": kind, "label": KIND_LABEL.get(kind, kind),
           "status": "bekliyor", "progress": 0.0, "message": "Sırada", "error": None, "result": None,
           "created": time.time(), "finished": None}
    with _lock:
        _jobs[jid] = job

    def progress(p: float, msg: str):
        with _lock:
            job["progress"] = round(max(job["progress"], min(1.0, p)), 3) if kind != "pipeline" else round(p, 3)
            job["message"] = msg

    def run():
        job["status"] = "calisiyor"
        try:
            job["result"] = fn(progress)
            job["status"] = "bitti"
            job["progress"] = 1.0
        except Exception as e:  # noqa: BLE001
            traceback.print_exc()
            job["status"] = "hata"
            job["error"] = str(e)
        job["finished"] = time.time()
    _pool.submit(run)
    return job


def get(jid: str) -> dict | None:
    return _jobs.get(jid)


def for_project(pid: str) -> list[dict]:
    now = time.time()
    with _lock:
        out = [j for j in _jobs.values() if j["project_id"] == pid and
               (j["finished"] is None or now - j["finished"] < 600)]
    return sorted(out, key=lambda j: j["created"], reverse=True)


def active(pid: str, kind: str) -> dict | None:
    for j in for_project(pid):
        if j["kind"] == kind and j["status"] in ("bekliyor", "calisiyor"):
            return j
    return None
