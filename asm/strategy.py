"""İçerik anlama, kanca motoru ve platforma özel içerik üretimi.
LLM varsa görsel+metin ile; yoksa şeffaf biçimde 'sezgisel' modda (confidence=low) çalışır. Her kanca 'grounding' taşır:
videonun gerçekte içerdiği neye dayandığı — yanıltıcı kanca üretimini engeller."""
from __future__ import annotations
import json, re
from pathlib import Path
from . import db, llm, log

L = log.get("strategy")

HOOK_TYPES = {
    "curiosity": "Merak uyandıran açılış", "surprising_fact": "Şaşırtıcı bilgi", "unexpected_event": "Beklenmedik olay",
    "question": "Soru ile başlama", "peak_moment": "En çarpıcı anla başlama", "emotional": "Duygusal bağ",
    "debate": "Tartışma başlatan", "loop_tease": "Sonuna kadar bekleten",
}
PLATFORMS = ["instagram", "facebook", "youtube", "tiktok"]
LIMITS = {
    "instagram": {"caption": 2200, "hashtags": 12},
    "facebook": {"caption": 3000, "hashtags": 5},
    "youtube": {"title": 100, "description": 5000, "tags_chars": 480},
    "tiktok": {"caption": 2200, "hashtags": 6},
}


def channel_profile() -> dict:
    return db.kv_get("channel_profile", {"niche": "", "tone": "samimi, net, abartısız", "language": "tr", "forbidden": [], "cta": "", "name": ""})


def read_hint(path: Path) -> dict:
    """Video yanındaki <ad>.json / <ad>.txt veya dosya adından ipucu."""
    hint: dict = {"topic": None, "keywords": [], "notes": ""}
    for ext in (".json", ".txt"):
        side = path.with_suffix(ext)
        if side.exists():
            try:
                if ext == ".json":
                    hint.update(json.loads(side.read_text(encoding="utf-8")))
                else:
                    hint["notes"] = side.read_text(encoding="utf-8")[:2000]
                    hint["topic"] = hint["topic"] or hint["notes"].splitlines()[0][:80]
            except Exception as e:
                L.warning("sidecar okunamadı %s: %s", side, e)
    if not hint["topic"]:
        name = re.sub(r"[_\-.]+", " ", re.sub(r"^[0-9a-f]{12}_", "", path.stem)).strip()
        if not re.fullmatch(r"(?i)(vid|video|img|mov|clip|dsc|pxl|screen\s?recording)?[\s\d]*", name):
            hint["topic"] = name
    return hint


def understand(analysis: dict, hint: dict) -> dict:
    ch = channel_profile()
    frames = [Path(f["path"]) for f in analysis.get("frames", [])][:6]
    if llm.available() and frames:
        try:
            r = llm.complete_json(
                "Sen deneyimli bir sosyal medya içerik analistisin. Verilen kareler bir videodan alındı. SADECE karelerde ve ipuçlarında GERÇEKTEN görünen şeyleri yaz; görmediğin şeyi uydurma.",
                f"Kanal profili: {json.dumps(ch, ensure_ascii=False)}\nKullanıcı ipucu: {json.dumps(hint, ensure_ascii=False)}\nTeknik: süre={analysis['duration']:.0f}s yön={analysis['orientation']} sahne_kesme={analysis['scene_cuts']}\n"
                'JSON döndür: {"topic":str,"category":str,"summary":str,"audience":{"who":str,"age_range":str,"interests":[str]},"keywords":[str],"key_moments":[{"t":float,"what":str}],"language":str,"safety_flags":[str],"confidence":"low|medium|high"}. '
                "safety_flags olası değerler: copyrighted_music, third_party_footage, minors, medical_claim, violence, brand_logos, adult_content, none.",
                images=frames, max_tokens=1500)
            r["source"] = "llm_vision"
            return r
        except Exception as e:
            L.warning("LLM anlama başarısız, sezgisel moda düşüldü: %s", e)
    topic = hint.get("topic") or ch.get("niche") or "Yeni video"
    return {"topic": topic, "category": ch.get("niche") or "genel", "summary": hint.get("notes") or "", "audience": {"who": f"{ch.get('niche') or 'genel'} ilgilileri (tahmin)", "age_range": "belirsiz", "interests": hint.get("keywords", [])},
            "keywords": hint.get("keywords", []) or [w for w in re.findall(r"\w{4,}", topic.lower())][:5], "key_moments": [{"t": h["t"], "what": "en belirgin sahne değişimi"} for h in analysis.get("highlights", [])[:2] if h.get("score") is not None],
            "language": ch.get("language", "tr"), "safety_flags": ["unknown"], "confidence": "low", "source": "heuristic",
            "note": "ANTHROPIC_API_KEY olmadığı/başarısız olduğu için görsel anlama yapılmadı; konu kullanıcı ipucu/dosya adından alındı."}


