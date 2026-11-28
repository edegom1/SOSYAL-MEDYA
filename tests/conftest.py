import os, subprocess, sys, pytest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


@pytest.fixture(autouse=True)
def env(tmp_path, monkeypatch):
    monkeypatch.setenv("ASM_DATA_DIR", str(tmp_path / "data")); monkeypatch.setenv("ASM_WATCH_DIR", str(tmp_path / "inbox"))
    for k in ("ANTHROPIC_API_KEY", "YOUTUBE_API_KEY", "GOOGLE_CLIENT_ID", "META_APP_ID", "TIKTOK_CLIENT_KEY"): monkeypatch.setenv(k, "")
    monkeypatch.setenv("ASM_DRY_RUN", "true")
    from asm.config import settings
    settings.reload()
    from asm import db
    db._local.__dict__.clear()
    yield settings
    db._local.__dict__.clear()


@pytest.fixture
def sample_video(tmp_path):
    p = tmp_path / "ornek video.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=640x360:r=25:d=8", "-f", "lavfi", "-i", "sine=f=440:d=8", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(p)], check=True)
    return p
