"""TikTok kapak tasarımı (1080×1920). Profil ızgarası kapağın orta 3:4 bölümünü
(y≈240–1680) gösterdiği için başlık bu alanın içinde tutulur."""
from __future__ import annotations

import math
import random
import time
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

from . import analysis, brand, config, looks, render, store
from .subtitles import accent_flags
from .textutil import tr_upper

W, H = 1080, 1920
CREAM = (243, 227, 195)
AMBER = (242, 178, 76)
BROWN = (46, 30, 20)

TEMPLATES = {
    "sinema": "Sinema Afişi",
    "album": "Aile Albümü",
    "vhs": "VHS Kaset",
    "dantel": "Dantel Nostalji",
}


def _font(key: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(config.font_path(key)), size)


def _fit_lines(text: str, key: str, max_w: int, max_size: int, min_size: int, max_lines: int = 3,
               upper: bool = False) -> tuple[ImageFont.FreeTypeFont, list[list[tuple[str, bool]]]]:
    raw = text.strip()
    flags = accent_flags(raw)
    words = [w.strip("*") for w in raw.split()]
    if upper:
        words = [tr_upper(w) for w in words]
    toks = list(zip(words, flags))
    for size in range(max_size, min_size - 1, -4):
        f = _font(key, size)
        lines, cur = [], []
        for t in toks:
            trial = " ".join(x[0] for x in cur + [t])
            if cur and f.getlength(trial) > max_w:
                lines.append(cur)
                cur = [t]
            else:
                cur.append(t)
        if cur:
            lines.append(cur)
        if len(lines) <= max_lines and all(f.getlength(" ".join(x[0] for x in ln)) <= max_w for ln in lines):
            return f, lines
    return _font(key, min_size), [toks]


def _draw_lines(img: Image.Image, lines, font, cx: int, top: int, fill, accent, stroke=0, stroke_fill=(0, 0, 0),
                shadow=True, spacing=1.08, align="center") -> int:
    d = ImageDraw.Draw(img)
    asc, desc = font.getmetrics()
    lh = int((asc + desc) * spacing)
    y = top
    for ln in lines:
        widths = [font.getlength(w) for w, _ in ln]
        space = font.getlength(" ")
        total = sum(widths) + space * (len(ln) - 1)
        x = cx - total / 2 if align == "center" else cx
        for (w, acc), ww in zip(ln, widths):
            if shadow:
                sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
                ImageDraw.Draw(sh).text((x + 4, y + 6), w, font=font, fill=(0, 0, 0, 150),
                                        stroke_width=stroke, stroke_fill=(0, 0, 0, 150))
                img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
                d = ImageDraw.Draw(img)
            d.text((x, y), w, font=font, fill=accent if acc else fill, stroke_width=stroke, stroke_fill=stroke_fill)
            x += ww + space
        y += lh
    return y


def _gradient(size, top_alpha, bottom_alpha, start=0.0, color=(0, 0, 0)) -> Image.Image:
    w, h = size
    g = Image.new("L", (1, h))
    for y in range(h):
        p = max(0.0, (y / h - start) / (1 - start)) if y / h >= start else 0.0
        g.putpixel((0, y), int(top_alpha + (bottom_alpha - top_alpha) * (p ** 1.4)))
    g = g.resize((w, h))
    layer = Image.new("RGBA", (w, h), color + (0,))
    layer.putalpha(g)
    return layer


def base_frame(doc: dict, t: float, out: Path) -> Path:
    """Seçili kareyi 9:16 kadraj + renk düzeltmesiyle tam çözünürlükte çıkarır."""
    src = store.source_path(doc)
    plan = render.frame_plan(doc)
    plan = {**plan, "mode": "crop"}  # kapak tam ekran olmalı
    cx = plan["crop_x"]
    vf = (f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,"
          f"crop={W}:{H}:x=(iw-{W})*{cx:.3f}:y=(ih-{H})/2")
    lf = looks.build_filters(doc["look"], W, H, full=False)
    dl = analysis.delogo_filter((doc.get("frame") or {}).get("watermark"))
    vf = ",".join([*([dl] if dl else []), vf, *lf, "unsharp=5:5:0.35:5:5:0"])
    return analysis.extract_frame(src, t, out, vf=vf, q=1)


