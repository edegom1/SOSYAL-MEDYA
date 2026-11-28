"""FFmpeg tabanlı düzenleme: 9:16 / 16:9, akıllı kadraj (saliency / bulanık dolgu), sessizlik kesme, kanca yeniden düzenleme,
ses temizleme + normalizasyon, kelime vurgulu altyazı (konuşma tanıma varsa), kanca yazısı, kapak. ORİJİNALE DOKUNULMAZ."""
from __future__ import annotations
import json, os, subprocess, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from . import analysis, log
from .config import ROOT

L = log.get("editor")
VARIANTS = {"vertical": (1080, 1920), "horizontal": (1920, 1080)}
FONT_CANDIDATES = [ROOT / "assets/fonts/bold.ttf", Path("C:/Windows/Fonts/arialbd.ttf"), Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
                   Path("/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"), Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf")]


def font_path() -> str | None:
    return next((str(p) for p in FONT_CANDIDATES if p.exists()), None)


def variant_for(platform: str, content: dict, an: dict) -> str:
    if platform == "youtube":
        return "vertical" if content.get("is_short") else "horizontal"
    if platform == "facebook":
        return "vertical" if content.get("format") == "reel" else ("horizontal" if an["orientation"] == "horizontal" else "vertical")
    return "vertical"


def transcribe(path: Path) -> list[dict] | None:
    """Yerel, ücretsiz konuşma tanıma (faster-whisper kuruluysa). Yoksa None — altyazı atlanır, uydurulmaz."""
    try:
        from faster_whisper import WhisperModel  # type: ignore
    except Exception:
        return None
    try:
        m = WhisperModel(os.environ.get("ASM_WHISPER_MODEL", "small"), compute_type="int8")
        segs, _ = m.transcribe(str(path), word_timestamps=True, vad_filter=True)
        return [{"w": w.word.strip(), "s": w.start, "e": w.end} for s in segs for w in (s.words or [])]
    except Exception as e:
        L.warning("transkripsiyon başarısız: %s", e)
        return None


def plan_segments(an: dict, hook: dict, trim_silence: bool = True) -> tuple[list[tuple[float, float]], bool]:
    """Kullanılacak (başlangıç, bitiş) parçaları. Önce (varsa) en çarpıcı an 'teaser' olarak başa gelir."""
    dur = an["duration"]
    keep = [(0.0, dur)]
    sil = [s for s in an.get("silences", []) if s["end"] - s["start"] >= 1.0 and s["start"] > 0.5]
    if trim_silence and sil and len(sil) <= 40 and (sum(s["end"] - s["start"] for s in sil) / dur) < 0.5:
        keep, cur = [], 0.0
        for s in sil:
            pad = 0.25  # doğal nefes payı bırak
            if s["start"] + pad > cur: keep.append((cur, s["start"] + pad))
            cur = s["end"] - pad
        if cur < dur - 0.2: keep.append((cur, dur))
        keep = [(a, b) for a, b in keep if b - a > 0.3] or [(0.0, dur)]
    teaser = False
    rp = (hook.get("plan") or {}).get("reorder_peak")
    if rp and dur > 12 and rp["t"] > 4:
        t0 = max(0.0, rp["t"] - 0.3)
        keep = [(t0, min(dur, t0 + rp.get("len", 2.5)))] + keep
        teaser = True
    return keep, teaser


def _wrap(text: str, width: int) -> str:
    return "\n".join(textwrap.wrap(text, width=width)[:4])


def make_ass(words: list[dict], segs: list[tuple[float, float]], w: int, h: int, out: Path) -> bool:
    """Kelime bazlı vurgulu (karaoke) altyazı; kesilmiş zaman çizgisine göre yeniden eşlenir."""
    ev, offset = [], 0.0
    mapped: list[tuple[float, float, str]] = []
    for a, b in segs:
        for wd in words:
            if wd["s"] >= a and wd["e"] <= b + 0.05:
                mapped.append((offset + wd["s"] - a, offset + min(wd["e"], b) - a, wd["w"]))
        offset += b - a
    if not mapped: return False
    mapped.sort()
    def t(x: float) -> str:
        return f"{int(x//3600)}:{int(x%3600//60):02d}:{x%60:05.2f}"
    for i in range(0, len(mapped), 3):
        grp = mapped[i:i + 3]
        s, e = grp[0][0], max(grp[-1][1], grp[0][0] + 0.3)
        txt = "".join(f"{{\\k{max(1, int((g[1]-g[0])*100))}}}{g[2]} " for g in grp)
        ev.append(f"Dialogue: 0,{t(s)},{t(e)},K,,0,0,0,,{txt.strip()}")
    size = int(h * 0.045) if h > w else int(h * 0.055)
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {w}
PlayResY: {h}
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: K,Arial,{size},&H0000E6FF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,4,1,2,60,60,{int(h*0.18) if h>w else int(h*0.08)},1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
    out.write_text(hdr + "\n".join(ev), encoding="utf-8")
    return True


def _esc(p: str) -> str:
    return p.replace("\\", "/").replace(":", "\\:").replace("'", "\\'")


def render(src: Path, an: dict, hook: dict, variant: str, out: Path, music: Path | None = None, words: list[dict] | None = None,
           trim_silence: bool = True, preset: str = "veryfast") -> dict:
    out.parent.mkdir(parents=True, exist_ok=True)
    W, H = VARIANTS[variant]
    segs, teaser = plan_segments(an, hook, trim_silence)
    has_a = an["has_audio"]
    f: list[str] = []
    n = len(segs)
    for i, (a, b) in enumerate(segs):
        f.append(f"[0:v]trim=start={a:.3f}:end={b:.3f},setpts=PTS-STARTPTS[v{i}]")
        if has_a: f.append(f"[0:a]atrim=start={a:.3f}:end={b:.3f},asetpts=PTS-STARTPTS[a{i}]")
    cat_in = "".join(f"[v{i}]" + (f"[a{i}]" if has_a else "") for i in range(n))
    f.append(f"{cat_in}concat=n={n}:v=1:a={1 if has_a else 0}[vc]" + ("[ac]" if has_a else ""))
    sw, sh = an["width"], an["height"]
    mode = "fit"
    if variant == "vertical":
        if sw / sh <= 0.8:  # zaten dikeye yakın
            f.append(f"[vc]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}[vb]"); mode = "fill"
        elif an.get("saliency_spread", 1) < 0.18 and sw / sh > 1.0:  # ilgi alanı tek bölgede → akıllı kırpma
            nw = int(sw * H / sh) // 2 * 2
            x = max(0, min(nw - W, int(an.get("saliency_x", .5) * nw - W / 2)))
            f.append(f"[vc]scale={nw}:{H},crop={W}:{H}:{x}:0[vb]"); mode = f"smart_crop(x={x})"
        else:  # bulanık arka plan + ortada tam kare
            f.append(f"[vc]split[bg][fg];[bg]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=25:5,eq=brightness=-0.08[bgb];[fg]scale={W}:-2[fgs];[bgb][fgs]overlay=(W-w)/2:(H-h)/2[vb]"); mode = "blur_fit"
    else:
        if sw / sh >= 1.6:
            f.append(f"[vc]scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2[vb]")
        else:
            f.append(f"[vc]split[bg][fg];[bg]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=25:5[bgb];[fg]scale=-2:{H}[fgs];[bgb][fgs]overlay=(W-w)/2:(H-h)/2[vb]"); mode = "blur_pillar"
    f.append("[vb]eq=contrast=1.04:saturation=1.08,unsharp=3:3:0.4:3:3:0.0,format=yuv420p[ve]")
    last = "ve"
    tmp = out.parent / f".{out.stem}_tmp"; tmp.mkdir(exist_ok=True)
    fp = font_path()
    if hook.get("text") and (hook.get("plan") or {}).get("overlay", True) and fp:
        tf = tmp / "hook.txt"; tf.write_text(_wrap(hook["text"], 16 if variant == "vertical" else 30), encoding="utf-8")
        fs = int(H * 0.05) if variant == "vertical" else int(H * 0.07)
        f.append(f"[{last}]drawtext=fontfile='{_esc(fp)}':textfile='{_esc(str(tf))}':fontcolor=white:fontsize={fs}:box=1:boxcolor=black@0.55:boxborderw=24:x=(w-text_w)/2:y={int(H*0.12) if variant=='vertical' else int(H*0.1)}:enable='between(t,0.15,3.2)'[vt]")
        last = "vt"
    captions = False
    if words:
        ass = tmp / "cap.ass"
        if make_ass(words, segs, W, H, ass):
            f.append(f"[{last}]subtitles='{_esc(str(ass))}'[vs]"); last = "vs"; captions = True
    inputs = ["-i", str(src)]
    amap = []
    if has_a:
        f.append("[ac]highpass=f=80,afftdn=nf=-28,loudnorm=I=-14:TP=-1.5:LRA=11[an]")
        alast = "an"
        if music and music.exists():
            inputs += ["-stream_loop", "-1", "-i", str(music)]
            f.append(f"[1:a]volume=0.10,afade=t=in:d=1[mu];[{alast}][mu]amix=inputs=2:duration=first:dropout_transition=2[am]"); alast = "am"
        amap = ["-map", f"[{alast}]", "-c:a", "aac", "-b:a", "160k"]
    elif music and music.exists():
        inputs += ["-stream_loop", "-1", "-i", str(music)]
        f.append("[1:a]volume=0.5,afade=t=in:d=1[am]"); amap = ["-map", "[am]", "-c:a", "aac", "-b:a", "160k", "-shortest"]
    cmd = ["ffmpeg", "-hide_banner", "-y", *inputs, "-filter_complex", ";".join(f), "-map", f"[{last}]", *amap,
           "-c:v", "libx264", "-preset", preset, "-crf", "20", "-r", "30", "-movflags", "+faststart", str(out)]
    r = subprocess.run(cmd, capture_output=True, text=True, errors="replace", timeout=3600)
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg render hatası: {r.stderr[-800:]}")
    import shutil as _sh; _sh.rmtree(tmp, ignore_errors=True)
    spec = {"variant": variant, "framing": mode, "segments": segs, "teaser_peak_first": teaser, "captions": captions, "overlay_hook": bool(fp),
            "music": str(music) if music else None, "audio_chain": "highpass+afftdn+loudnorm(-14 LUFS)" if has_a else None, "size": [W, H]}
    return spec


def pick_music(manifest_dir: Path) -> Path | None:
    """Yalnızca lisansı AÇIKÇA tanımlı parçalar: assets/music/licenses.json -> {"dosya.mp3": {"license": "CC0|owned|licensed", "source": "..."}}"""
    lic = manifest_dir / "licenses.json"
    if not lic.exists(): return None
    try:
        data = json.loads(lic.read_text(encoding="utf-8"))
    except Exception:
        return None
    for name, meta in data.items():
        if meta.get("license") in ("CC0", "owned", "licensed") and (manifest_dir / name).exists():
            return manifest_dir / name
    return None


def _cover_font(size: int):
    fp = font_path()
    try:
        return ImageFont.truetype(fp, size) if fp else ImageFont.load_default(size)
    except Exception:
        return ImageFont.load_default(size)


def make_cover(src: Path, an: dict, text: str, size: tuple[int, int], out: Path) -> Path:
    """En iyi kareden (keskin+kontrastlı+yeterince parlak) kapak; metin kontur+okunabilirlik gradyanıyla."""
    frames = [fr for fr in an.get("frames", []) if fr["brightness"] > 35] or an.get("frames", [])
    best = max(frames, key=lambda fr: fr["sharpness"] * (1 + fr["contrast"] / 80)) if frames else {"t": min(1.0, an["duration"] / 2)}
    raw = out.with_suffix(".src.jpg")
    analysis.extract_frame(src, best["t"], raw, width=max(size))
    im = Image.open(raw).convert("RGB")
    W, H = size
    scale = max(W / im.width, H / im.height)
    im = im.resize((int(im.width * scale) + 1, int(im.height * scale) + 1), Image.LANCZOS)
    sx = int(an.get("saliency_x", .5) * im.width - W / 2)
    l = max(0, min(im.width - W, sx)); t = (im.height - H) // 2
    im = im.crop((l, t, l + W, t + H))
    grad = Image.new("L", (1, H))
    for y in range(H):
        grad.putpixel((0, y), int(200 * max(0, (y - H * 0.45) / (H * 0.55))))
    shade = Image.new("RGB", (W, H), (0, 0, 0))
    im = Image.composite(shade, im, grad.resize((W, H)))
    d = ImageDraw.Draw(im)
    fsz = int(H * (0.055 if H > W else 0.09))
    font = _cover_font(fsz)
    lines = textwrap.wrap(text.upper(), width=14 if H > W else 24)[:4]
    y = int(H * (0.62 if H > W else 0.55))
    for ln in lines:
        bb = d.textbbox((0, 0), ln, font=font)
        d.text(((W - (bb[2] - bb[0])) / 2, y), ln, font=font, fill="white", stroke_width=max(3, fsz // 12), stroke_fill="black")
        y += int(fsz * 1.2)
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "JPEG", quality=90)
    raw.unlink(missing_ok=True)
    return out