def _hook_candidates_fallback(u: dict, an: dict) -> list[dict]:
    t = u["topic"]; hl = (an.get("highlights") or [{}])[0]
    c = [
        {"type": "question", "text": f"{t}: Sen bunu biliyor muydun?", "grounding": "video konusu (kullanıcı/dosya adı)", "plan": {"overlay": True}},
        {"type": "curiosity", "text": f"{t} — sonunu kaçırma", "grounding": "videonun tamamı", "plan": {"overlay": True}},
        {"type": "debate", "text": f"{t} hakkında sen ne düşünüyorsun?", "grounding": "video konusu", "plan": {"overlay": True}},
        {"type": "emotional", "text": f"{t} ile ilgili herkesin yaşadığı o an", "grounding": "video konusu (genel)", "plan": {"overlay": True}},
        {"type": "loop_tease", "text": f"{t}: en iyi kısım sonda", "grounding": "videonun tamamı", "plan": {"overlay": True}},
    ]
    if hl.get("score") is not None and hl.get("t") is not None and an["duration"] > 12 and hl["t"] > 4:   # yalnızca GERÇEK sahne değişimi varsa
        c.append({"type": "peak_moment", "text": f"{t} — en çarpıcı an başa alındı", "grounding": f"{hl['t']} sn'deki en belirgin sahne değişimi", "plan": {"overlay": True, "reorder_peak": {"t": hl["t"], "len": 2.5}}})
    return c


def generate_hooks(u: dict, an: dict, terms: list[str]) -> list[dict]:
    cands = None
    if llm.available():
        try:
            cands = llm.complete_json(
                "Sen viral kanca yazarı bir içerik stratejistisin. Kanca videonun GERÇEK içeriğine dayanmalı; olmayan olay/iddia/rakam yazma. Türkçe yaz, 3-9 kelime, 3 saniyede okunur.",
                f"Video anlama: {json.dumps(u, ensure_ascii=False)}\nİlk 3 sn analizi: {json.dumps(an.get('hook_windows', {}).get('first_3s'))}\nVerilmiş en çarpıcı sahne: {an.get('highlights')}\nGüncel arama/trend terimleri (doğrulanmış): {terms[:15]}\n"
                f"En az 6 farklı kanca üret, tipler: {list(HOOK_TYPES)}. JSON liste: [{{\"type\":..,\"text\":..,\"grounding\":\"videoda neye dayanıyor\",\"plan\":{{\"overlay\":true,\"reorder_peak\":{{\"t\":sn,\"len\":sn}} veya yok}}}}]",
                max_tokens=2000)
        except Exception as e:
            L.warning("LLM kanca üretimi başarısız: %s", e)
    cands = cands or _hook_candidates_fallback(u, an)
    return [c for c in cands if isinstance(c, dict) and c.get("text") and c.get("type") in HOOK_TYPES]


def score_hook(h: dict, u: dict, an: dict, terms: list[str], learned: dict[str, float]) -> float:
    s = 50.0
    n = len(h["text"].split())
    s += 10 if 3 <= n <= 9 else -10
    if h["type"] in ("question", "curiosity", "peak_moment"): s += 5
    low = h["text"].lower()
    if any(w.lower() in low for w in u.get("keywords", []) if len(w) > 3): s += 8
    if any(t.lower() in low or any(p in low for p in t.lower().split() if len(p) > 4) for t in terms[:30]): s += 6
    if h["type"] == "peak_moment" and (an.get("highlights") or [{}])[0].get("score", 0) and an["highlights"][0]["score"] > 0.5: s += 10
    w3 = an.get("hook_windows", {}).get("first_3s") or {}
    if w3.get("scene_cuts", 0) == 0 and h["type"] == "peak_moment": s += 8     # açılış zayıfsa en iyi sahneyi öne al
    if not h.get("grounding"): s -= 30                                           # dayanaksız kanca cezası
    s += learned.get(h["type"], 0) * 20                                           # geçmiş performanstan öğrenilen (−1..+1)
    return round(s, 1)


def select_hook(hooks: list[dict], u: dict, an: dict, terms: list[str], learned: dict[str, float]) -> tuple[dict, list[dict]]:
    scored = [dict(h, score=score_hook(h, u, an, terms, learned)) for h in hooks]
    scored.sort(key=lambda x: -x["score"])
    return scored[0], scored


def hashtagify(term: str) -> str | None:
    w = re.sub(r"[^\w]", "", term.title().replace(" ", ""), flags=re.U)
    return f"#{w}" if 3 <= len(w) <= 30 and not w.isdigit() else None


