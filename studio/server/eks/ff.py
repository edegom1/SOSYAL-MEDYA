"""FFmpeg / FFprobe çağrı yardımcıları."""
from __future__ import annotations

import json
import subprocess
from pathlib import Path
from typing import Callable, Optional, Sequence

from . import config


class FFmpegError(RuntimeError):
    pass


def _tail(text: str, n: int = 25) -> str:
    return "\n".join(text.strip().splitlines()[-n:])


def run(args: Sequence[str], cwd: Optional[Path] = None, timeout: Optional[float] = None,
        check: bool = True) -> subprocess.CompletedProcess:
    cmd = [config.FFMPEG, "-hide_banner", "-nostdin", *map(str, args)]
    p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, encoding="utf-8",
                       errors="replace", timeout=timeout)
    if check and p.returncode != 0:
        raise FFmpegError(f"FFmpeg hatası (kod {p.returncode}):\n{_tail(p.stderr)}")
    return p


def run_progress(args: Sequence[str], total: float, on_progress: Callable[[float], None],
                 cwd: Optional[Path] = None) -> None:
    """-progress çıktısını okuyarak 0..1 ilerleme bildirir."""
    cmd = [config.FFMPEG, "-hide_banner", "-nostdin", "-progress", "pipe:1", "-nostats", *map(str, args)]
    p = subprocess.Popen(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                         encoding="utf-8", errors="replace")
    import threading
    err_lines: list[str] = []

    def _drain():
        assert p.stderr
        for line in p.stderr:
            err_lines.append(line)
            if len(err_lines) > 400:
                del err_lines[:200]

    t = threading.Thread(target=_drain, daemon=True)
    t.start()
    assert p.stdout
    for line in p.stdout:
        if line.startswith("out_time_us=") or line.startswith("out_time_ms="):
            try:
                us = int(line.split("=", 1)[1])
                if total > 0:
                    on_progress(max(0.0, min(1.0, us / 1e6 / total)))
            except ValueError:
                pass
    p.wait()
    t.join(timeout=5)
    if p.returncode != 0:
        raise FFmpegError(f"FFmpeg hatası (kod {p.returncode}):\n{_tail(''.join(err_lines))}")


def probe(path: Path) -> dict:
    cmd = [config.FFPROBE, "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(path)]
    p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if p.returncode != 0:
        raise FFmpegError(f"Dosya okunamadı: {_tail(p.stderr, 5)}")
    return json.loads(p.stdout)


def version() -> str:
    try:
        p = subprocess.run([config.FFMPEG, "-version"], capture_output=True, text=True)
        return p.stdout.splitlines()[0] if p.returncode == 0 else ""
    except FileNotFoundError:
        return ""


def ass_escape_path(name: str) -> str:
    """Filtre argümanı içinde kullanılacak (göreli) dosya adını kaçışlar."""
    return name.replace("\\", "/").replace(":", r"\:").replace("'", r"\'").replace(",", r"\,")
