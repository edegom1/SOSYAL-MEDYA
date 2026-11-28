"""Kalıcı öğrenme: gerçek hesap metriklerinden saat dilimi / kanca tipi / hashtag skorları. Yetersiz veride iddia etmez (min örnek eşiği)."""
from __future__ import annotations
import math, statistics, time
from datetime import datetime
from zoneinfo import ZoneInfo
from . import db
from .config import settings

MIN_PUBS = 3      # platform başına ölçüm yapılmış en az yayın sayısı
MIN_N = 3         # bir kategori anahtarının güvenilir sayılması için örnek sayısı


def _latest() -> list[dict]:
    """Her yayın için en son metrik + yayın bilgisi."""
    rows = db.q("""SELECT p.id pid, p.platform, p.hook_type, p.published_at, p.content, m.* FROM publications p
                   JOIN metrics m ON m.publication_id=p.id AND m.id=(SELECT MAX(id) FROM metrics WHERE publication_id=p.id)
                   WHERE p.state='published'""")
    return [dict(r) for r in rows]


def _value(r: dict) -> float:
    """Tek bir yayının performans değeri: izlenme ve etkileşim (gerçekler)."""
    views = r["views"] or 0
    er = r["engagement_rate"] or 0
    ret = (r["view_pct"] or 0) / 100
    return math.log1p(views) * (1 + 4 * er + ret)


def update_all() -> None:
    data = _latest()
    now = time.time()
    by_pl: dict[str, list[dict]] = {}
    for r in data: by_pl.setdefault(r["platform"], []).append(r)
    tz = ZoneInfo(settings.tz)
    for pl, rows in by_pl.items():
        if len(rows) < MIN_PUBS: continue
        vals = [_value(r) for r in rows]; mean = statistics.mean(vals); sd = statistics.pstdev(vals) or 1.0
        agg: dict[tuple[str, str], list[float]] = {}
        for r, v in zip(rows, vals):
            z = (v - mean) / sd
            if r["published_at"]:
                dt = datetime.fromtimestamp(r["published_at"], tz)
                agg.setdefault(("slot", f"{'we' if dt.weekday() >= 5 else 'wd'}:{dt.hour}"), []).append(z)
            if r["hook_type"]: agg.setdefault(("hook", r["hook_type"]), []).append(z)
            c = db.jload(r["content"], {})
            for t in c.get("hashtags", [])[:10]: agg.setdefault(("tag", t), []).append(z)
        for (cat, key), zs in agg.items():
            n = len(zs); shrunk = (sum(zs) / n) * n / (n + 3)         # küçük örneklemde sıfıra çek
            score = 0.5 + 0.5 * math.tanh(shrunk) if cat == "slot" else math.tanh(shrunk)   # slot: 0-1, diğerleri: -1..1
            db.ex("INSERT INTO learnings(platform,category,key,n,score,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(platform,category,key) DO UPDATE SET n=excluded.n,score=excluded.score,updated_at=excluded.updated_at",
                  (pl, cat, key, n, score, now))


def hook_bias() -> dict[str, float]:
    """Kanca tipi -> öğrenilmiş sapma (-1..1). Yeterli örnek yoksa boş."""
    out: dict[str, list[float]] = {}
    for r in db.q("SELECT key,n,score FROM learnings WHERE category='hook' AND n>=?", (MIN_N,)): out.setdefault(r["key"], []).append(r["score"])
    return {k: sum(v) / len(v) for k, v in out.items()}


def top_tags(platform: str, k: int = 4) -> list[str]:
    return [r["key"] for r in db.q("SELECT key FROM learnings WHERE platform=? AND category='tag' AND n>=? AND score>0.2 ORDER BY score DESC LIMIT ?", (platform, MIN_N, k))]


def sufficiency() -> dict[str, int]:
    out = {}
    for r in _latest(): out[r["platform"]] = out.get(r["platform"], 0) + 1
    return out


def report(days: int = 7) -> str:
    since = time.time() - days * 86400
    data = [r for r in _latest() if (r["published_at"] or 0) >= since]
    suff = sufficiency()
    lines = [f"# Performans Raporu — son {days} gün ({datetime.now(ZoneInfo(settings.tz)):%d.%m.%Y})", ""]
    n_pub = db.q1("SELECT COUNT(*) n FROM publications WHERE state='published' AND published_at>=?", (since,))["n"]
    lines += [f"- Yayınlanan: **{n_pub}**, ölçümü alınmış: **{len(data)}**"]
    if settings.dry_run: lines += ["- ⚠️ Sistem KURU ÇALIŞTIRMA modunda: gerçek yayın/ölçüm yok."]
    for pl in ("instagram", "facebook", "youtube", "tiktok"):
        rows = [r for r in data if r["platform"] == pl]
        if not rows: lines += [f"\n## {pl.title()}\nBu dönemde ölçüm verisi yok."]; continue
        tv = sum(r["views"] or 0 for r in rows); best = max(rows, key=lambda r: r["views"] or 0)
        ers = [r["engagement_rate"] for r in rows if r["engagement_rate"] is not None]
        lines += [f"\n## {pl.title()}", f"- Yayın: {len(rows)}, toplam izlenme: {int(tv)}", f"- Ortalama etkileşim oranı: {statistics.mean(ers)*100:.2f}%" if ers else "- Etkileşim oranı: veri yok",
                  f"- En iyi: yayın #{best['pid']} ({int(best['views'] or 0)} izlenme, kanca tipi: {best['hook_type']})"]
        if suff.get(pl, 0) < MIN_PUBS: lines += [f"- ℹ️ Veri yetersiz ({suff.get(pl,0)}/{MIN_PUBS} yayın): kesin çıkarım yapılmıyor."]
    for cat, title in (("slot", "Öğrenilen yayın saatleri"), ("hook", "Kanca tipi performansı")):
        rs = db.q("SELECT platform,key,n,score FROM learnings WHERE category=? AND n>=? ORDER BY score DESC LIMIT 8", (cat, MIN_N))
        lines += [f"\n### {title}"] + ([f"- {r['platform']} · {r['key']} · n={r['n']} · skor={r['score']:.2f}" for r in rs] or ["- Henüz yeterli örnek yok (en az 3 yayın/anahtar gerekir)."])
    return "\n".join(lines)
