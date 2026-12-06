"""Kanal kimliği: yuvarlak logo üretimi."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

from . import config

LOGO_SRC = config.ROOT / "assets" / "brand" / "logo.jpg"


def logo_round(size: int = 320) -> Path | None:
    if not LOGO_SRC.exists():
        return None
    out = config.DATA / "brand" / f"logo_round_{size}.png"
    if out.exists() and out.stat().st_mtime >= LOGO_SRC.stat().st_mtime:
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(LOGO_SRC).convert("RGB")
    s = min(im.size)
    im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2))
    big = size * 4
    im = im.resize((big, big), Image.LANCZOS)
    mask = Image.new("L", (big, big), 0)
    ImageDraw.Draw(mask).ellipse((8, 8, big - 8, big - 8), fill=255)
    rgba = im.convert("RGBA")
    rgba.putalpha(mask)
    # hafif gölge
    canvas = Image.new("RGBA", (big + 80, big + 80), (0, 0, 0, 0))
    sh = Image.new("L", canvas.size, 0)
    ImageDraw.Draw(sh).ellipse((40, 52, big + 40, big + 52), fill=150)
    sh = sh.filter(ImageFilter.GaussianBlur(24))
    canvas.paste((0, 0, 0, 255), (0, 0), sh)
    canvas.alpha_composite(rgba, (40, 40))
    canvas = canvas.resize((size + size * 80 // big, size + size * 80 // big), Image.LANCZOS)
    canvas.save(out)
    return out