def _logo(size: int) -> Image.Image | None:
    p = brand.logo_round(size)
    return Image.open(p).convert("RGBA") if p else None


def _faces(frame: Image.Image) -> list[tuple[int, int, int, int]]:
    """Kapak karesindeki yüzler (x0, y0, x1, y1): logo/yazı yüzün üstüne konmasın."""
    try:
        import cv2
        import cv2.data
        import numpy as np
        g = cv2.cvtColor(np.asarray(frame.convert("RGB").resize((W // 2, H // 2))), cv2.COLOR_RGB2GRAY)
        cc = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        found = cc.detectMultiScale(g, 1.1, 5, minSize=(30, 30))
        return [(2 * x - 20, 2 * y - 30, 2 * (x + w) + 20, 2 * (y + h) + 40) for x, y, w, h in found]
    except Exception:
        return []


def _free_spot(faces, w: int, h: int, candidates: list[tuple[int, int]]) -> tuple[int, int]:
    for x, y in candidates:
        if not any(x < f[2] and x + w > f[0] and y < f[3] and y + h > f[1] for f in faces):
            return x, y
    return candidates[-1]


def _handle(img: Image.Image, y: int, color=CREAM):
    f = _font("montserrat", 40)
    d = ImageDraw.Draw(img)
    txt = config.CHANNEL["handle"]
    w = f.getlength(txt)
    d.text(((W - w) / 2, y), txt, font=f, fill=color, stroke_width=2, stroke_fill=(0, 0, 0))


def t_sinema(frame: Image.Image, title: str, sub: str) -> Image.Image:
    img = frame.convert("RGBA")
    img.alpha_composite(_gradient(img.size, 0, 235, start=0.42))
    # üst rozet
    d = ImageDraw.Draw(img)
    bf = _font("oswald", 44)
    label = "90'LAR"
    bw = bf.getlength(label) + 44
    d.rounded_rectangle(((W - bw) / 2, 300, (W + bw) / 2, 372), radius=10, fill=AMBER + (235,))
    d.text(((W - bw) / 2 + 22, 304), label, font=bf, fill=BROWN)
    f, lines = _fit_lines(title, "anton", 900, 150, 84, 3, upper=True)
    asc, desc = f.getmetrics()
    block = int((asc + desc) * 1.08) * len(lines)
    top = 1560 - block - (70 if sub else 0)
    y = _draw_lines(img, lines, f, W // 2, top, CREAM, AMBER, stroke=0)
    if sub:
        sf, sl = _fit_lines(sub, "montserrat_semi", 860, 50, 34, 2)
        _draw_lines(img, sl, sf, W // 2, y + 14, (255, 255, 255), AMBER, shadow=True)
    lg = _logo(130)
    if lg:
        img.alpha_composite(lg, ((W - lg.width) // 2, 1640))
    return img


# Kapak bağlamı (render_covers doldurur): videonun temasına uygun albüm notu ve VHS etiketi
_CTX = {"album": "Eski günler", "vhs": "90'LAR"}

ALBUM_NOTES = [("misket", "Mahallede misket"), ("kar", "Kar tatili"), ("sokak", "Sokak oyunlarımız"), ("bayram", "Bayram sabahı"),
               ("okul", "Okul yılları"), ("sofra", "Bizim evin akşamları"), ("kis", "Bizim evin akşamları"),
               ("komsu", "Mahallemiz"), ("aile", "Aile albümü")]


def _context(doc: dict) -> dict:
    from . import content
    th = content.detect_themes(content.full_text(doc) + " " + doc.get("name", ""))
    album = next((note for k, note in ALBUM_NOTES if k in th), "Eski günler")
    look = doc.get("look") or {}
    year = content._year(doc.get("name", ""))
    if look.get("date_stamp") and look.get("date_text"):
        vhs = tr_upper(str(look["date_text"]))[-12:]
    else:
        vhs = year or "90'LAR"
    return {"album": album, "vhs": vhs}


def t_album(frame: Image.Image, title: str, sub: str) -> Image.Image:
    bg = frame.copy().filter(ImageFilter.GaussianBlur(28))
    bg = ImageEnhance.Brightness(bg).enhance(0.62).convert("RGBA")
    warm = Image.new("RGBA", bg.size, (120, 70, 30, 60))
    bg.alpha_composite(warm)
    pw, ph = 820, 900
    photo = ImageOps.fit(frame, (pw - 60, ph - 220), method=Image.LANCZOS, centering=(0.5, 0.42))
    card = Image.new("RGBA", (pw, ph), (247, 240, 226, 255))
    card.paste(photo, (30, 30))
    cf, cl = _fit_lines(sub or _CTX["album"], "caveat", pw - 70, 70, 40, 2)
    ctop = ph - 190 + (40 if len(cl) == 1 else 0)
    _draw_lines(card, cl, cf, pw // 2, ctop, (70, 50, 35), (160, 70, 30), shadow=False, spacing=0.95)
    card = card.rotate(-3.2, resample=Image.BICUBIC, expand=True)
    sh = Image.new("RGBA", bg.size, (0, 0, 0, 0))
    m = Image.new("L", card.size, 0)
    m.paste(card.getchannel("A"))
    sh.paste((0, 0, 0, 170), (int((W - card.width) / 2) + 18, 330 + 26), m)
    bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(22)))
    bg.alpha_composite(card, (int((W - card.width) / 2), 330))
    f, lines = _fit_lines(title, "playfair", 920, 104, 60, 2)
    _draw_lines(bg, lines, f, W // 2, 1300, CREAM, AMBER, stroke=0)
    _handle(bg, 1610)
    return bg


def t_vhs(frame: Image.Image, title: str, sub: str) -> Image.Image:
    img = frame.convert("RGB")
    r, g, b = img.split()
    r = ImageOps.expand(r, border=(6, 0, 0, 0)).crop((0, 0, W, H))
    b = ImageOps.expand(b, border=(0, 0, 6, 0)).crop((6, 0, W + 6, H))
    img = Image.merge("RGB", (r, g, b))
    img = ImageEnhance.Color(img).enhance(0.85).convert("RGBA")
    lines_l = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lines_l)
    for y in range(0, H, 4):
        d.line(((0, y), (W, y)), fill=(0, 0, 0, 38))
    img.alpha_composite(lines_l)
    d = ImageDraw.Draw(img)
    of = _font("oswald", 64)
    d.polygon(((80, 272), (80, 322), (122, 297)), fill=(240, 240, 240), outline=(0, 0, 0))
    d.text((140, 260), "PLAY", font=of, fill=(240, 240, 240), stroke_width=2, stroke_fill=(0, 0, 0))
    stamp = _CTX["vhs"]
    d.text((W - 190 - of.getlength(stamp), 260), stamp, font=of, fill=(240, 240, 240), stroke_width=2,
           stroke_fill=(0, 0, 0))
    # kaset etiketi
    f, lines = _fit_lines(title, "oswald", 880, 100, 56, 2, upper=True)
    sf, sl = _fit_lines(sub, "caveat", 860, 62, 40, 1) if sub else (None, [])
    asc, desc = f.getmetrics()
    th = int((asc + desc) * 1.08) * len(lines)
    sh_ = (sum(sf.getmetrics()) + 10) if sub else 0
    top = 1150
    bottom = top + 100 + th + sh_ + 30
    d.rectangle((60, top, W - 60, bottom), fill=(244, 236, 220, 245))
    for i, col in enumerate([(214, 69, 50), (236, 128, 44), (244, 190, 60)]):
        d.rectangle((60, top + 18 + i * 22, W - 60, top + 34 + i * 22), fill=col + (255,))
    y = _draw_lines(img, lines, f, W // 2, top + 96, (40, 30, 26), (200, 70, 40), shadow=False)
    if sub:
        _draw_lines(img, sl, sf, W // 2, y + 4, (60, 60, 90), (60, 60, 90), shadow=False)
    _handle(img, max(1640, bottom + 30))
    return img


def t_dantel(frame: Image.Image, title: str, sub: str) -> Image.Image:
    img = ImageEnhance.Brightness(frame).enhance(0.9).convert("RGBA")
    img.alpha_composite(_gradient(img.size, 0, 215, start=0.38, color=(28, 16, 8)))
    # dantel kenarlık: krem noktalı çerçeve
    d = ImageDraw.Draw(img)
    m = 46
    d.rounded_rectangle((m, m, W - m, H - m), radius=36, outline=CREAM + (230,), width=6)
    d.rounded_rectangle((m + 18, m + 18, W - m - 18, H - m - 18), radius=28, outline=CREAM + (120,), width=2)
    step = 34
    for x in range(m + 40, W - m - 30, step):
        for y in (m - 1, H - m + 1):
            d.ellipse((x - 7, y - 7, x + 7, y + 7), outline=CREAM + (230,), width=3)
    for y in range(m + 40, H - m - 30, step):
        for x in (m - 1, W - m + 1):
            d.ellipse((x - 7, y - 7, x + 7, y + 7), outline=CREAM + (230,), width=3)
    lg = _logo(170)
    f, lines = _fit_lines(title, "playfair", 860, 108, 64, 3)
    asc, desc = f.getmetrics()
    block = int((asc + desc) * 1.08) * len(lines)
    top = 1560 - block - (110 if sub else 40)
    y = _draw_lines(img, lines, f, W // 2, top, CREAM, AMBER, stroke=3, stroke_fill=(40, 22, 10))
    if sub:
        sf, sl = _fit_lines(sub, "montserrat_semi", 820, 46, 32, 2)
        y = _draw_lines(img, sl, sf, W // 2, y + 18, (255, 255, 255), AMBER)
    if lg:
        cx = (W - lg.width) // 2
        # sıra: başlığın üstü → başlığın altı → üst orta (çerçevenin içi)
        spot = _free_spot(_faces(frame), lg.width, lg.height,
                          [(cx, top - lg.height - 10), (cx, min(y + 24, H - m - 40 - lg.height)), (cx, m + 60)])
        img.alpha_composite(lg, spot)
    return img


FN = {"sinema": t_sinema, "album": t_album, "vhs": t_vhs, "dantel": t_dantel}


def render_covers(pid: str, t: float, title: str, subtitle: str) -> list[dict]:
    doc = store.load(pid)
    pdir = store.project_dir(pid)
    cdir = pdir / "output" / "kapaklar"
    cdir.mkdir(parents=True, exist_ok=True)
    for f in cdir.glob("*"):
        f.unlink()
    wk = pdir / "work" / "cover_base.png"
    base_frame(doc, t, wk)
    frame = Image.open(wk).convert("RGB")
    _CTX.update(_context(doc))
    out = []
    stamp = int(time.time())
    for key, fn in FN.items():
        im = fn(frame.copy(), title or doc["name"], subtitle).convert("RGB")
        png = cdir / f"kapak_{key}_{stamp}.png"
        jpg = cdir / f"kapak_{key}_{stamp}.jpg"
        im.save(png, optimize=True)
        im.save(jpg, quality=93, subsampling=0, optimize=True)
        th = pdir / "work" / f"cover_{key}_thumb.jpg"
        im.resize((360, 640), Image.LANCZOS).save(th, quality=85)
        out.append({"key": key, "label": TEMPLATES[key], "png": f"output/kapaklar/{png.name}",
                    "jpg": f"output/kapaklar/{jpg.name}", "thumb": f"work/{th.name}?v={stamp}"})
    return out
