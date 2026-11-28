"""AI İçerik Direktörü: trend + kendi performansınız + geçmiş videolarla yeni konu/seri/haftalık takvim önerir."""
from __future__ import annotations
import time
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from . import db, learning, llm, log, research, strategy
from .config import settings

L = log.get("director")


def refresh_trends() -> dict:
    """Kanal nişi tohumlarıyla güncel trend/öneri toplar ve önbelleğe yazar."""
    ch = strategy.channel_profile()
    seeds = [s.strip() for s in (ch.get("niche") or "").split(",") if s.strip()][:3]
    out = {"ts": time.time(), "trends": research.google_trends_tr(), "suggest": {}}
    for s in seeds:
        out["suggest"][s] = {"google": research.autocomplete(s, "google"), "youtube": research.autocomplete(s, "youtube")}
    db.kv_set("trend_cache", out)
    return out


def _past_videos() -> list[dict]:
    rows = db.q("SELECT v.id, v.filename, s.data FROM videos v LEFT JOIN strategies s ON s.video_id=v.id ORDER BY v.id DESC LIMIT 20")
    return [{"id": r["id"], "topic": (db.jload(r["data"], {}).get("understanding", {}) or {}).get("topic") or r["filename"]} for r in rows]


def propose(n: int = 7) -> list[dict]:
    ch = strategy.channel_profile(); cache = db.kv_get("trend_cache") or refresh_trends()
    past = _past_videos()
    terms = []
    if cache["trends"]["status"] == "ok": terms += [t["term"] for t in cache["trends"]["data"]]
    for s, d in cache["suggest"].items():
        for k in ("google", "youtube"):
            if d[k]["status"] == "ok": terms += d[k]["data"]
    ideas: list[dict] = []
    if llm.available():
        try:
            ideas = llm.complete_json("Sen bir içerik direktörüsün; kanal kimliğini koru, trendleri uygunsa kullan, uydurma istatistik yazma.",
                f"Kanal: {ch}\nSon videolar: {past[:10]}\nDoğrulanmış güncel terimler: {terms[:40]}\nKanca performansı (kendi verimiz): {learning.hook_bias()}\n{n} yeni video fikri üret; bazıları serilerin parçası olsun. JSON liste: [{{\"title\",\"rationale\",\"series\"}}]", max_tokens=2500)
        except Exception as e:
            L.warning("LLM fikir üretimi başarısız: %s", e)
    if not ideas:
        niche_words = {w.lower() for w in (ch.get("niche") or "").replace(",", " ").split() if len(w) > 3}
        scored = sorted(set(terms), key=lambda t: -sum(1 for w in niche_words if w in t.lower()))
        for t in scored[:n]:
            ideas.append({"title": t, "rationale": "Güncel arama/trend verisinden (doğrulanmış) türetildi; kanal nişiyle örtüşme sezgisel olarak sıralandı.", "series": None})
        for p in past[:2]:
            if len(ideas) < n + 2: ideas.append({"title": f"Devam videosu: {p['topic']} — 2. bölüm", "rationale": "Önceki videonun devamı (performans verisi yoksa yalnızca öneridir).", "series": p["topic"]})
        if not ideas: ideas = [{"title": "Kanal nişi tanımlı değil", "rationale": "Sistem Ayarları'nda kanal profili/nişi girin; trend verisi alınamadı ya da boş.", "series": None}]
    for i in ideas:
        db.ex("INSERT INTO ideas(title,rationale,series,source,created_at) VALUES(?,?,?,?,?)", (i["title"], i.get("rationale"), i.get("series"), "llm" if llm.available() else "heuristic", time.time()))
    return ideas


def weekly_calendar() -> list[dict]:
    ch = strategy.channel_profile(); per_week = int(ch.get("posts_per_week", 3) or 3)
    ideas = db.q("SELECT * FROM ideas WHERE status='proposed' ORDER BY id DESC LIMIT ?", (per_week,))
    tz = ZoneInfo(settings.tz); today = datetime.now(tz)
    days = [today + timedelta(days=d) for d in range(1, 8)]
    step = max(1, 7 // max(per_week, 1))
    return [{"date": days[min(i * step, 6)].strftime("%d.%m.%Y %A"), "idea": r["title"], "why": r["rationale"], "series": r["series"]} for i, r in enumerate(ideas)]
