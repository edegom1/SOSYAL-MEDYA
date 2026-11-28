"""Yayın saati seçimi. Başlangıçta GENEL VARSAYIM (doğrulanmamış önsel) kullanır; hesabın kendi verisi biriktikçe
(n örnek) ağırlık kendi verisine kayar: w = n/(n+K). Keşif için %15 olasılıkla az denenmiş slot seçilir."""
from __future__ import annotations
import random, time
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from . import db
from .config import settings

# Türkiye için genel varsayımlar (0-1). KAYNAK: yok — sektör genel kanaati; hesabınızın verisiyle değiştirilir.
PRIOR = {
    "instagram": {"wd": {12: .6, 13: .6, 19: .7, 20: .9, 21: 1.0, 22: .7}, "we": {11: .7, 12: .8, 13: .7, 20: .9, 21: .9}},
    "facebook": {"wd": {12: .6, 19: .8, 20: .9, 21: .8}, "we": {10: .6, 11: .7, 20: .8, 21: .8}},
    "youtube": {"wd": {17: .7, 18: .8, 19: .9, 20: 1.0, 21: .8}, "we": {12: .7, 15: .7, 19: .9, 20: .9}},
    "tiktok": {"wd": {18: .6, 20: .8, 21: .9, 22: 1.0, 23: .7}, "we": {13: .6, 21: .9, 22: 1.0, 23: .7}},
}
K = 10  # güven yarı-ağırlığı


def slot_key(dt: datetime) -> str:
    return f"{'we' if dt.weekday() >= 5 else 'wd'}:{dt.hour}"


def _learned(platform: str) -> dict[str, tuple[int, float]]:
    return {r["key"]: (r["n"], r["score"]) for r in db.q("SELECT key,n,score FROM learnings WHERE platform=? AND category='slot'", (platform,))}


def candidates(platform: str, now: datetime, days: int = 7):
    tz = ZoneInfo(settings.tz)
    for d in range(days + 1):
        for h in range(7, 24):
            dt = (now + timedelta(days=d)).replace(hour=h, minute=random.choice([0, 10, 20, 30, 40, 50]) if False else 0, second=0, microsecond=0)
            if dt > now + timedelta(minutes=45):
                yield dt


def choose(platform: str, taken: list[float], min_gap_min: int = 60, explore: float = 0.15, rng: random.Random | None = None) -> tuple[float, dict]:
    rng = rng or random.Random()
    tz = ZoneInfo(settings.tz)
    now = datetime.now(tz)
    learned = _learned(platform)
    scored = []
    for dt in candidates(platform, now):
        key = slot_key(dt)
        prior = PRIOR[platform]["we" if dt.weekday() >= 5 else "wd"].get(dt.hour, 0.1)
        n, ls = learned.get(key, (0, 0.0))
        w = n / (n + K)
        s = (1 - w) * prior + w * ls
        s -= 0.01 * (dt - now).total_seconds() / 3600 / 24  # çok ileri tarihleri hafif cezalandır
        if any(abs(dt.timestamp() - t) < min_gap_min * 60 for t in taken): continue
        scored.append((s, dt, key, n, prior))
    scored.sort(key=lambda x: -x[0])
    if not scored: raise RuntimeError("Uygun yayın slotu yok")
    pick, mode = scored[0], "exploit"
    under = [x for x in scored[:25] if x[3] < 3]
    if under and rng.random() < explore:
        pick, mode = rng.choice(under), "explore"
    s, dt, key, n, prior = pick
    basis = "kendi hesap verisi ağırlıklı" if n >= K else ("genel varsayım + az sayıda kendi verisi" if n else "genel varsayım (doğrulanmamış önsel)")
    return dt.timestamp(), {"slot": key, "score": round(s, 3), "samples": n, "basis": basis, "mode": mode, "local_time": dt.strftime("%A %d.%m.%Y %H:%M")}
