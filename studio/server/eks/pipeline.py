"""Yükleme sonrası otomatik hazırlık: analiz → konuşma tanıma → yönetmen önerileri."""
from __future__ import annotations

from typing import Callable

from . import analysis, config, content, store, subtitles, transcribe

P = Callable[[float, str], None]


def run_analysis(pid: str, progress: P) -> None:
    doc = store.load(pid)
    store.mutate(pid, lambda d: d.update(status="analiz"))
    res = analysis.run_full(store.source_path(doc), store.project_dir(pid) / "work", progress)

    def upd(d):
        d["analysis"] = res
        d["cover"]["candidates"] = res["cover_candidates"]
        if d["cover"].get("selected_t") is None and res["cover_candidates"]:
            d["cover"]["selected_t"] = max(res["cover_candidates"], key=lambda c: c["score"])["t"]
        wm = res.get("watermark")
        if wm:
            small = max(wm["w"], wm["h"]) <= 0.12 * min(res["width"], res["height"])
            d["frame"]["watermark"] = {**wm, "enabled": small}
        if res.get("face_center_x") is not None:
            d["frame"]["crop_x"] = res["face_center_x"]
    store.mutate(pid, upd)
    refresh_director(pid)


def run_transcribe(pid: str, model: str, progress: P) -> None:
    doc = store.load(pid)
    tr = transcribe.transcribe(store.source_path(doc), model, progress)

    def upd(d):
        d["transcript"] = tr
        d["subtitles"]["cues"] = subtitles.build_cues(tr, d["subtitles"].get("mode", "sentence"))
    store.mutate(pid, upd)
    refresh_director(pid)


def refresh_director(pid: str, keep_decisions: bool = True) -> dict:
    doc = store.load(pid)
    if not doc.get("analysis"):
        return doc
    sugg = content.cut_suggestions(doc)
    rep = content.director_report(doc)
    hooks = content.hook_suggestions(doc)
    outro_q = content.outro_questions(doc)
    pub = content.publish_texts(doc)

    def upd(d):
        old = d["edit"].get("cuts", [])
        manual = [c for c in old if c.get("origin") == "manual"]
        decided = {(c.get("kind"), round(c["start"], 1)): c["status"] for c in old
                   if c.get("origin") == "auto" and c["status"] != "pending"}
        for s in sugg:
            k = (s["kind"], round(s["start"], 1))
            if keep_decisions and k in decided:
                s["status"] = decided[k]
        d["edit"]["cuts"] = sorted(sugg + manual, key=lambda c: c["start"])
        d["director"] = rep
        d["hook"]["suggestions"] = hooks
        if not d["hook"].get("text") and hooks:
            d["hook"]["text"] = hooks[0]["text"]
        d["outro"]["suggestions"] = outro_q
        if not d["outro"].get("question") and outro_q:
            d["outro"]["question"] = outro_q[0]
        p = d["publish"]
        p["alternatives"] = pub["alternatives"]
        p["themes"] = pub["themes"]
        p["ai_notice"] = pub["ai_notice"]
        for key in ("title", "description", "pinned_comment"):
            if not p.get(key):
                p[key] = pub[key]
        if not p.get("hashtags"):
            p["hashtags"] = pub["hashtags"]
        p["suggested_hashtags"] = pub["hashtags"]
        if d.get("transcript") is not None or d["status"] == "analiz":
            d["status"] = "hazir" if d["status"] != "hazir" else d["status"]
    return store.mutate(pid, upd)


def full_prepare(pid: str, model: str, progress: P) -> None:
    run_analysis(pid, lambda p, m: progress(p * 0.35, m))
    if store.load(pid)["analysis"].get("has_audio") and transcribe.available():
        run_transcribe(pid, model or config.WHISPER_MODEL, lambda p, m: progress(0.35 + p * 0.62, m))
    refresh_director(pid)
    progress(1.0, "Proje hazır")
