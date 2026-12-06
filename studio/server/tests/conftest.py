import os
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


@pytest.fixture(scope="session", autouse=True)
def data_dir(tmp_path_factory):
    d = tmp_path_factory.mktemp("eksdata")
    os.environ["EKS_DATA_DIR"] = str(d)
    from eks import config
    config.DATA = d
    config.PROJECTS = d / "projects"
    config.AMBIENCE_DIR = d / "ambience"
    config.MODELS_DIR = Path(os.environ.get("EKS_TEST_MODELS", d / "models"))
    config.ensure_dirs()
    return d


@pytest.fixture(scope="session")
def sample_video(tmp_path_factory) -> Path:
    """8 sn, yatay, iki sahne, ortada 2.5 sn sessizlik, köşede sabit işaret."""
    d = tmp_path_factory.mktemp("media")
    out = d / "ornek.mp4"
    tone = "aevalsrc='0.3*sin(2*PI*220*t)*(lt(t,2.5)+gt(t,5))':s=48000:d=8"
    subprocess.run(["ffmpeg", "-v", "error", "-y",
                    "-f", "lavfi", "-i", "testsrc2=s=640x360:r=24:d=4",
                    "-f", "lavfi", "-t", "4", "-i", "mandelbrot=s=640x360:r=24",
                    "-f", "lavfi", "-i", tone,
                    "-filter_complex", "[0][1]concat=n=2:v=1:a=0,trim=0:8,"
                    "drawbox=x=590:y=310:w=24:h=24:color=white:t=fill[v]",
                    "-map", "[v]", "-map", "2:a", "-t", "8", "-c:v", "libx264", "-preset", "ultrafast",
                    "-c:a", "aac", "-pix_fmt", "yuv420p", str(out)], check=True)
    return out
