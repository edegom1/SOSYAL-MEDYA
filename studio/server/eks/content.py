"""Yönetmen motoru: kurgu önerileri, hook, kapanış sorusu ve TikTok yayın metinleri.

Kural: Yalnızca videoda gerçekten geçen sözcüklere/temalara dayanır. Olmayan olay,
diyalog veya yıl uydurmaz."""
from __future__ import annotations

import re
import uuid

from .textutil import tr_lower
from .timeline import overlaps_speech
from .transcribe import words_of

THEMES = {
    "kis": {"label": "Kış akşamı", "words": ["kış", "soba", "sobanın", "odun", "kömür", "soğuk", "üşü",
                                              "battaniye", "yorgan", "kestane"]},
    "sofra": {"label": "Aile sofrası", "words": ["yemek", "sofra", "çorba", "mercimek", "ekmek", "pilav", "çay",
                                                 "kahvaltı", "tabak", "acıktım", "aç", "afiyet", "dolma", "börek",
                                                 "tadı", "yemeklerin", "yemekten", "çorbanı"]},
    "aile": {"label": "Aile", "words": ["anne", "baba", "dede", "nine", "babaanne", "anneanne", "kardeş", "abla",
                                        "abi", "ağabey", "oğlum", "kızım", "evlat", "aile"]},
    "televizyon": {"label": "90'lar televizyonu", "words": ["televizyon", "televizyonu", "tv", "haber",
                                                            "haberler", "dizi", "kanal", "trt", "anten",
                                                            "çizgi film", "kumanda"]},
    "okul": {"label": "Okul hayatı", "words": ["okul", "okula", "öğretmen", "ders", "ödev", "ödevini", "teneffüs",
                                               "karne", "önlük", "sınıf", "beslenme"]},
    "sokak": {"label": "Sokak oyunları", "words": ["sokak", "top", "saklambaç", "misket", "ip atlama",
                                                   "bisiklet", "oyun", "arkadaş"]},
    "kar": {"label": "Kar oyunları", "words": ["kar", "karda", "karlar", "kartopu", "kardan adam", "kızak",
                                               "kayacağ", "kayal", "kayıyor", "kaydı", "buz", "eldiven"]},
    "misket": {"label": "Misket / bilye", "words": ["misket", "bilye", "bilyelerini", "zıpzıp", "cam bilye",
                                                    "iddia", "tek atış", "çukur"]},
    "bayram": {"label": "Bayram", "words": ["bayram", "şeker", "harçlık", "bayramlık", "el öp"]},
    "komsu": {"label": "Komşuluk", "words": ["komşu", "misafir", "teyze", "mahalle", "kapı"]},
    "ozlem": {"label": "Özlem / eski günler", "words": ["küçükken", "eskiden", "zamanında", "zamanımızda",
                                                        "bizim zaman", "hatırlıyor", "özledim", "çocukluğ",
                                                        "bir başka", "başkaydı", "nerede o"]},
}

TAGS = {
    "base": ["#90lar", "#nostalji", "#eskilerdenkimkaldi"],
    "kis": ["#kışakşamı", "#soba"], "sofra": ["#ailesofrası", "#evyemekleri"],
    "aile": ["#aile", "#anneyemekleri"], "televizyon": ["#90larınçocukları", "#eskitelevizyon"],
    "okul": ["#okulanıları", "#90larınçocukları"], "sokak": ["#sokakoyunları", "#çocukluk"],
    "kar": ["#kar", "#karoyunları", "#kızak"],
    "misket": ["#misket", "#bilye", "#sokakoyunları"],
    "bayram": ["#bayram", "#eskibayramlar"], "komsu": ["#komşuluk", "#mahallekültürü"],
    "ozlem": ["#çocukluğum", "#eskigünler"],
}


def _norm(text: str) -> str:
    return tr_lower(text)


def detect_themes(text: str) -> dict[str, list[str]]:
    low = _norm(text)
    found = {}
    for key, th in THEMES.items():
        hits = sorted({w for w in th["words"] if re.search(r"\b" + re.escape(w), low)})
        if hits:
            found[key] = hits
    return found


