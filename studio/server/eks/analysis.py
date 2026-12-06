"""Video analizi: teknik bilgiler, ses kalitesi, sahne değişimleri, sessizlikler,
hareket/netlik/yüz ölçümleri, zaman çizelgesi küçük resimleri ve dalga formu."""
from __future__ import annotations

import json
import math
import re
import subprocess
from fractions import Fraction
from pathlib import Path
from typing import Callable

import numpy as np

from . import config, ff

Progress = Callable[[float, str], None]


# ---------------------------------------------------------------- teknik bilgi
def tech_info(path: Path) -> dict:
    pr = ff.probe(path)
    fmt = pr.get("format", {})
    v = next((s for s in pr["streams"] if s.get("codec_type") == "video"), None)
    a = next((s for s in pr["streams"] if s.get("codec_type") == "audio"), None)
    if not v:
        raise ff.FFmpegError("Dosyada video akışı bulunamadı.")
    w, h = int(v.get("width", 0)), int(v.get("height", 0))
    rot = 0
    for sd in v.get("side_data_list", []) or []:
        if "rotation" in sd:
            rot = int(sd["rotation"])
    if abs(rot) in (90, 270):
        w, h = h, w
    fps = 0.0
    for key in ("avg_frame_rate", "r_frame_rate"):
        try:
            fr = Fraction(v.get(key, "0/1"))
            if fr > 0:
                fps = float(fr)
                break
        except (ZeroDivisionError, ValueError):
            pass
    dur = float(fmt.get("duration") or v.get("duration") or 0)
    g = math.gcd(w, h) or 1
    ratio = w / h if h else 0
    common = {9 / 16: "9:16", 16 / 9: "16:9", 1.0: "1:1", 4 / 5: "4:5", 3 / 4: "3:4", 4 / 3: "4:3"}
    near = min(common, key=lambda r: abs(r - ratio)) if ratio else None
    ar = common[near] if near and abs(near - ratio) < 0.02 else f"{w // g}:{h // g}"
    orient = "dikey" if h > w * 1.05 else ("yatay" if w > h * 1.05 else "kare")
    info = {
        "duration": round(dur, 3), "width": w, "height": h, "fps": round(fps, 3),
        "aspect": ar, "aspect_ratio": round(ratio, 4), "orientation": orient,
        "container": fmt.get("format_long_name") or fmt.get("format_name"),
        "size_bytes": int(fmt.get("size", 0) or 0),
        "bitrate_kbps": round(int(fmt.get("bit_rate", 0) or 0) / 1000),
        "video_codec": v.get("codec_name"), "pix_fmt": v.get("pix_fmt"),
        "video_bitrate_kbps": round(int(v.get("bit_rate", 0) or 0) / 1000) or None,
        "rotation": rot,
        "has_audio": a is not None,
    }
    if a:
        info.update({
            "audio_codec": a.get("codec_name"), "sample_rate": int(a.get("sample_rate", 0) or 0),
            "channels": int(a.get("channels", 0) or 0),
            "audio_bitrate_kbps": round(int(a.get("bit_rate", 0) or 0) / 1000) or None,
        })
    return info


# ---------------------------------------------------------------- ses ölçümleri
def loudness(path: Path) -> dict:
    p = ff.run(["-i", path, "-vn", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], check=False)
    txt = p.stderr
    summ = txt[txt.rfind("Summary:"):] if "Summary:" in txt else txt

    def grab(pat):
        m = re.search(pat, summ)
        return float(m.group(1)) if m else None
    return {"lufs": grab(r"I:\s+(-?[\d.]+|-inf) LUFS"), "lra": grab(r"LRA:\s+(-?[\d.]+) LU"),
            "true_peak": grab(r"Peak:\s+(-?[\d.]+) dBFS")}


def astats(path: Path) -> dict:
    p = ff.run(["-i", path, "-vn", "-af", "astats=measure_perchannel=none", "-f", "null", "-"], check=False)
    out = {}
    for key, name in (("RMS level dB", "rms_db"), ("Peak level dB", "peak_db"),
                      ("Noise floor dB", "noise_floor_db"), ("Flat factor", "flat_factor"),
                      ("Peak count", "peak_count")):
        m = re.findall(rf"{re.escape(key)}:\s*(-?[\d.]+|-inf)", p.stderr)
        if m:
            try:
                out[name] = float(m[-1])
            except ValueError:
                out[name] = None
    return out


