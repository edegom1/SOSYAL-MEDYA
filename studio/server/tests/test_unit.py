from eks import content, looks, subtitles
from eks.textutil import fix_punctuation, is_hallucination, tr_upper
from eks.timeline import TimeMap, keep_segments, overlaps_speech


def test_keep_segments_and_map():
    cuts = [{"start": 1, "end": 2, "status": "accepted"}, {"start": 5, "end": 6, "status": "rejected"},
            {"start": 1.5, "end": 3, "status": "accepted"}]
    keeps = keep_segments(10, cuts)
    assert keeps == [(0.0, 1), (3, 10)]
    tm = TimeMap(keeps)
    assert tm.duration == 8
    assert tm.to_out(0.5) == 0.5
    assert tm.to_out(2) is None
    assert tm.to_out(4) == 2
    assert tm.interval(0.5, 4) == (0.5, 2)


def test_turkish_text():
    assert tr_upper("kış akşamı iyi") == "KIŞ AKŞAMI İYİ"
    assert fix_punctuation("baba televizyon izleyebilir miyim") == "Baba televizyon izleyebilir miyim?"
    assert fix_punctuation("dur oğlum , herkese yetecek") == "Dur oğlum, herkese yetecek."
    assert is_hallucination("Altyazı M.K.", 0.1, -0.2)
    assert not is_hallucination("Anne ekmek versene.", 0.1, -0.2)


def _tr():
    words = [{"w": w, "s": i * 0.4 + 1, "e": i * 0.4 + 1.35} for i, w in
             enumerate("Anne, ekmek versene. Çok acıktım.".split())]
    words2 = [{"w": w, "s": i * 0.4 + 6, "e": i * 0.4 + 6.35} for i, w in
              enumerate("Biz küçükken bu yemeklerin tadı bir başkaydı.".split())]
    return {"segments": [
        {"start": 1, "end": 2.6, "text": "Anne, ekmek versene. Çok acıktım.", "words": words},
        {"start": 6, "end": 8.8, "text": "Biz küçükken bu yemeklerin tadı bir başkaydı.", "words": words2}]}


def test_cues_sentence_and_word():
    cues = subtitles.build_cues(_tr(), "sentence")
    assert [c["text"] for c in cues] == ["Anne, ekmek versene.", "Çok acıktım.",
                                         "Biz küçükken bu yemeklerin tadı bir başkaydı."]
    for a, b in zip(cues, cues[1:]):
        assert a["end"] <= b["start"]
    w = subtitles.build_cues(_tr(), "word")
    assert all(len(c["text"]) <= 20 for c in w)


def test_suggestions_never_cut_speech():
    doc = {"name": "Test", "transcript": _tr(), "analysis": {"duration": 12, "events": {"scenes": [], "freezes": []},
                                                            "silences": []}}
    sugg = content.cut_suggestions(doc)
    words = [w for s in _tr()["segments"] for w in s["words"]]
    assert sugg, "uzun boşluk ve kuyruk için öneri beklenir"
    for c in sugg:
        assert not overlaps_speech(c["start"], c["end"], words, pad=0.1)
        assert c["status"] == "pending"


def test_hooks_grounded_in_video():
    doc = {"name": "1990'larda Kış Akşamı – Ailecek Yemek", "transcript": _tr()}
    hooks = [h["text"] for h in content.hook_suggestions(doc)]
    assert hooks
    # proje adındaki "1990'lar" bir yıl olarak uydurulmamalı
    assert not any("1990 yılından" in h for h in hooks)
    # okul/bayram gibi videoda olmayan temalar önerilmemeli
    assert not any("bayram" in h.lower() or "ödev" in h.lower() for h in hooks)
    pub = content.publish_texts(doc)
    assert "#90lar" in pub["hashtags"] and len(pub["hashtags"]) <= 8
    assert "?" in pub["description"]
    assert not any("bayram" in t for t in pub["hashtags"])


def test_look_filters_bounded():
    for key, pr in looks.PRESETS.items():
        f = looks.build_filters({**pr, "intensity": 150}, 1080, 1920)
        s = ",".join(f)
        if "colortemperature" in s:
            import re
            t = int(re.search(r"colortemperature=temperature=(\d+)", s).group(1))
            assert 3500 <= t <= 9000
    assert looks.build_filters(looks.PRESETS["orijinal"] | {"intensity": 100}, 1080, 1920) == []


def test_ass_safe_zone_and_accent():
    doc = {"subtitles": {"enabled": True, "mode": "sentence", "cues": [{"id": "a", "start": 0, "end": 1, "text": "Merhaba"}],
                         "style": {"font": "montserrat", "size": 64, "y_percent": 99}},
           "hook": {"enabled": True, "text": "90'larda *kış akşamları* böyle geçerdi…", "animation": "typewriter"},
           "look": {}}
    ass = subtitles.build_ass(doc, TimeMap([(0, 5)]))
    style = [l for l in ass.splitlines() if l.startswith("Style: Sub")][0]
    margin_v = int(style.split(",")[-2])
    assert margin_v >= 1920 * (1 - subtitles.SUB_Y_RANGE[1] / 100) - 1   # alt açıklama alanına inmez
    assert "*" not in ass and "\\c&H" in ass


def test_bebas_hook_turkce_buyuk_harf():
    """Bebas yalnızca büyük harf çizer: 'i' metinde 'İ' olarak yazılmalı (noktasız I görünmemeli)."""
    from eks.subtitles import _hook_events
    hk = {"text": "Kaybeden *bütün bilyelerini* verirdi", "font": "bebas", "size": 104,
          "animation": "fade", "start": 0, "duration": 2}
    out = "\n".join(_hook_events(hk, "&H00FFFFFF", "&H004AD5FF", 10, 1080, 1920))
    assert "BİLYELERİNİ" in out and "VERİRDİ" in out and "bilyelerini" not in out


def test_sessiz_ama_hareketli_an_korunur():
    """Konuşmasız ama görüntüde aksiyon olan boşluk (kayma, kartopu) yüksek güvenle kesilmemeli."""
    from eks.content import cut_suggestions

    def seg(s, e, txt):
        ws = txt.split()
        d = (e - s) / len(ws)
        return {"start": s, "end": e, "text": txt,
                "words": [{"w": w, "s": s + i * d, "e": s + (i + 1) * d, "p": 1} for i, w in enumerate(ws)]}
    doc = {"analysis": {"duration": 20.0, "events": {"scenes": [], "freezes": []},
                        "motion_per_sec": [10] * 9 + [30, 30, 30] + [10] * 3 + [10, 10, 10] + [10, 10, 0]},
           "transcript": {"segments": [seg(0.3, 2, "Haydi bakın kayacağım."), seg(2.2, 8.6, "Dikkat et aşağıda kar var."),
                                       seg(12.5, 15.4, "Bakalım bu da benden."), seg(18.8, 19.9, "Akşama kadar buradayız.")]}}
    cuts = {round(c["start"]): c for c in cut_suggestions(doc)}
    assert cuts[9]["confidence"] == "düşük" and "aksiyon" in cuts[9]["detail"]
    assert cuts[16]["confidence"] == "orta"   # hareket ortalama düzeyde: öneri kalır ama yüksek güven yok
