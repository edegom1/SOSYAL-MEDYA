"""Canlı internet araştırması. Her kaynak {status, data, note} döner:
  ok | unavailable (ağ/erişim hatası) | not_configured (anahtar yok) | no_api (resmi API yok → manuel girdi)
Erişilemeyen kaynak için veri UYDURULMAZ."""
from __future__ import annotations
import re, time, xml.etree.ElementTree as ET
from urllib.parse import quote
import httpx
from .config import settings
from . import db, llm, log

L = log.get("research")
UA = {"User-Agent": "Mozilla/5.0 (compatible; asm-research/0.1)"}


def _res(status: str, data=None, note: str = "") -> dict:
    return {"status": status, "data": data if data is not None else [], "note": note}


def google_trends_tr() -> dict:
    """Google Trends 'Trending now' RSS (kamuya açık besleme)."""
    try:
        r = httpx.get(f"https://trends.google.com/trending/rss?geo=TR", headers=UA, timeout=20, follow_redirects=True)
        r.raise_for_status()
        root = ET.fromstring(r.text)
        items = []
        for it in root.iter("item"):
            t = it.findtext("title"); tr = it.findtext("{https://trends.google.com/trending/rss}approx_traffic")
            if t: items.append({"term": t, "traffic": tr})
        return _res("ok", items[:25], "Google Trends TR günlük trend aramalar")
    except Exception as e:
        return _res("unavailable", note=f"Google Trends erişilemedi: {type(e).__name__}")


def _suggest(client: str, q: str, ds: str | None = None) -> list[str]:
    url = f"https://suggestqueries.google.com/complete/search?client={client}&hl={settings.language}&q={quote(q)}" + (f"&ds={ds}" if ds else "")
    r = httpx.get(url, headers=UA, timeout=15)
    r.raise_for_status()
    return [s for s in r.json()[1] if isinstance(s, str)]


def autocomplete(seed: str, kind: str) -> dict:
    """Google/YouTube arama önerileri = gerçek kullanıcı arama terimlerinin kamuya açık göstergesi."""
    try:
        return _res("ok", _suggest("firefox", seed, "yt" if kind == "youtube" else None)[:12], f"{kind} otomatik tamamlama: '{seed}'")
    except Exception as e:
        return _res("unavailable", note=f"{kind} autocomplete erişilemedi: {type(e).__name__}")


def youtube_search(seed: str) -> dict:
    if not settings.youtube_api_key:
        return _res("not_configured", note="YOUTUBE_API_KEY yok: benzer video/rakip analizi yapılamadı")
    try:
        k = settings.youtube_api_key
        r = httpx.get("https://www.googleapis.com/youtube/v3/search", params={"part": "snippet", "q": seed, "type": "video", "maxResults": 10,
                      "regionCode": "TR", "relevanceLanguage": settings.language, "order": "viewCount", "publishedAfter": time.strftime("%Y-%m-%dT00:00:00Z", time.gmtime(time.time() - 90 * 86400)), "key": k}, timeout=20)
        r.raise_for_status()
        items = r.json().get("items", [])
        ids = ",".join(i["id"]["videoId"] for i in items)
        stats = {}
        if ids:
            s = httpx.get("https://www.googleapis.com/youtube/v3/videos", params={"part": "statistics,contentDetails", "id": ids, "key": k}, timeout=20).json()
            stats = {v["id"]: v for v in s.get("items", [])}
        out = []
        for i in items:
            v = stats.get(i["id"]["videoId"], {})
            st = v.get("statistics", {})
            out.append({"id": i["id"]["videoId"], "title": i["snippet"]["title"], "channel": i["snippet"]["channelTitle"], "channel_id": i["snippet"]["channelId"],
                        "published": i["snippet"]["publishedAt"], "views": int(st.get("viewCount", 0)), "likes": int(st.get("likeCount", 0)), "comments": int(st.get("commentCount", 0))})
        return _res("ok", out, f"YouTube son 90 gün, TR, '{seed}' en çok izlenenler")
    except Exception as e:
        return _res("unavailable", note=f"YouTube API hatası: {type(e).__name__}: {str(e)[:120]}")