def decode_mono(path: Path, rate: int = 8000) -> np.ndarray:
    cmd = [config.FFMPEG, "-v", "error", "-nostdin", "-i", str(path), "-vn", "-ac", "1", "-ar", str(rate),
           "-f", "s16le", "-"]
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode != 0 or not p.stdout:
        return np.zeros(0, dtype=np.float32)
    return np.frombuffer(p.stdout, dtype=np.int16).astype(np.float32) / 32768.0


def waveform_peaks(samples: np.ndarray, bins: int = 1600) -> list[float]:
    if samples.size == 0:
        return []
    n = samples.size // bins
    if n < 1:
        return [round(float(abs(x)), 3) for x in samples]
    arr = np.abs(samples[: n * bins]).reshape(bins, n)
    peaks = arr.max(axis=1)
    m = peaks.max() or 1.0
    return [round(float(x / m), 3) for x in peaks]


def hum_detect(path: Path) -> dict:
    """50/60 Hz elektrik uğultusu tespiti (spektral tepe oranı)."""
    s = decode_mono(path, rate=2000)
    if s.size < 4000:
        return {"detected": False}
    seg = s[: 2000 * 60]
    spec = np.abs(np.fft.rfft(seg * np.hanning(seg.size)))
    freqs = np.fft.rfftfreq(seg.size, 1 / 2000)
    res = {}
    for base in (50, 60):
        band = (freqs > base - 1.5) & (freqs < base + 1.5)
        ref = (freqs > base - 15) & (freqs < base + 15) & ~band
        if band.any() and ref.any():
            res[base] = float(spec[band].max() / (np.median(spec[ref]) + 1e-9))
    best = max(res, key=res.get) if res else 50
    ratio = res.get(best, 0)
    return {"detected": ratio > 25, "freq": best, "ratio": round(ratio, 1)}


# ---------------------------------------------------------------- görüntü olayları
def video_events(path: Path, duration: float) -> dict:
    vf = ("scale=320:-2,scdet=threshold=10,blackdetect=d=0.25:pix_th=0.10,"
          "freezedetect=n=-50dB:d=1.2")
    p = ff.run(["-i", path, "-an", "-vf", vf, "-f", "null", "-"], check=False)
    err = p.stderr
    scenes = []
    for m in re.finditer(r"lavfi\.scd\.score:\s*([\d.]+),\s*lavfi\.scd\.time:\s*([\d.]+)", err):
        t = float(m.group(2))
        if 0.15 < t < duration - 0.1 and (not scenes or t - scenes[-1]["t"] > 0.4):
            scenes.append({"t": round(t, 3), "score": round(float(m.group(1)), 1)})
    blacks = [{"start": float(a), "end": float(b)} for a, b in
              re.findall(r"black_start:([\d.]+)\s+black_end:([\d.]+)", err)]
    fs = [float(x) for x in re.findall(r"freeze_start:\s*([\d.]+)", err)]
    fe = [float(x) for x in re.findall(r"freeze_end:\s*([\d.]+)", err)]
    freezes = []
    for i, s in enumerate(fs):
        e = fe[i] if i < len(fe) else duration
        freezes.append({"start": round(s, 3), "end": round(e, 3)})
    return {"scenes": scenes, "black": blacks, "freezes": freezes}