def full_text(doc: dict) -> str:
    tr = doc.get("transcript") or {}
    return " ".join(s["text"] for s in tr.get("segments", []))


def _year(name: str) -> str | None:
    m = re.search(r"\b(19[89]\d)\b(?!['’]?\s*(?:l[ıi]|lar|ler))", name or "")
    return m.group(1) if m else None


def _id() -> str:
    return uuid.uuid4().hex[:8]


# ===================================================================== kurgu önerileri
REACTION_RE = re.compile(r"^\W*(hayda|vay|oha|aa+|eyvah|yuh|olamaz|ne oldu|nasıl|inanmıyorum|ooo+|hah)")


def cut_suggestions(doc: dict) -> list[dict]:
    a = doc["analysis"]
    dur = a["duration"]
    words = words_of(doc.get("transcript"))
    scenes = [s["t"] for s in a["events"]["scenes"]]
    motion = [m for m in (a.get("motion_per_sec") or []) if m is not None]
    med_motion = sorted(motion[:-1] or [0])[len(motion[:-1] or [0]) // 2] if motion else 0
    out: list[dict] = []

    def add(s, e, kind, reason, conf, detail=""):
        s, e = round(max(0.0, s), 2), round(min(dur, e), 2)
        if e - s < 0.3:
            return
        if overlaps_speech(s, e, words, pad=0.12):
            return  # güvenlik: konuşmaya asla dokunma
        out.append({"id": _id(), "start": s, "end": e, "kind": kind, "reason": reason, "detail": detail,
                    "confidence": conf, "status": "pending", "origin": "auto"})

    if words:
        segs = [(w["s"], w["e"]) for w in words]
        first, last = segs[0][0], segs[-1][1]
        # baştaki ölü süre
        if first > 0.9:
            vis = any(t < first for t in scenes)
            add(0, first - 0.3, "baslangic", "Başta konuşmasız bekleme",
                "orta" if vis else "yüksek",
                f"İlk söz {first:.1f}. saniyede başlıyor. TikTok'ta izleyici ilk 1–2 saniyede karar verir; "
                f"girişi kısaltmak videoyu doğrudan diyaloğa sokar. Cümle başından 0,3 sn önce bırakılır."
                + (" Not: bu bölümde bir sahne geçişi var, görsel giriş isteniyorsa reddedin." if vis else ""))
        # konuşmalar arası uzun boşluklar
        emo = [w for w in words if re.search(r"(…|\.\.\.)$", w["w"])]
        for (ps, pe), (ns, ne) in zip(segs, segs[1:]):
            gap = ns - pe
            if gap < 1.2:
                continue
            after_emotional = any(abs(w["e"] - pe) < 0.05 for w in emo)
            keep_after = 0.9 if after_emotional else 0.35
            keep_before = 0.4
            s, e = pe + keep_after, ns - keep_before
            if e - s < 0.45:
                continue
            sc = [t for t in scenes if s <= t <= e]
            nxt = " ".join(w["w"] for w in words if ns - 0.01 <= w["s"] <= ns + 1.5)
            reaction = bool(REACTION_RE.search(tr_lower(nxt)))
            mv = [motion[i] for i in range(int(s), min(len(motion), int(e) + 1))]
            action = bool(mv and med_motion > 0 and sum(mv) / len(mv) >= 1.05 * med_motion)
            static = bool(mv and med_motion > 0 and sum(mv) / len(mv) < 0.7 * med_motion)
            conf = "düşük" if (sc or after_emotional or reaction or action) else \
                ("yüksek" if gap > 2 and (static or not motion) else "orta")
            det = (f"{gap:.1f} sn sessizlik. Önceki cümlenin sonundan {keep_after:.2f} sn ve sonraki cümlenin "
                   f"başından {keep_before:.2f} sn korunur; karakterlerin tepkisi bozulmaz.")
            if after_emotional:
                det += " Önceki replik duygusal/yarım bırakılmış; sessizlik bir tepki anı olabilir — izleyip karar verin."
            if sc:
                det += " Aralıkta sahne geçişi var."
            if action:
                det += (" Konuşma yok ama görüntüde hareket videonun ortalamasından yüksek: burada bir aksiyon "
                        "(kayma, koşma, oyun) sürüyor olabilir. Sessizlik ≠ ölü an; izleyip karar verin.")
            if reaction:
                det += (" Sonraki replik bir şaşkınlık/tepki ile başlıyor; bu sessizlikte tepkiye yol açan "
                        "aksiyon (atış, düşüş, sürpriz) olabilir. Kesmeden önce mutlaka izleyin.")
            add(s, e, "sessizlik", "Konuşmalar arasında uzun boşluk", conf, det)
        # sondaki kuyruk
        if dur - last > 1.6:
            add(last + 1.0, dur, "son", "Son sözden sonra uzayan bitiş", "orta",
                f"Son söz {last:.1f}. saniyede bitiyor, video {dur - last:.1f} sn daha sürüyor. "
                "1 sn nefes payı bırakılıp kalan kısım kesilebilir (kapanış kartı varsa onunla birleşir).")
    else:
        for s in a.get("silences", []):
            if s["end"] - s["start"] >= 1.5:
                add(s["start"] + 0.35, s["end"] - 0.35, "sessizlik", "Uzun sessizlik (ses analizine göre)", "orta",
                    "Konuşma tanıma yapılmadığı için ses enerjisine göre bulundu. Altyazı oluşturduktan sonra "
                    "öneriler kelime düzeyinde yeniden hesaplanır.")
    for fz in a["events"].get("freezes", []):
        add(fz["start"] + 0.1, fz["end"], "donma", "Donmuş görüntü", "orta",
            "Görüntü bu aralıkta hareketsiz kalıyor (yapay zekâ videolarında sık görülür).")
    return sorted(out, key=lambda c: c["start"])


# ===================================================================== yönetmen raporu
def director_report(doc: dict) -> dict:
    a = doc["analysis"]
    dur = a["duration"]
    tr = doc.get("transcript") or {}
    segs = tr.get("segments", [])
    words = words_of(tr)
    text = full_text(doc)
    themes = detect_themes(text + " " + doc.get("name", ""))
    motion = a.get("motion_per_sec") or []
    scenes = a["events"]["scenes"]
    items: list[dict] = []

    def item(q, verdict, detail, level="bilgi", t=None):
        items.append({"question": q, "verdict": verdict, "detail": detail, "level": level, "t": t})

    # 1) İlk 2 saniye
    first = words[0]["s"] if words else None
    m2 = sum(motion[:2]) / 2 if len(motion) >= 2 else 0
    faces = any(c.get("faces") for c in a.get("cover_candidates", []) if c["t"] < 2.5)
    pts = []
    if first is not None and first <= 1.0:
        pts.append("konuşma ilk saniyede başlıyor")
    if m2 > 6:
        pts.append("görüntüde hareket var")
    if faces:
        pts.append("karakter yüzleri görünüyor")
    if first is not None and first > 1.0:
        lvl, ver = "uyari", f"İlk söz {first:.1f}. saniyede — giriş yavaş."
    else:
        lvl, ver = "iyi", "Giriş güçlü."
    item("İzleyici ilk saniyede neden durmalı?", ver,
         ("Olumlu: " + ", ".join(pts) + ". " if pts else "") +
         "İlk 2 saniyeye güçlü bir hook yazısı eklenmesi önerilir; yazı izleyiciye 'bu benim çocukluğum' "
         "dedirtecek bir soru ya da tespit içermeli.", lvl, 0)

    # 2) Duygusal / anı uyandıran replikler
    nost = []
    for s in segs:
        th = detect_themes(s["text"])
        score = len(th) + (2 if "ozlem" in th else 0) + (1 if s["text"].endswith("?") else 0)
        if score:
            nost.append((score, s, th))
    nost.sort(key=lambda x: -x[0])
    if nost:
        best = nost[0][1]
        item("Hangi konuşma izleyicide çocukluk anısı uyandırıyor?", f"“{best['text']}”",
             f"{best['start']:.1f}. saniye. " + (("Temalar: " + ", ".join(THEMES[k]["label"] for k in nost[0][2])
                                                   + ". ") if nost[0][2] else "") + "Bu replik kesinlikle korunmalı; altyazıda okunaklı kalmalı.", "iyi", best["start"])
    for sc, s, th in nost[1:3]:
        item("Diğer güçlü an", f"“{s['text']}”", f"{s['start']:.1f}. sn" +
             ((" — " + ", ".join(THEMES[k]["label"] for k in th)) if th else ""), "bilgi", s["start"])

    # 3) Duygusal sahne: konuşma + yüz + düşük hareket
    if segs:
        emo = next((s for s in segs if "ozlem" in detect_themes(s["text"])), None)
        if emo:
            item("Hangi sahne duygusal etki yaratıyor?", f"{emo['start']:.1f}–{emo['end']:.1f} sn",
                 "Geçmişe özlem içeren replik. Bu andan sonra gelen kısa sessizlik bir tepki anıdır; "
                 "kurguda tamamen kesilmemeli.", "iyi", emo["start"])

    # 4) Yorum tetikleyen nokta
    qs = [s for s in segs if s["text"].rstrip().endswith("?")]
    item("Hangi noktada yorum yapma isteği doğuyor?",
         (f"{qs[0]['start']:.1f}. sn: “{qs[0]['text']}”" if qs else "Videoda doğrudan soru yok."),
         "Kapanış kartında izleyiciye kendi anısını soran bir soru sorulmalı. Açıklama ve sabit yorum "
         "aynı soruyu desteklemeli.", "bilgi", qs[0]["start"] if qs else None)

    # 5) Sonuna kadar izleme / bitiş
    if segs:
        last = segs[-1]
        cut_off = last["end"] > dur - 0.25 or last["text"].endswith("…")
        if cut_off:
            item("Videoyu neden sonuna kadar izlemeli?", "Video son cümlenin ortasında bitiyor.",
                 f"Son replik “{last['text']}” {last['end']:.1f}. sn'de yarım kalıyor. Konuşma kesilemeyeceği için "
                 "öneri: 'Uzatılmış kapanış kartı' (son kare donar, ses yumuşakça kısılır, soru + takip çağrısı). "
                 "Bu, yarım cümleyi merak unsuruna dönüştürür.", "uyari", last["start"])
        else:
            item("Videoyu neden sonuna kadar izlemeli?", "Bitiş net.",
                 "Kapanış kartı ile soru sorup takip çağrısı yapılabilir.", "iyi", None)

    # 6) Tempo / görüntü akışı
    if dur:
        shot = a["assessment"]["avg_shot_length"]
        if not scenes:
            pace = "Tek plan (sahne kesmesi yok)."
            det = "Kamera hareketi " + ("belirgin" if (a['assessment'].get('avg_motion') or 0) > 6 else "az") + \
                  ". Tek planlı yapay zekâ videolarında tempo diyalogla taşınır; boşlukların kısaltılması önemlidir."
        else:
            pace = f"{len(scenes)} geçiş, ortalama plan {shot:.1f} sn."
            det = "Plan uzunlukları TikTok için " + ("uygun." if shot <= 6 else "uzun; durağan bölümlere dikkat.")
        item("Görüntü geçişleri ve kamera hareketi", pace, det, "bilgi", None)
        static = [i for i, m in enumerate(motion) if m < 2.0]
        runs, cur = [], []
        for i in static:
            if cur and i != cur[-1] + 1:
                runs.append(cur)
                cur = []
            cur.append(i)
        if cur:
            runs.append(cur)
        for r in runs:
            if len(r) >= 4 and not overlaps_speech(r[0], r[-1] + 1, words, 0):
                item("İzleyicinin çıkabileceği nokta", f"{r[0]}–{r[-1] + 1}. sn durağan ve sessiz",
                     "Hem görüntü hem ses durağan; kaydırma (swipe) riski yüksek. Kısaltma önerilir.",
                     "uyari", float(r[0]))
    # 7) Süre
    if dur > 60:
        item("Süre", f"{dur:.0f} sn", "Nostalji içerikleri için 20–45 sn idealdir; tamamlanma oranı için kısaltma düşünün.",
             "uyari", None)
    else:
        item("Süre", f"{dur:.0f} sn", "TikTok için uygun uzunluk; tamamlanma oranı yüksek olabilir.", "iyi", None)
    return {"items": items, "themes": {k: {"label": THEMES[k]["label"], "hits": v} for k, v in themes.items()}}


# ===================================================================== hook
def hook_suggestions(doc: dict) -> list[dict]:
    text = full_text(doc)
    th = detect_themes(text + " " + doc.get("name", ""))
    year = _year(doc.get("name", ""))
    out: list[tuple[int, str, str]] = []

    def add(score, t, why):
        if t not in [x[1] for x in out]:
            out.append((score, t, why))
    era = f"{year} yılından" if year else "90'lardan"
    if "kis" in th and "sofra" in th:
        add(10, "90'larda *kış akşamları* böyle geçerdi…", "Kış + sofra teması videoda geçiyor")
        add(9, f"{era} bir *kış akşamı*…", "Kış teması" + (" (yıl proje adından)" if year else ""))
    if "sofra" in th:
        add(9, "Bu *sofraları* hatırlayan var mı?", "Sofra/yemek sözcükleri: " + ", ".join(th["sofra"][:3]))
        add(8, "Akşam yemeğinde *herkes aynı sofradaydı*…", "Aile sofrası sahnesi")
    if "aile" in th:
        add(7, "Siz de *böyle bir evde* büyüdünüz mü?", "Aile karakterleri: " + ", ".join(th["aile"][:3]))
    if "televizyon" in th:
        add(7, "Yemekten sonra *televizyon* için izin isterdik…", "Videoda televizyon izni konuşuluyor")
    if "okul" in th:
        add(6, "*Ödevini bitirmeden* televizyon yoktu…", "Okul/ödev sözü geçiyor")
    if "ozlem" in th:
        add(8, "Eskiden *yemeklerin tadı* bir başkaydı…", "Özlem repliği videoda var")
    if "kar" in th:
        add(10, "Kar yağdı mı *bütün mahalle* sokağa dökülürdü…", "Kar oyunu sahnesi: " + ", ".join(th["kar"][:3]))
        add(8, "90'larda *kar tatili* böyle geçerdi…", "Kar teması")
        if "akşama kadar" in _norm(text):
            add(9, "*Akşama kadar* eve girmek yoktu…", "Videodaki 'akşama kadar' repliğinden")
    if "kis" in th and "sofra" not in th and {"soba", "sobanın", "odun", "kömür"} & set(th["kis"]):
        add(8, "90'larda *soba başında* geçen akşamlar…", "Kış teması")
    if "misket" in th:
        add(10, "Kaybeden *bütün bilyelerini* verirdi…", "Misket iddiası videoda konuşuluyor")
        add(9, "90'larda *misket oynamayan* kaldı mı?", "Misket/bilye teması")
    if "sokak" in th:
        add(7, "Akşam ezanına kadar *sokakta* oynardık…", "Sokak oyunu sahnesi")
    # videodaki gerçek replikten
    for s in (doc.get("transcript") or {}).get("segments", []):
        if "ozlem" in detect_themes(s["text"]) and len(s["text"]) <= 60:
            add(8, f"“{s['text'].rstrip('.')}”", "Videodaki repliğin kendisi")
            break
    add(5, "Çocukluğumuzun *en güzel günleri*…", "Genel nostalji (her videoya uygun)")
    add(4, "Siz de böyle bir evde büyüdünüz mü?", "Genel soru")
    out.sort(key=lambda x: -x[0])
    return [{"text": t, "why": w} for _, t, w in out[:8]]


def outro_questions(doc: dict) -> list[str]:
    th = detect_themes(full_text(doc) + " " + doc.get("name", ""))
    q = []
    if "misket" in th:
        q.append("Sizin mahallede misketin kralı kimdi?")
        q.append("En sevdiğiniz bilye hangisiydi? Camgöz mü, alaca mı?")
    if "sokak" in th:
        q.append("Çocukken sokakta en çok hangi oyunu oynardınız?")
    if "sofra" in th:
        q.append("Sizin evde akşam sofrasında en çok ne pişerdi?")
    if "kar" in th:
        q.append("Sizin kızağınız neydi? Karton mu, naylon mu, tepsi mi?")
        q.append("Kar yağınca sizin mahallede ilk ne yapılırdı?")
    if "kis" in th:
        q.append("Kış akşamlarınız nasıl geçerdi?")
    if "televizyon" in th:
        q.append("Yemekten sonra hangi programı izlerdiniz?")
    if "okul" in th:
        q.append("Sizin evde de ödev bitmeden televizyon yasak mıydı?")
    if "aile" in th:
        q.append("Sizin evde de böyle miydi?")
    q.append("Bu günleri hatırlayan var mı?")
    seen, out = set(), []
    for x in q:
        if x not in seen:
            seen.add(x)
            out.append(x)
    return out[:5]


# ===================================================================== yayın metinleri
def publish_texts(doc: dict) -> dict:
    text = full_text(doc)
    th = detect_themes(text + " " + doc.get("name", ""))
    titles, descs, pins = [], [], []
    if "sofra" in th:
        titles.append("90'larda kış akşamı, ailecek yemek" if "kis" in th else "90'larda ailecek yemek")
    if "sofra" in th:
        titles.append("O sofralar başkaydı")
    if "televizyon" in th:
        titles.append("Yemekten sonra televizyon izni")
    if "kar" in th:
        titles.insert(0, "90'larda kar yağınca")
        titles.append("Akşama kadar karda")
    if "misket" in th:
        titles.insert(0, "90'larda misket iddiası")
        titles.append("Kaybeden bütün bilyelerini verir")
    elif "sokak" in th:
        titles.append("Sokak oyunlarımız")
    titles.append(doc.get("name") or "Eskilerden kim kaldı?")
    if {"sofra", "aile", "kis"} & set(th):
        titles.append("Bu evi hatırlayan var mı?")

    lines = []
    if "sofra" in th:
        lines.append("Bizim zamanımızda akşam yemekleri böyle geçerdi. Herkes aynı sofrada, çorba ortada.")
    if "kis" in th and "sofra" in th:
        lines.append("Dışarıda soğuk, içeride sobanın sıcaklığı…")
    if "kar" in th:
        lines.append("Kar yağdı mı bütün mahalle sokağa dökülürdü. Eldivenler ıslanır, yanaklar kızarır, "
                     "akşama kadar eve girmek yoktu.")
    if "televizyon" in th or "okul" in th:
        lines.append("Televizyon için önce ödevin bitmesi gerekirdi.")
    if "misket" in th:
        lines.append("Toprak bir meydan, küçük bir çukur ve cebinde bilyeler… Tek atış, büyük iddia: "
                     "kaybeden bütün bilyelerini verir.")
    elif "sokak" in th:
        lines.append("Bizim çocukluğumuz sokakta geçti.")
    if not lines:
        lines.append("Çocukluğumuzun o güzel günlerinden bir an.")
    qs = outro_questions(doc)
    for q in qs[:3]:
        descs.append(" ".join(lines) + f"\n\n{q} 👇\nHatırlayanlar yorumlara yazsın.")
    for q in qs[:3]:
        pins.append(f"{q} En güzel anıları sabitleyeceğiz 👇")
    pins.append("Sizce en çok neyi özledik? Bir kelimeyle yazın 👇")

    tags = list(TAGS["base"])
    for k in th:
        for t in TAGS.get(k, []):
            if t not in tags:
                tags.append(t)
    tags = tags[:8]
    return {
        "title": titles[0], "description": descs[0], "hashtags": tags, "pinned_comment": pins[0],
        "alternatives": {"titles": titles[:5], "descriptions": descs, "pinned_comments": pins},
        "themes": {k: THEMES[k]["label"] for k in th},
        "ai_notice": "TikTok kuralları gereği yapay zekâ ile üretilmiş gerçekçi videolarda paylaşım ekranındaki "
                     "'Yapay zekâ tarafından oluşturulan içerik' etiketini açmanız gerekir.",
    }
