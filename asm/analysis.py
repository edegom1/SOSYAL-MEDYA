"""Gerçek video analizi: ffprobe + ffmpeg (sahne tespiti, sessizlik, ses seviyesi), kare çıkarma, ilk 1/3/5 sn analizi.
Anlamsal içerik (konu/kitle) için görsel LLM gerekir; yoksa yalnızca ölçülebilen teknik veriler + kullanıcı ipuçları kullanılır."""
from __future__ import annotations
import json, re, subprocess
from pathlib import Path
from PIL import Image, ImageFilter, ImageStat
from . import log

L = log.get("analysis")


def _run(cmd: list[str], timeout: int = 600) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, errors="replace")


def probe(path: Path) -> dict:
    r = _run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(path)])
    if r.returncode != 0:
        raise RuntimeError(f"ffprobe başarısız (bozuk video?): {r.stderr[:300]}")
    j = json.loads(r.stdout)
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in j["streams"] if s["codec_type"] == "audio"), None)
    if not v:
        raise RuntimeError("Dosyada video akışı yok")
    w, h = int(v["width"]), int(v["height"])
    rot = 0
    for sd in v.get("side_data_list", []) or []:
        if "rotation" in sd:
            rot = abs(int(sd["rotation"])) % 360
    if rot in (90, 270):
        w, h = h, w
    num, den = (v.get("avg_frame_rate") or "0/1").split("/")
    fps = float(num) / float(den) if float(den) else 0.0
    dur = float(j["format"].get("duration") or v.get("duration") or 0)
    return {"duration": dur, "width": w, "height": h, "fps": round(fps, 2), "has_audio": a is not None,
            "vcodec": v.get("codec_name"), "acodec": a.get("codec_name") if a else None,
            "bitrate": int(j["format"].get("bit_rate") or 0), "size": int(j["format"].get("size") or 0),
            "orientation": "vertical" if h > w * 1.2 else "horizontal" if w > h * 1.2 else "square"}


def scenes(path: Path, thr: float = 0.3) -> list[dict]:
    r = _run(["ffmpeg", "-hide_banner", "-i", str(path), "-vf", f"select='gt(scene,{thr})',metadata=print:file=-", "-an", "-f", "null", "-"], 1200)
    out, cur = [], None
    for line in (r.stdout + r.stderr).splitlines():
        m = re.search(r"pts_time:([\d.]+)", line)
        if m:
            cur = float(m.group(1))
        m2 = re.search(r"lavfi.scene_score=([\d.]+)", line)
        if m2 and cur is not None:
            out.append({"t": round(cur, 2), "score": float(m2.group(1))}); cur = None
    return out


def silences(path: Path, noise_db: int = -35, min_d: float = 0.7) -> list[dict]:
    r = _run(["ffmpeg", "-hide_banner", "-i", str(path), "-vn", "-af", f"silencedetect=noise={noise_db}dB:d={min_d}", "-f", "null", "-"], 1200)
    res, start = [], None
    for line in r.stderr.splitlines():
        m = re.search(r"silence_start: ([\d.]+)", line)
        if m: start = float(m.group(1))
        m = re.search(r"silence_end: ([\d.]+)", line)
        if m and start is not None:
            res.append({"start": round(start, 2), "end": round(float(m.group(1)), 2)}); start = None
        elif m:
            res.append({"start": 0.0, "end": round(float(m.group(1)), 2)})
    return res


def loudness(path: Path, start: float = 0, dur: float | None = None) -> dict:
    cmd = ["ffmpeg", "-hide_banner", "-ss", str(start)] + (["-t", str(dur)] if dur else []) + ["-i", str(path), "-vn", "-af", "volumedetect", "-f", "null", "-"]
    r = _run(cmd, 600)
    m = re.search(r"mean_volume: (-?[\d.]+) dB", r.stderr); mx = re.search(r"max_volume: (-?[\d.]+) dB", r.stderr)
    return {"mean_db": float(m.group(1)) if m else None, "max_db": float(mx.group(1)) if mx else None}


def extract_frame(path: Path, t: float, out: Path, width: int = 720) -> bool:
    r = _run(["ffmpeg", "-hide_banner", "-y", "-ss", f"{t:.2f}", "-i", str(path), "-frames:v", "1", "-vf", f"scale={width}:-2", "-q:v", "3", str(out)], 120)
    return r.returncode == 0 and out.exists() and out.stat().st_size > 0