def _tags(u: dict, terms: list[str], n: int, learned_tags: list[str]) -> list[str]:
    cand = [*learned_tags, *u.get("keywords", []), u["topic"], *[t for t in terms if len(t.split()) <= 3]]
    out: list[str] = []
    for c in cand:
        h = hashtagify(c)
        if h and h.lower() not in [o.lower() for o in out]: out.append(h)
        if len(out) >= n: break
    return out


def _fallback_platform_content(p: str, u: dict, hook: dict, terms: list[str], an: dict, ch: dict, learned_tags: list[str]) -> dict:
    topic = u["topic"]; summ = u.get("summary") or ""
    cta = ch.get("cta") or ""
    if p == "instagram":
        tags = _tags(u, terms, 8, learned_tags)
        return {"caption": f"{hook['text']}\n\n{summ}\n\nBeğendiysen kaydet, arkadaşına gönder. Sen ne düşünüyorsun? 👇\n{cta}\n\n{' '.join(tags)}".strip(), "hashtags": tags, "story": an["duration"] > 8, "cover_text": hook["text"]}
    if p == "facebook":
        tags = _tags(u, terms, 3, learned_tags)
        return {"caption": f"{hook['text']}\n\n{summ}\n\nSizce nasıl? Yorumlarda tartışalım, arkadaşlarınızla paylaşın.\n{cta}\n{' '.join(tags)}".strip(), "hashtags": tags, "format": "reel" if an["orientation"] != "horizontal" and an["duration"] <= 90 else "video"}
    if p == "youtube":
        title = (f"{topic} | {hook['text']}" if len(topic) + len(hook["text"]) < 88 else hook["text"])[:100]
        tags = [t for t in dict.fromkeys([*u.get("keywords", []), topic, *[t for t in terms if len(t.split()) <= 4][:12]])]
        acc, tot = [], 0
        for t in tags:
            if tot + len(t) + 1 > 480: break
            acc.append(t); tot += len(t) + 1
        hs = _tags(u, terms, 3, [])
        chap = ""
        if an["duration"] > 300 and an.get("scenes"):
            marks = [0.0] + [s["t"] for s in sorted(an["scenes"], key=lambda x: -x["score"])[:6]]
            chap = "\n\nBölümler (otomatik, sahne değişimlerine göre):\n" + "\n".join(f"{int(m//60):02d}:{int(m%60):02d} Bölüm {i+1}" for i, m in enumerate(sorted(set(marks))))
        return {"title": title, "description": f"{summ or hook['text']}\n\nAbone olup bildirimleri açmayı unutma!\n{cta}{chap}\n\n{' '.join(hs)}".strip(), "tags": acc, "is_short": an["kind"] == "short" and an.get("shorts_eligible", False),
                "playlist_suggestion": u.get("category") or topic}
    tags = _tags(u, terms, 4, learned_tags)
    return {"caption": f"{hook['text']} {' '.join(tags)}", "hashtags": tags, "sound_note": "Trend ses araştırması resmi API ile yapılamaz; telif nedeniyle yalnızca özgün/lisanslı ses kullanılır."}


def build_platform_content(u: dict, hook: dict, terms: list[str], an: dict, learned_tags: dict[str, list[str]]) -> dict[str, dict]:
    ch = channel_profile()
    if llm.available():
        try:
            r = llm.complete_json(
                "Sen Türkiye pazarına hâkim bir sosyal medya ajansısın. Her platform için BİRBİRİNDEN FARKLI, platformun kullanıcı davranışına uygun metin yaz. Videoda olmayan şeyi vaat etme. Resmi olmayan algoritma iddiası yapma.",
                f"Kanal: {json.dumps(ch, ensure_ascii=False)}\nVideo: {json.dumps({k: u.get(k) for k in ('topic','summary','audience','keywords','key_moments')}, ensure_ascii=False)}\nSeçilen kanca: {hook['text']} ({hook['type']})\nSüre: {an['duration']:.0f}s, yön: {an['orientation']}\nDoğrulanmış trend/arama terimleri: {terms[:25]}\n"
                f"Limitler: {json.dumps(LIMITS)}\nJSON: {{\"instagram\":{{\"caption\",\"hashtags\":[#..],\"story\":bool,\"cover_text\"}},\"facebook\":{{\"caption\",\"hashtags\",\"format\":\"reel|video\"}},\"youtube\":{{\"title\",\"description\",\"tags\":[],\"playlist_suggestion\",\"is_short\":bool}},\"tiktok\":{{\"caption\",\"hashtags\",\"sound_note\"}}}}",
                max_tokens=3500)
            if all(p in r for p in PLATFORMS):
                return r
        except Exception as e:
            L.warning("LLM platform içeriği başarısız: %s", e)
    return {p: _fallback_platform_content(p, u, hook, terms, an, ch, learned_tags.get(p, [])) for p in PLATFORMS}