def youtube_competitors() -> dict:
    """Takip edilen YouTube rakip kanallarının güncel istatistikleri (resmi API)."""
    rows = db.q("SELECT * FROM competitors WHERE platform='youtube'")
    if not rows: return _res("not_configured", note="Rakip kanal tanımlı değil (Rakip Analizi sayfasından ekleyin)")
    if not settings.youtube_api_key: return _res("not_configured", note="YOUTUBE_API_KEY yok")
    out = []
    for c in rows:
        try:
            h = c["handle"].lstrip("@")
            r = httpx.get("https://www.googleapis.com/youtube/v3/channels", params={"part": "snippet,statistics", "forHandle": h, "key": settings.youtube_api_key}, timeout=20).json()
            it = (r.get("items") or [None])[0]
            if it:
                st = it["statistics"]
                out.append({"handle": c["handle"], "title": it["snippet"]["title"], "subs": int(st.get("subscriberCount", 0)), "videos": int(st.get("videoCount", 0)), "views": int(st.get("viewCount", 0))})
        except Exception as e:
            out.append({"handle": c["handle"], "error": type(e).__name__})
    return _res("ok", out, "Rakip kanal istatistikleri (YouTube Data API)")


def llm_web_research(topic: str, hints: str) -> dict:
    """Anthropic web_search aracıyla güncel web araştırması (ücretli; bütçe korumalı)."""
    if not llm.available():
        return _res("not_configured", note="LLM anahtarı yok/bütçe doldu: web araştırma özeti üretilmedi")
    try:
        txt = llm.complete("Sen bir sosyal medya araştırmacısısın. Yalnızca arama sonuçlarında gördüğün bilgileri aktar; kaynak belirt; emin olmadığını 'doğrulanamadı' diye işaretle.",
                           f"Türkiye'de '{topic}' konusunda (ipuçları: {hints}) son dönemde Instagram/TikTok/YouTube/Facebook'ta ne tür içerikler ilgi görüyor? Rakip/benzer içerik üreticilerini, popüler format ve hashtag'leri özetle. Kısa madde madde yaz.", web_search=True, max_tokens=1500)
        return _res("ok", txt, "Claude web_search özeti (kaynaklı, ücretli)")
    except Exception as e:
        return _res("unavailable", note=f"Web araştırma hatası: {str(e)[:150]}")


def manual_only(platform: str, what: str) -> dict:
    return _res("no_api", note=f"{platform} {what} için resmi/genel API yok; scraping yapılmaz. Panelden manuel not girebilirsiniz.")


def manual_notes() -> dict:
    notes = db.kv_get("manual_research_notes", [])
    return _res("ok" if notes else "not_configured", notes, "Kullanıcının elle girdiği trend/rakip notları")


def seeds_for(video_hint: dict) -> list[str]:
    seeds = [s for s in (video_hint.get("topic"), *video_hint.get("keywords", [])) if s]
    return list(dict.fromkeys(seeds))[:3]


def run(video_id: int, hint: dict) -> dict:
    """Tüm kaynakları çalıştırır, sonuçları DB'ye yazar ve birleşik özet döndürür."""
    seeds = seeds_for(hint)
    results: dict[str, dict] = {"google_trends_tr": google_trends_tr()}
    for s in seeds[:2]:
        results[f"google_suggest:{s}"] = autocomplete(s, "google")
        results[f"youtube_suggest:{s}"] = autocomplete(s, "youtube")
    if seeds:
        results[f"youtube_search:{seeds[0]}"] = youtube_search(seeds[0])
        results["llm_web_research"] = llm_web_research(seeds[0], ", ".join(seeds))
    results["youtube_competitors"] = youtube_competitors()
    results["tiktok_creative_center"] = manual_only("TikTok Creative Center", "trend/hashtag/ses verisi")
    results["instagram_trends"] = manual_only("Instagram", "Reels trend verisi")
    results["facebook_trends"] = manual_only("Facebook", "topluluk trend verisi")
    results["manual_notes"] = manual_notes()
    now = time.time()
    db.ex("DELETE FROM research WHERE video_id=?", (video_id,))
    for k, v in results.items():
        db.ex("INSERT INTO research(video_id,source,status,data,note,fetched_at) VALUES(?,?,?,?,?,?)", (video_id, k, v["status"], db.jdump(v["data"]), v["note"], now))
    ok = [k for k, v in results.items() if v["status"] == "ok"]
    return {"sources_ok": ok, "sources_total": len(results), "results": results,
            "data_quality": "yüksek" if len(ok) >= 5 else "orta" if len(ok) >= 3 else "düşük"}


def trend_terms(res: dict) -> list[str]:
    """Araştırmadan doğrulanmış terimleri (gerçek arama/trend verisi) tek listeye toplar."""
    terms: list[str] = []
    for k, v in res["results"].items():
        if v["status"] != "ok": continue
        if k == "google_trends_tr": terms += [i["term"] for i in v["data"]]
        elif k.startswith(("google_suggest", "youtube_suggest")): terms += v["data"]
        elif k.startswith("youtube_search"): terms += [i["title"] for i in v["data"]]
    seen, out = set(), []
    for t in terms:
        if t.lower() not in seen: seen.add(t.lower()); out.append(t)
    return out