def adaptive_silences(samples: np.ndarray, rate: int, duration: float, min_d: float = 0.35) -> tuple[list[dict], float]:
    """Gürültü tabanına uyarlanan enerji tabanlı sessizlik tespiti.

    Sabit eşik (ör. -38 dB) gürültülü kayıtlarda sessizliği kaçırır; burada eşik,
    kaydın kendi sessiz bölümlerinin seviyesine göre belirlenir."""
    if samples.size < rate:
        return [], -60.0
    win = int(rate * 0.03)
    n = samples.size // win
    fr = samples[: n * win].reshape(n, win)
    db = 20 * np.log10(np.sqrt((fr ** 2).mean(axis=1)) + 1e-9)
    lo, hi = np.percentile(db, 8), np.percentile(db, 90)
    thr = max(-60.0, min(lo + 10.0, hi - 12.0)) if hi - lo > 8 else lo + (hi - lo) / 2
    # kısa titreşimleri yumuşat (90 ms medyan)
    k = 3
    pad = np.pad(db, (k // 2, k // 2), mode="edge")
    sm = np.array([np.median(pad[i:i + k]) for i in range(n)])
    quiet = sm < thr
    out, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            s, e = i * win / rate, min(duration, j * win / rate)
            if e - s >= min_d:
                out.append({"start": round(s, 3), "end": round(e, 3)})
            i = j
        else:
            i += 1
    return out, round(float(thr), 1)


def silences(path: Path, duration: float, noise_db: int = -38, min_d: float = 0.35) -> list[dict]:
    p = ff.run(["-i", path, "-vn", "-af", f"silencedetect=noise={noise_db}dB:d={min_d}", "-f", "null", "-"],
               check=False)
    starts = [float(x) for x in re.findall(r"silence_start:\s*(-?[\d.]+)", p.stderr)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*([\d.]+)", p.stderr)]
    out = []
    for i, s in enumerate(starts):
        e = ends[i] if i < len(ends) else duration
        out.append({"start": round(max(0.0, s), 3), "end": round(min(duration, e), 3)})
    return out


# ---------------------------------------------------------------- kare ölçümleri
_face = None


def _face_detector():
    global _face
    if _face is None:
        import cv2
        import cv2.data  # noqa: F401  (alt paket bazen otomatik yüklenmiyor)
        _face = cv2.CascadeClassifier(str(Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml"))
    return _face


def frame_metrics(path: Path, info: dict, fps: float = 4.0, width: int = 384) -> list[dict]:
    import cv2
    w = width
    h = int(round(info["height"] * w / info["width"] / 2) * 2) if info["width"] else 216
    cmd = [config.FFMPEG, "-v", "error", "-nostdin", "-i", str(path), "-an", "-vf",
           f"fps={fps},scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    size = w * h * 3
    out, prev, i = [], None, 0
    det = _face_detector()
    assert p.stdout
    while True:
        buf = p.stdout.read(size)
        if len(buf) < size:
            break
        img = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        b, g, r = [c.astype(np.float32) for c in cv2.split(img)]
        rg, yb = np.abs(r - g), np.abs(0.5 * (r + g) - b)
        colorful = float(np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2))
        sharp = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        motion = float(np.mean(cv2.absdiff(gray, prev))) if prev is not None else 0.0
        faces = []
        if i % 2 == 0:
            for (x, y, fw, fh) in det.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(18, 18)):
                faces.append([round(x / w, 3), round(y / h, 3), round(fw / w, 3), round(fh / h, 3)])
        out.append({"t": round(i / fps, 3), "brightness": round(float(gray.mean()), 1),
                    "contrast": round(float(gray.std()), 1), "sharpness": round(sharp, 1),
                    "colorfulness": round(colorful, 1), "motion": round(motion, 2),
                    "faces": faces if i % 2 == 0 else None})
        prev = gray
        i += 1
    p.wait()
    return out


def detect_watermark(path: Path, info: dict) -> dict | None:
    """Sabit (hareket etmeyen) kenarları bularak köşelerdeki filigranı tespit eder.

    Yapay zekâ videolarındaki görünür işaret (ör. Gemini ✦) her karede aynı yerde durur;
    sahne hareket ettikçe değişen kenarların aksine kenar haritasında kalıcıdır."""
    import cv2
    w, h = info["width"], info["height"]
    if not w or not h:
        return None
    sc = min(1.0, 1280 / max(w, h))
    W, H = int(w * sc) // 2 * 2, int(h * sc) // 2 * 2
    fps = max(0.5, min(3.0, 40 / max(info["duration"], 1)))
    cmd = [config.FFMPEG, "-v", "error", "-nostdin", "-i", str(path), "-an", "-vf", f"fps={fps},scale={W}:{H}",
           "-f", "rawvideo", "-pix_fmt", "gray", "-"]
    raw = subprocess.run(cmd, capture_output=True).stdout
    n = len(raw) // (W * H)
    if n < 6:
        return None
    f = np.frombuffer(raw[: n * W * H], np.uint8).reshape(n, H, W)
    E = np.stack([cv2.Canny(x, 30, 90) > 0 for x in f]).mean(0)
    # görüntü hiç hareket etmiyorsa güvenilir değil
    if np.percentile(E, 99.5) > 0.8:
        return None
    mask = (E > 0.9).astype(np.uint8)
    # yalnızca köşe bölgeleri (kenarlardan %30)
    cw, ch = int(W * 0.3), int(H * 0.22)
    corner = np.zeros_like(mask)
    for (y0, x0) in ((0, 0), (0, W - cw), (H - ch, 0), (H - ch, W - cw)):
        corner[y0:y0 + ch, x0:x0 + cw] = 1
    mask = cv2.dilate(mask * corner, np.ones((5, 5), np.uint8))
    num, lab, stats, _ = cv2.connectedComponentsWithStats(mask)
    best = None
    for i in range(1, num):
        x, y, bw, bh, area = stats[i]
        if area < 60 or bw > W * 0.25 or bh > H * 0.15:
            continue
        if best is None or area > best[4]:
            best = (x, y, bw, bh, area)
    if not best:
        return None
    x, y, bw, bh, _ = best
    pad = 6
    x0, y0 = max(1, int((x - pad) / sc)), max(1, int((y - pad) / sc))
    x1, y1 = min(w - 2, int((x + bw + pad) / sc)), min(h - 2, int((y + bh + pad) / sc))
    return {"x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0, "source": "otomatik"}


def gemini_preset(info: dict) -> dict:
    """Gemini/Veo ✦ işaretinin tipik konumu (sağ alt köşe)."""
    s = min(info["width"], info["height"])
    size, margin = int(s * 0.085), int(s * 0.125)
    return {"x": info["width"] - margin - size, "y": info["height"] - margin - size, "w": size, "h": size,
            "source": "gemini-hazır"}


def delogo_filter(wm: dict | None, scale: float = 1.0) -> str | None:
    if not wm or not wm.get("enabled"):
        return None
    x, y = max(1, int(wm["x"] * scale)), max(1, int(wm["y"] * scale))
    return f"delogo=x={x}:y={y}:w={max(4, int(wm['w'] * scale))}:h={max(4, int(wm['h'] * scale))}"


def thumbnails(path: Path, work: Path, duration: float) -> dict:
    tdir = work / "thumbs"
    tdir.mkdir(exist_ok=True)
    for f in tdir.glob("*.jpg"):
        f.unlink()
    interval = max(0.5, duration / 150) if duration > 75 else 0.5
    ff.run(["-i", path, "-an", "-vf", f"fps=1/{interval},scale=-2:96", "-q:v", "5",
            str(tdir / "%04d.jpg")])
    n = len(list(tdir.glob("*.jpg")))
    return {"interval": interval, "count": n, "pattern": "work/thumbs/{:04d}.jpg"}


def extract_frame(src: Path, t: float, dst: Path, vf: str | None = None, q: int = 2) -> Path:
    args = ["-y", "-ss", f"{max(0.0, t):.3f}", "-i", src, "-frames:v", "1"]
    if vf:
        args += ["-vf", vf]
    args += ["-q:v", str(q), dst]
    ff.run(args)
    return dst


# ---------------------------------------------------------------- değerlendirme
def assess(info: dict, loud: dict, st: dict, hum: dict, frames: list[dict], events: dict,
           sil: list[dict]) -> dict:
    notes_v, notes_a = [], []
    short = min(info["width"], info["height"])
    if short >= 1080:
        vq = "Full HD veya üstü — TikTok için ideal çözünürlük."
    elif short >= 720:
        vq = "HD (720p). Çıktıda 1080×1920'ye yüksek kaliteli (lanczos) ölçekleme yapılacak."
        notes_v.append("Kaynak 720p; ölçekleme yapılacak, ek keskinlik hafif tutulmalı.")
    else:
        vq = "Düşük çözünürlük. Çıktı 1080×1920 olacak ancak ayrıntı sınırlı kalacak."
        notes_v.append("Kaynak çözünürlüğü düşük.")
    if frames:
        br = float(np.median([f["brightness"] for f in frames]))
        sh = float(np.median([f["sharpness"] for f in frames]))
        if br < 60:
            notes_v.append("Görüntü genel olarak karanlık; parlaklık +5..+10 önerilir.")
        elif br > 190:
            notes_v.append("Görüntü çok aydınlık; parlaklık hafif düşürülebilir.")
        if sh < 40:
            notes_v.append("Görüntü yumuşak/bulanık; keskinlik 20–30 yardımcı olur.")
    else:
        br = sh = None
    if events.get("freezes"):
        notes_v.append(f"{len(events['freezes'])} adet donmuş görüntü bölümü bulundu (yapay zekâ videolarında sık görülür).")
    if events.get("black"):
        notes_v.append("Siyah kare bölümü bulundu.")
    fps = info.get("fps") or 0
    if fps and abs(fps - 30) > 0.5:
        notes_v.append(f"Kaynak {fps:g} FPS; çıktı TikTok için 30 FPS'e dönüştürülecek.")

    score_a = 100
    if not info.get("has_audio"):
        notes_a.append("Videoda ses yok.")
        score_a = 0
    else:
        lufs = loud.get("lufs")
        if lufs is not None:
            if lufs < -20:
                notes_a.append(f"Ses seviyesi düşük ({lufs:.1f} LUFS). TikTok için −14 LUFS'a dengelenecek.")
                score_a -= 15
            elif lufs > -10:
                notes_a.append(f"Ses seviyesi çok yüksek ({lufs:.1f} LUFS).")
                score_a -= 15
        tp = loud.get("true_peak")
        if tp is not None and tp > -1.0:
            notes_a.append(f"Ani ses patlaması / tepe seviyesi yüksek ({tp:.1f} dBTP). Sınırlayıcı önerilir.")
            score_a -= 15
        nf = st.get("noise_floor_db")
        if nf is not None and nf > -55:
            notes_a.append(f"Arka plan gürültüsü belirgin (gürültü tabanı {nf:.0f} dB). Gürültü azaltma önerilir.")
            score_a -= 20 if nf > -45 else 10
        if hum.get("detected"):
            notes_a.append(f"{hum['freq']} Hz elektrik uğultusu tespit edildi; uğultu filtresi otomatik uygulanacak.")
            score_a -= 15
        if (info.get("sample_rate") or 0) < 44100:
            notes_a.append(f"Örnekleme hızı düşük ({info.get('sample_rate')} Hz).")
            score_a -= 10
    score_a = max(0, score_a)
    grade = "İyi" if score_a >= 80 else ("Orta" if score_a >= 55 else "Zayıf")

    dur = info["duration"] or 1
    silent = sum(s["end"] - s["start"] for s in sil)
    speech_ratio = max(0.0, min(1.0, 1 - silent / dur))
    motion = [f["motion"] for f in frames[1:]] if len(frames) > 1 else []
    return {
        "video_quality": vq, "video_notes": notes_v,
        "audio_grade": grade, "audio_score": score_a, "audio_notes": notes_a,
        "median_brightness": br, "median_sharpness": sh,
        "speech_ratio": round(speech_ratio, 3),
        "avg_motion": round(float(np.mean(motion)), 2) if motion else None,
        "scene_count": len(events.get("scenes", [])),
        "avg_shot_length": round(dur / (len(events.get("scenes", [])) + 1), 2),
    }


def cover_candidates(frames: list[dict], scenes: list[dict], duration: float, k: int = 6) -> list[dict]:
    if not frames:
        return [{"t": round(min(1.0, duration / 2), 2), "score": 0}]
    sharp = np.array([f["sharpness"] for f in frames])
    col = np.array([f["colorfulness"] for f in frames])
    con = np.array([f["contrast"] for f in frames])
    br = np.array([f["brightness"] for f in frames])

    def norm(x):
        lo, hi = np.percentile(x, 5), np.percentile(x, 95)
        return np.clip((x - lo) / (hi - lo + 1e-6), 0, 1)
    # yüz bilgisi her iki karede bir var: komşudan doldur
    faces = []
    last = []
    for f in frames:
        if f["faces"] is not None:
            last = f["faces"]
        faces.append(last)
    face_score = np.array([min(1.0, sum(fw * fh for _, _, fw, fh in fs) * 25) if fs else 0 for fs in faces])
    bright_ok = 1 - np.clip(np.abs(br - 120) / 120, 0, 1)
    score = 0.35 * norm(sharp) + 0.3 * face_score + 0.15 * norm(col) + 0.1 * norm(con) + 0.1 * bright_ok
    cuts = [s["t"] for s in scenes]
    order = np.argsort(-score)
    chosen: list[dict] = []
    for i in order:
        t = frames[i]["t"]
        if t < 0.3 or t > duration - 0.3 or br[i] < 18:
            continue
        if any(abs(t - c) < 0.3 for c in cuts):
            continue
        if any(abs(t - c["t"]) < max(1.5, duration / 20) for c in chosen):
            continue
        chosen.append({"t": round(float(t), 2), "score": round(float(score[i]) * 100),
                       "faces": len(faces[i])})
        if len(chosen) >= k:
            break
    chosen.sort(key=lambda c: c["t"])
    return chosen


def face_center_x(frames: list[dict]) -> float | None:
    xs, ws = [], []
    for f in frames:
        for (x, y, fw, fh) in f.get("faces") or []:
            xs.append(x + fw / 2)
            ws.append(fw * fh)
    if not xs:
        return None
    return round(float(np.average(xs, weights=ws)), 3)


def run_full(src: Path, work: Path, progress: Progress) -> dict:
    progress(0.02, "Teknik bilgiler okunuyor")
    info = tech_info(src)
    dur = info["duration"]
    loud, st, hum, sil, peaks = {}, {}, {"detected": False}, [], []
    if info["has_audio"]:
        progress(0.10, "Ses seviyesi ölçülüyor (EBU R128)")
        loud = loudness(src)
        progress(0.18, "Ses istatistikleri ve gürültü tabanı")
        st = astats(src)
        hum = hum_detect(src)
        progress(0.25, "Sessizlikler tespit ediliyor (uyarlanır eşik)")
        mono = decode_mono(src)
        sil, sil_thr = adaptive_silences(mono, 8000, dur)
        st["silence_threshold_db"] = sil_thr
        peaks = waveform_peaks(mono)
    progress(0.35, "Sahne değişimleri, siyah ve donmuş kareler aranıyor")
    events = video_events(src, dur)
    progress(0.55, "Kareler analiz ediliyor (netlik, hareket, yüzler)")
    frames = frame_metrics(src, info)
    progress(0.72, "Filigran (görünür yapay zekâ işareti) aranıyor")
    try:
        wm = detect_watermark(src, info)
    except Exception:  # noqa: BLE001
        wm = None
    progress(0.78, "Zaman çizelgesi küçük resimleri oluşturuluyor")
    th = thumbnails(src, work, dur)
    progress(0.88, "Kapak adayları seçiliyor")
    cands = cover_candidates(frames, events["scenes"], dur)
    cdir = work / "covers"
    cdir.mkdir(exist_ok=True)
    for c in cands:
        name = f"cand_{c['t']:.2f}.jpg"
        extract_frame(src, c["t"], cdir / name, vf="scale=540:-2", q=3)
        c["thumb"] = f"work/covers/{name}"
    poster_t = cands[0]["t"] if cands else min(1.0, dur / 2)
    extract_frame(src, poster_t, work / "poster.jpg", vf="scale=480:-2", q=4)
    progress(0.96, "Değerlendirme yazılıyor")
    ass = assess(info, loud, st, hum, frames, events, sil)
    motion_per_sec = []
    if frames:
        secs = int(math.ceil(dur))
        for s in range(secs):
            vals = [f["motion"] for f in frames if s <= f["t"] < s + 1]
            motion_per_sec.append(round(float(np.mean(vals)), 2) if vals else 0)
    result = {
        **info, "loudness": loud, "astats": st, "hum": hum, "silences": sil,
        "events": events, "assessment": ass, "peaks": peaks, "thumbs": th,
        "cover_candidates": cands, "poster": "work/poster.jpg",
        "face_center_x": face_center_x(frames), "motion_per_sec": motion_per_sec,
        "watermark": wm,
    }
    (work / "frames.json").write_text(json.dumps(frames), encoding="utf-8")
    progress(1.0, "Analiz tamamlandı")
    return result
