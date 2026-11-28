"""Klasör izleyici (polling; her işletim sisteminde çalışır). Dosya yazımı bitene (boyut sabit) kadar bekler."""
from __future__ import annotations
import threading, time
from pathlib import Path
from . import log, pipeline
from .config import settings

L = log.get("watcher")


class Watcher(threading.Thread):
    def __init__(self, interval: float = 4.0):
        super().__init__(name="watcher", daemon=True)
        self.interval = interval; self.stop_ev = threading.Event(); self.sizes: dict[Path, tuple[int, int]] = {}; self.done: set[tuple[str, int, int]] = set()

    def scan(self) -> int:
        n = 0
        for p in settings.watch_dir.rglob("*"):
            if not p.is_file() or p.suffix.lower() not in pipeline.VIDEO_EXT or p.name.startswith((".", "~")) or p.name.endswith((".part", ".tmp", ".crdownload")): continue
            try: st = p.stat()
            except OSError: continue
            key = (str(p), st.st_size, int(st.st_mtime))
            if key in self.done: continue
            prev = self.sizes.get(p)
            if prev and prev[0] == st.st_size and st.st_size > 0 and time.time() - st.st_mtime > 2:
                try:
                    if pipeline.ingest(p): n += 1
                    self.done.add(key)
                except Exception:
                    L.exception("ingest hatası: %s", p)
            self.sizes[p] = (st.st_size, int(st.st_mtime))
        return n

    def run(self) -> None:
        L.info("İzlenen klasör: %s", settings.watch_dir)
        while not self.stop_ev.is_set():
            try: self.scan()
            except Exception: L.exception("tarama hatası")
            self.stop_ev.wait(self.interval)

    def stop(self): self.stop_ev.set()
