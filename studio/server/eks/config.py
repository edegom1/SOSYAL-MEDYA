"""Yollar ve genel ayarlar. Ortam değişkenleriyle değiştirilebilir."""
from __future__ import annotations

import os
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]          # studio/
DATA = Path(os.environ.get("EKS_DATA_DIR", ROOT / "data")).resolve()
PROJECTS = DATA / "projects"
AMBIENCE_DIR = DATA / "ambience"
MODELS_DIR = DATA / "models"
FONTS_DIR = ROOT / "assets" / "fonts"
WEB_DIST = ROOT / "web" / "dist"

FFMPEG = os.environ.get("EKS_FFMPEG") or shutil.which("ffmpeg") or "ffmpeg"
FFPROBE = os.environ.get("EKS_FFPROBE") or shutil.which("ffprobe") or "ffprobe"

HOST = os.environ.get("EKS_HOST", "127.0.0.1")
PORT = int(os.environ.get("EKS_PORT", "8770"))

# Konuşma tanıma modeli: tiny | base | small | medium | large-v3 (yerel, ücretsiz)
WHISPER_MODEL = os.environ.get("EKS_WHISPER_MODEL", "medium")

CHANNEL = {"name": "EskilerdenKimKaldı", "handle": "@eskilerdenkimkaldi55"}

# TikTok çıktı varsayılanları
OUT_W, OUT_H, OUT_FPS = 1080, 1920, 30

ALLOWED_VIDEO_EXT = {".mp4", ".mov", ".webm"}
ALLOWED_AUDIO_EXT = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"}

# Yazı tipleri: anahtar -> (dosya, ASS aile adı, kalın mı, etiket)
FONTS = {
    "montserrat": ("Montserrat-ExtraBold.ttf", "Montserrat ExtraBold", False, "Montserrat Kalın"),
    "montserrat_semi": ("Montserrat-SemiBold.ttf", "Montserrat SemiBold", False, "Montserrat Yarı Kalın"),
    "oswald": ("Oswald-SemiBold.ttf", "Oswald SemiBold", False, "Oswald"),
    "bebas": ("BebasNeue-Regular.ttf", "Bebas Neue", False, "Bebas Neue"),
    "anton": ("Anton-Regular.ttf", "Anton", False, "Anton"),
    "playfair": ("PlayfairDisplay-Bold.ttf", "Playfair Display", True, "Playfair Display"),
    "playfair_italic": ("PlayfairDisplay-BoldItalic.ttf", "Playfair Display", True, "Playfair İtalik"),
    "caveat": ("Caveat-Bold.ttf", "Caveat", True, "Caveat (El yazısı)"),
}


def font_path(key: str) -> Path:
    return FONTS_DIR / FONTS.get(key, FONTS["montserrat"])[0]


def ensure_dirs() -> None:
    for d in (DATA, PROJECTS, AMBIENCE_DIR, MODELS_DIR):
        d.mkdir(parents=True, exist_ok=True)