def frame_stats(img: Path) -> dict:
    im = Image.open(img).convert("RGB")
    g = im.convert("L")
    st = ImageStat.Stat(g)
    edges = g.filter(ImageFilter.FIND_EDGES)
    est = ImageStat.Stat(edges)
    w, h = im.size
    # yatay saliency: kenar enerjisinin sütun dağılımı (akıllı kadraj için)
    cols = 12
    energy = []
    for i in range(cols):
        crop = edges.crop((i * w // cols, 0, (i + 1) * w // cols, h))
        energy.append(ImageStat.Stat(crop).mean[0])
    tot = sum(energy) or 1
    cx = sum((i + 0.5) / cols * e for i, e in enumerate(energy)) / tot
    return {"brightness": round(st.mean[0], 1), "contrast": round(st.stddev[0], 1), "sharpness": round(est.var[0], 1), "saliency_x": round(cx, 3)}


def analyze(path: Path, workdir: Path) -> dict:
    """Tam teknik analiz. Çıktı JSON-uyumludur ve veritabanına yazılır."""
    workdir.mkdir(parents=True, exist_ok=True)
    meta = probe(path)
    dur = meta["duration"]
    sc = scenes(path) if dur < 3600 else []
    sil = silences(path) if meta["has_audio"] else []
    loud = loudness(path) if meta["has_audio"] else {}
    times = sorted({1.0, 3.0, 5.0} | {s["t"] for s in sorted(sc, key=lambda x: -x["score"])[:5]} | {dur * 0.5})
    frames = []
    for t in times:
        if t >= dur - 0.05:
            continue
        f = workdir / f"frame_{t:07.2f}.jpg"
        if extract_frame(path, t, f):
            frames.append({"t": round(t, 2), "path": str(f), **frame_stats(f)})
    # ilk saniyeler (kanca penceresi)
    def window(sec: float) -> dict:
        n = [s for s in sc if s["t"] <= sec]
        silent = sum(min(s["end"], sec) - s["start"] for s in sil if s["start"] < sec)
        return {"scene_cuts": len(n), "silent_ratio": round(max(0.0, silent) / sec, 2) if meta["has_audio"] else None,
                "loudness": loudness(path, 0, sec) if meta["has_audio"] else {}}
    wins = {f"first_{s}s": window(s) for s in (1, 3, 5) if dur > s}
    # en dikkat çekici sahne: sahne skoru + 1.5 sn civarındaki kare keskinliği
    highlights = sorted(sc, key=lambda x: -x["score"])[:3]
    if not highlights and frames:
        best = max(frames, key=lambda f: f["sharpness"] * (1 + f["contrast"] / 100))
        highlights = [{"t": best["t"], "score": None, "note": "sahne kesmesi yok; en keskin kare"}]
    speech_ratio = None
    if meta["has_audio"] and dur:
        speech_ratio = round(1 - sum(s["end"] - s["start"] for s in sil) / dur, 2)
    # akıllı kadraj için ortalama saliency
    sx = [f["saliency_x"] for f in frames]
    meta.update({
        "scene_cuts": len(sc), "scenes": sc[:200], "silences": sil[:200], "loudness": loud, "frames": frames,
        "hook_windows": wins, "highlights": highlights, "speech_ratio": speech_ratio,
        "saliency_x": round(sum(sx) / len(sx), 3) if sx else 0.5,
        "saliency_spread": round(max(sx) - min(sx), 3) if len(sx) > 1 else 0.0,
        "pace_cuts_per_min": round(len(sc) / (dur / 60), 1) if dur else 0,
        "shorts_eligible": dur <= 180 and meta["orientation"] != "horizontal" or dur <= 60,
        "kind": "short" if dur <= 90 else ("medium" if dur <= 300 else "long"),
    })
    meta["technical_notes"] = _notes(meta)
    return meta


def _notes(m: dict) -> list[str]:
    n = []
    if m["width"] < 720: n.append("Çözünürlük düşük (<720p): kalite platformlarda zayıf görünebilir.")
    if m["has_audio"] and m["loudness"].get("mean_db") is not None and m["loudness"]["mean_db"] < -28: n.append("Ses seviyesi düşük; normalize edilecek.")
    if not m["has_audio"]: n.append("Videoda ses yok; müzik/altyazı ağırlıklı kurgu gerekir.")
    w3 = m["hook_windows"].get("first_3s")
    if w3 and w3["scene_cuts"] == 0 and m["duration"] > 20: n.append("İlk 3 sn'de görsel hareket/kesme yok: kanca ve hareketli açılış öneriliyor.")
    if w3 and (w3.get("silent_ratio") or 0) > 0.5: n.append("İlk 3 sn'nin yarısından fazlası sessiz: açılış zayıf olabilir.")
    return n
