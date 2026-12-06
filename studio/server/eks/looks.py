"""90'lar görüntü profilleri → FFmpeg filtre zinciri.

Tüm efektler bilinçli olarak sınırlıdır: yüzler doğal kalsın, kalite düşmesin."""
from __future__ import annotations

PRESETS = {
    "orijinal": {"label": "Orijinal", "desc": "Hiçbir renk düzenlemesi yok.",
                 "temperature": 0, "contrast": 0, "brightness": 0, "saturation": 0, "sharpness": 0,
                 "grain": 0, "vignette": 0, "vhs": 0, "analog": 0},
    "dogal_nostalji": {"label": "Doğal Nostalji", "desc": "Çok hafif sıcaklık ve doku; yüzler tamamen doğal.",
                       "temperature": 25, "contrast": 5, "brightness": 0, "saturation": -6, "sharpness": 10,
                       "grain": 10, "vignette": 15, "vhs": 0, "analog": 0},
    "sinematik_90": {"label": "90'lar Sinematik", "desc": "Sinema filmi gibi derin tonlar, ince film greni.",
                     "temperature": 30, "contrast": 12, "brightness": -3, "saturation": -10, "sharpness": 15,
                     "grain": 25, "vignette": 30, "vhs": 0, "analog": 20},
    "sicak_aile": {"label": "Sıcak Aile Nostaljisi", "desc": "Soba ışığı gibi sıcak, yumuşak, samimi.",
                   "temperature": 50, "contrast": 6, "brightness": 4, "saturation": -4, "sharpness": 10,
                   "grain": 15, "vignette": 25, "vhs": 0, "analog": 10},
    "vhs_kaset": {"label": "VHS Kaset", "desc": "Aile kamerası kaydı hissi: renk kayması, tarama çizgisi.",
                  "temperature": 15, "contrast": 8, "brightness": 0, "saturation": -15, "sharpness": 0,
                  "grain": 35, "vignette": 20, "vhs": 60, "analog": 40},
    "eski_tv": {"label": "Eski Televizyon", "desc": "Tüplü televizyon ekranı: soluk renk, koyu kenarlar.",
                "temperature": 10, "contrast": 15, "brightness": 0, "saturation": -25, "sharpness": 5,
                "grain": 40, "vignette": 55, "vhs": 30, "analog": 50},
}

KEYS = ("temperature", "contrast", "brightness", "saturation", "sharpness", "grain", "vignette", "vhs", "analog")


def _clamp(v, lo, hi):
    return max(lo, min(hi, float(v)))


def build_filters(look: dict, width: int, height: int, full: bool = True) -> list[str]:
    """Renk düzeltmesi + doku filtreleri. full=False ise yalnızca renk (kapak arka planı vb.)."""
    k = _clamp(look.get("intensity", 100), 0, 150) / 100
    p = {key: _clamp(look.get(key, 0), -100, 100) * k for key in KEYS}
    f: list[str] = []
    if abs(p["temperature"]) > 0.5:
        # 6500K nötr; +100 → 4000K (sıcak). pl=0.6 parlaklığı korur (yüz tonları bozulmaz)
        temp = int(6500 - p["temperature"] * 25)
        f.append(f"colortemperature=temperature={temp}:mix={min(1.0, 0.35 + abs(p['temperature']) / 160):.2f}:pl=0.6")
    if p["analog"] > 0.5:
        lift = p["analog"] / 100 * 0.06
        f.append(f"curves=all='0/{lift:.3f} 0.5/0.5 1/{1 - lift * 0.6:.3f}'")
    c = 1 + p["contrast"] / 200
    b = p["brightness"] / 500
    s = 1 + p["saturation"] / 100
    if abs(c - 1) > 0.002 or abs(b) > 0.001 or abs(s - 1) > 0.002:
        f.append(f"eq=contrast={c:.3f}:brightness={b:.3f}:saturation={max(0.0, s):.3f}")
    if not full:
        return f
    if p["sharpness"] > 0.5:
        f.append(f"unsharp=5:5:{p['sharpness'] / 100 * 0.9:.2f}:5:5:0")
    if p["analog"] > 0.5:
        f.append(f"gblur=sigma={p['analog'] / 100 * 0.6:.2f}")
    if p["vhs"] > 0.5:
        sh = max(1, int(round(p["vhs"] / 100 * 4 * width / 1080)))
        f.append(f"chromashift=cbh={sh}:crh=-{sh}")
        f.append(f"drawgrid=w=iw:h={max(2, int(3 * height / 1920))}:t=1:c=black@{p['vhs'] / 100 * 0.12:.3f}")
    if p["grain"] > 0.5:
        f.append(f"noise=c0s={p['grain'] / 100 * 14:.1f}:c0f=t+u:c1s={p['grain'] / 100 * 4:.1f}:c1f=t")
    if p["vignette"] > 0.5:
        ang = 0.18 + p["vignette"] / 100 * 0.55
        f.append(f"vignette=angle={ang:.3f}")
    return f
