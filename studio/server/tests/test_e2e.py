import json
import shutil

from fastapi.testclient import TestClient


def test_full_flow(sample_video, data_dir):
    from eks import analysis, ff, pipeline, render, store
    from eks.app import app
    c = TestClient(app)
    with open(sample_video, "rb") as f:
        r = c.post("/api/projects", data={"name": "Test Kış Akşamı", "auto": "false"},
                   files={"file": ("ornek.mp4", f, "video/mp4")})
    assert r.status_code == 200, r.text
    pid = r.json()["id"]
    src = store.source_path(store.load(pid))
    digest = r.json()["source"]["sha256"]
    # analiz (eşzamanlı çalıştır)
    pipeline.run_analysis(pid, lambda p, m: None)
    doc = store.load(pid)
    a = doc["analysis"]
    assert a["width"] == 640 and a["orientation"] == "yatay" and a["has_audio"]
    assert any(abs(s["t"] - 4) < 0.3 for s in a["events"]["scenes"])
    assert any(s["end"] - s["start"] > 2 for s in a["silences"])
    assert a["watermark"] and abs(a["watermark"]["x"] - 590) < 15
    # otomatik sessizlik önerisi var; kabul et
    cuts = doc["edit"]["cuts"]
    assert any(cut["kind"] == "sessizlik" for cut in cuts)
    for cut in cuts:
        cut["status"] = "accepted"
    r = c.patch(f"/api/projects/{pid}", json={"edit": {"cuts": cuts}, "subtitles": {"cues": [
        {"id": "x", "start": 0.3, "end": 2.0, "text": "Anne, ekmek versene."}]},
        "hook": {"text": "Bu *sofraları* hatırlayan var mı?"},
        "outro": {"question": "Sizin evde de böyle miydi?", "duration": 2.0},
        "audio": {"ambience": {"type": "soba", "volume": 20}},
        "look": {"preset": "vhs_kaset", "vhs": 60, "grain": 35, "date_stamp": True},
        "export": {"quality": "hizli"}})
    assert r.status_code == 200
    # görüntü önizleme
    r = c.post(f"/api/projects/{pid}/look/preview", json={"t": 1.0})
    assert r.status_code == 200 and r.json()["after"].endswith(".jpg")
    # kapak
    r = c.post(f"/api/projects/{pid}/cover/render", json={"t": 1.0, "title": "Kış *akşamları*", "subtitle": "Hatırlayan?"})
    assert r.status_code == 200 and len(r.json()["cover"]["variants"]) == 4
    # dışa aktar
    rec = render.render(pid, lambda p, m: None)
    out = store.project_dir(pid) / rec["file"]
    info = analysis.tech_info(out)
    assert (info["width"], info["height"]) == (1080, 1920)
    assert info["video_codec"] == "h264" and info["audio_codec"] == "aac" and abs(info["fps"] - 30) < 0.1
    tmap_dur = rec["duration"]
    assert tmap_dur < 8 + 2.0  # sessizlik kesildi, kapanış eklendi
    lufs = rec["qc"]["lufs"]
    assert lufs is not None and abs(lufs + 14) < 2
    # orijinal dosya değişmedi
    import hashlib
    assert hashlib.sha256(src.read_bytes()).hexdigest() == digest
    # paket
    r = c.get(f"/api/projects/{pid}/package")
    assert r.status_code == 200 and r.headers["content-type"] == "application/zip"
    import io, zipfile
    names = zipfile.ZipFile(io.BytesIO(r.content)).namelist()
    assert {"kapak.png", "kapak.jpg", "altyazi.srt", "yayin_metni.txt"} <= set(names)
    # arşiv
    lst = c.get("/api/projects").json()
    assert lst[0]["id"] == pid and lst[0]["renders"] == 1
