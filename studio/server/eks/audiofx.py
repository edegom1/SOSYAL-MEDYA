"""Ses Stüdyosu: konuşma odaklı, doğal karakteri koruyan işlem zinciri."""
from __future__ import annotations

DENOISE = {"kapali": None, "hafif": (8, -50), "orta": (12, -45), "guclu": (18, -40)}


def speech_chain(audio: dict, hum: dict | None) -> list[str]:
    f = ["highpass=f=75:poles=2"]
    if hum and hum.get("detected"):
        base = int(hum.get("freq", 50))
        for k in (1, 2, 3):
            f.append(f"bandreject=f={base * k}:width_type=q:w=12")
    d = DENOISE.get(audio.get("denoise", "orta"))
    if d:
        nr, nf = d
        f.append(f"afftdn=nr={nr}:nf={nf}:tn=1")
    if audio.get("clarity", True):
        f += ["equalizer=f=250:t=q:w=1.0:g=-2", "equalizer=f=3200:t=q:w=1.2:g=2.5",
              "deesser=i=0.25:m=0.5:f=0.5"]
    g = float(audio.get("speech_gain_db", 0) or 0)
    if abs(g) > 0.05:
        f.append(f"volume={g:.1f}dB")
    if audio.get("leveling", True):
        f.append("dynaudnorm=f=300:g=21:p=0.9:m=6:s=8")
    if audio.get("limiter", True):
        f.append("acompressor=threshold=-16dB:ratio=3:attack=4:release=120:makeup=1")
    return f


def db_from_slider(v: float) -> float:
    """0..100 kaydırıcı → konuşmaya göre dB (100 ≈ -6 dB, 50 ≈ -20 dB, 10 ≈ -36 dB)."""
    v = max(1.0, min(100.0, float(v)))
    return -6 - (100 - v) * 0.34
