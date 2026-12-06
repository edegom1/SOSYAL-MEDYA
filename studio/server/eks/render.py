"""Dışa aktarma motoru ve önizlemeler. Orijinal dosyaya asla yazılmaz."""
from __future__ import annotations

import json
import re
import shutil
import time
from pathlib import Path
from typing import Callable

from . import ambience, analysis, audiofx, brand, config, ff, looks, store, subtitles
from .textutil import tr_upper
from .timeline import TimeMap, keep_segments

QUALITY = {"yuksek": ("slow", 17), "standart": ("medium", 19), "hizli": ("veryfast", 20)}


# ------------------------------------------------------------------ kadraj
def frame_plan(doc: dict) -> dict:
    a = doc["analysis"]
    fr = doc.get("frame", {})
    ratio = a["width"] / a["height"]
    target = config.OUT_W / config.OUT_H
    mode = fr.get("mode", "auto")
    if mode == "auto":
        mode = "crop" if abs(ratio - target) / target < 0.04 else "blur"
    cx = float(fr.get("crop_x", 0.5))
    if fr.get("auto_face", True) and a.get("face_center_x") is not None and fr.get("mode") in ("crop", "auto"):
        cx = a["face_center_x"]
    return {"mode": mode, "crop_x": max(0.0, min(1.0, cx)), "zoom": max(1.0, min(2.0, float(fr.get("zoom", 1.0))))}


def reframe_filters(plan: dict, inp: str, out: str, W=config.OUT_W, H=config.OUT_H) -> str:
    cx = plan["crop_x"]
    if plan["mode"] == "crop":
        return (f"[{inp}]scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,"
                f"crop={W}:{H}:x=(iw-{W})*{cx:.3f}:y=(ih-{H})/2,setsar=1[{out}]")
    z = plan["zoom"]
    fw = int(round(W * z / 2) * 2)
    return (f"[{inp}]split[bg0][fg0];"
            f"[bg0]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
            f"gblur=sigma=38,eq=brightness=-0.07:saturation=0.85[bg];"
            f"[fg0]scale={fw}:-2:flags=lanczos,crop=w='min(iw,{W})':h='min(ih,{H})':"
            f"x='(iw-ow)*{cx:.3f}':y='(ih-oh)/2'[fg];"
            f"[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[{out}]")


# ------------------------------------------------------------------ kapanış kartı
def outro_info(doc: dict, main_dur: float) -> dict:
    o = doc.get("outro") or {}
    if not o.get("enabled"):
        return {"enabled": False, "extra": 0.0, "start": main_dur, "total": main_dur}
    d = max(1.5, min(8.0, float(o.get("duration", 3.5))))
    if o.get("mode", "extend") == "extend":
        return {"enabled": True, "extra": d, "start": main_dur, "total": main_dur + d, "mode": "extend", "dur": d}
    d = min(d, main_dur * 0.5)
    return {"enabled": True, "extra": 0.0, "start": main_dur - d, "total": main_dur, "mode": "overlay", "dur": d}


def outro_ass_events(doc: dict, oi: dict, W=config.OUT_W, H=config.OUT_H) -> list[str]:
    if not oi["enabled"]:
        return []
    o = doc["outro"]
    q = (o.get("question") or "").strip()
    cta = (o.get("cta") or "").strip()
    st, en = subtitles.ts(oi["start"] + 0.25), subtitles.ts(oi["total"])
    x = (subtitles.SAFE["left"] + W - subtitles.SAFE["right"]) // 2
    ev = []
    y = 1010 if o.get("show_logo", True) else 820
    if q:
        lines = subtitles.wrap_lines(q, 20)
        body = r"\N".join(subtitles.ass_text(ln) for ln in lines)
        ev.append(f"Dialogue: 4,{st},{en},Outro,,0,0,0,,{{\\an8\\pos({x},{y})\\fad(300,0)"
                  f"\\fscx80\\fscy80\\t(0,250,\\fscx100\\fscy100)}}{body}")
        y += 86 * len(lines) + 40
    if cta:
        st2 = subtitles.ts(oi["start"] + 0.7)
        ev.append(f"Dialogue: 4,{st2},{en},OutroCta,,0,0,0,,{{\\an8\\pos({x},{y})\\fad(300,0)}}"
                  f"{subtitles.ass_text(cta)}")
        y += 80
    if o.get("show_handle", True):
        st3 = subtitles.ts(oi["start"] + 1.0)
        ev.append(f"Dialogue: 4,{st3},{en},OutroHandle,,0,0,0,,{{\\an8\\pos({x},{y})\\fad(300,0)}}"
                  f"TAKİP ET  {subtitles.ass_text(config.CHANNEL['handle'])}")
    return ev


OUTRO_STYLES = [
    "Style: Outro,Playfair Display,74,&H00E9F3FF,&H00FFFFFF,&H00102030,&H64000000,-1,0,0,0,100,100,0,0,1,3,3,8,70,190,0,1",
    "Style: OutroCta,Montserrat SemiBold,46,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,3,2,8,70,190,0,1",
    "Style: OutroHandle,Montserrat ExtraBold,50,&H0058A4E0,&H00FFFFFF,&H00101820,&H64000000,0,0,0,0,100,100,1,0,1,3,2,8,70,190,0,1",
]


def full_ass(doc: dict, tmap: TimeMap, oi: dict) -> str:
    txt = subtitles.build_ass(doc, tmap)
    head, _, events = txt.partition("[Events]")
    head = head.rstrip("\n") + "\n" + "\n".join(OUTRO_STYLES) + "\n\n"
    tail = "[Events]" + events.rstrip("\n") + "\n" + "\n".join(outro_ass_events(doc, oi)) + "\n"
    return head + tail


# ------------------------------------------------------------------ grafik oluşturma
def build_graph(doc: dict, src_has_audio: bool, idx: dict, measured: dict | None, audio_only=False) -> tuple[str, float]:
    a = doc["analysis"]
    dur = a["duration"]
    keeps = keep_segments(dur, doc["edit"].get("cuts", []))
    tmap = TimeMap(keeps)
    oi = outro_info(doc, tmap.duration)
    T = oi["total"]
    au = doc["audio"]
    smooth = au.get("smooth_cuts", True) and len(keeps) > 1
    g: list[str] = []
    labels = []
    vin = ["0:v"] * len(keeps)
    dl = analysis.delogo_filter((doc.get("frame") or {}).get("watermark"))
    if dl and not audio_only:
        if len(keeps) > 1:
            g.append(f"[0:v]{dl},split={len(keeps)}" + "".join(f"[vs{i}]" for i in range(len(keeps))))
            vin = [f"vs{i}" for i in range(len(keeps))]
        else:
            g.append(f"[0:v]{dl}[vs0]")
            vin = ["vs0"]
    for i, (s, e) in enumerate(keeps):
        if not audio_only:
            g.append(f"[{vin[i]}]trim=start={s:.3f}:end={e:.3f},setpts=PTS-STARTPTS[v{i}]")
        if src_has_audio:
            fx = ""
            if smooth:
                L = e - s
                fx = f",afade=t=in:d=0.012,afade=t=out:st={max(0, L - 0.012):.3f}:d=0.012"
            g.append(f"[0:a]atrim=start={s:.3f}:end={e:.3f},asetpts=PTS-STARTPTS,aresample=48000,"
                     f"aformat=sample_fmts=fltp:channel_layouts=stereo{fx}[a{i}]")
        else:
            g.append(f"aevalsrc=0|0:s=48000:d={e - s:.3f}[a{i}]")
        labels.append((f"[v{i}]" if not audio_only else "") + f"[a{i}]")
    n = len(keeps)
    vflag = 0 if audio_only else 1
    g.append("".join(labels) + f"concat=n={n}:v={vflag}:a=1" + ("" if audio_only else "[vc]") + "[ac]")

    # ---------------- ses
    sp = audiofx.speech_chain(au, a.get("hum")) if src_has_audio else []
    chain = ",".join(sp) if sp else "anull"
    if oi["enabled"] and oi["mode"] == "extend":
        chain += f",afade=t=out:st={max(0.0, oi['start'] - 0.35):.3f}:d=0.35,apad=whole_dur={T:.3f}"
    g.append(f"[ac]{chain}[sp]")
    mix = ["[sp]"]
    amb = au.get("ambience") or {}
    if "amb" in idx:
        vol = audiofx.db_from_slider(amb.get("volume", 18))
        g.append(f"[{idx['amb']}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
                 f"atrim=0:{T:.3f},asetpts=PTS-STARTPTS,volume={vol:.1f}dB,afade=t=in:d=1.2[amb]")
        mix.append("[amb]")
    mus = au.get("music") or {}
    if "music" in idx:
        vol = audiofx.db_from_slider(mus.get("volume", 15))
        g.append(f"[{idx['music']}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
                 f"atrim=0:{T:.3f},asetpts=PTS-STARTPTS,volume={vol:.1f}dB,afade=t=in:d=1.5[mus0]")
        if mus.get("ducking", True) and src_has_audio:
            # konuşma anahtarı için [sp]'yi çoğalt
            g.append("[sp]asplit=2[spm][spk]")
            g.append("[mus0][spk]sidechaincompress=threshold=0.025:ratio=8:attack=20:release=450:makeup=1[mus]")
            mix[0] = "[spm]"
        else:
            g.append("[mus0]anull[mus]")
        mix.append("[mus]")
    if len(mix) > 1:
        g.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0:duration=first:dropout_transition=0[mx]")
    else:
        g.append(f"{mix[0]}anull[mx]")
    tgt = float(au.get("target_lufs", -14))
    if measured:
        ln = (f"loudnorm=I={tgt}:TP=-1.5:LRA=11:measured_I={measured['input_i']}:measured_TP={measured['input_tp']}:"
              f"measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}:"
              f"offset={measured['target_offset']}:linear=true:print_format=summary")
    else:
        ln = f"loudnorm=I={tgt}:TP=-1.5:LRA=11:print_format=json"
    post = ["alimiter=limit=0.95:level=false", ln, "aresample=48000"]
    if au.get("fades", True):
        post += ["afade=t=in:d=0.08", f"afade=t=out:st={max(0.0, T - 0.6):.3f}:d=0.6"]
    post.append(f"atrim=0:{T:.3f}")
    g.append("[mx]" + ",".join(post) + "[aout]")
    if audio_only:
        return ";".join(g), T

    # ---------------- görüntü
    plan = frame_plan(doc)
    vpre = f"fps={config.OUT_FPS}"
    if oi["enabled"] and oi["mode"] == "extend":
        vpre += f",tpad=stop_mode=clone:stop_duration={oi['extra']:.3f}"
    g.append(f"[vc]{vpre}[vf]")
    g.append(reframe_filters(plan, "vf", "vr"))
    lf = looks.build_filters(doc["look"], config.OUT_W, config.OUT_H)
    g.append(f"[vr]{','.join(lf) if lf else 'null'}[vl]")
    cur = "vl"
    if oi["enabled"]:
        st = oi["start"]
        sigma, bright = (20, -0.16) if oi["mode"] == "extend" else (10, -0.12)
        g.append(f"[{cur}]split[o1][o2];[o2]gblur=sigma={sigma},eq=brightness={bright}:saturation=0.8,"
                 f"format=yuva420p,fade=t=in:st={st:.3f}:d=0.6:alpha=1[o2b];[o1][o2b]overlay=format=auto[vo]")
        cur = "vo"
        if "logo" in idx and doc["outro"].get("show_logo", True):
            g.append(f"[{idx['logo']}:v]format=yuva420p,fade=t=in:st={st + 0.1:.3f}:d=0.5:alpha=1[lg]")
            x = (subtitles.SAFE["left"] + config.OUT_W - subtitles.SAFE["right"]) // 2
            g.append(f"[{cur}][lg]overlay=x={x}-w/2:y=640:enable='gte(t,{st:.3f})':format=auto[vlg]")
            cur = "vlg"
    g.append(f"[{cur}]subtitles=filename=overlay.ass:fontsdir=fonts,format=yuv420p" +
             (f",fade=t=out:st={max(0.0, T - 0.6):.3f}:d=0.6" if doc["export"].get("fade_out_video") else "") +
             "[vout]")
    return ";".join(g), T


def _inputs(doc: dict, pdir: Path, src: Path, with_logo: bool) -> tuple[list, dict]:
    args = ["-i", src]
    idx: dict = {}
    n = 1
    amb = doc["audio"].get("ambience") or {}
    amb_path = None
    if amb.get("type") == "ozel" and amb.get("custom_file"):
        amb_path = pdir / "assets" / Path(amb["custom_file"]).name
    elif amb.get("type") in ambience.TYPES:
        amb_path = ambience.path_for(amb["type"])
    if amb_path and amb_path.exists():
        args += ["-stream_loop", "-1", "-i", amb_path]
        idx["amb"] = n
        n += 1
    mus = doc["audio"].get("music") or {}
    if mus.get("file") and mus.get("licensed"):
        mp = pdir / "assets" / Path(mus["file"]).name
        if mp.exists():
            args += ["-stream_loop", "-1", "-i", mp]
            idx["music"] = n
            n += 1
    if with_logo and (doc.get("outro") or {}).get("enabled") and doc["outro"].get("show_logo", True):
        lp = brand.logo_round(300)
        if lp:
            args += ["-loop", "1", "-framerate", str(config.OUT_FPS), "-i", lp]
            idx["logo"] = n
            n += 1
    return args, idx


def _prepare_workdir(pdir: Path) -> Path:
    rd = pdir / "work" / "render"
    rd.mkdir(parents=True, exist_ok=True)
    fd = rd / "fonts"
    fd.mkdir(exist_ok=True)
    for f in config.FONTS_DIR.glob("*.ttf"):
        if not (fd / f.name).exists():
            shutil.copy2(f, fd / f.name)
    return rd


def measure_loudness(doc: dict, src: Path, pdir: Path) -> dict | None:
    has_audio = doc["analysis"].get("has_audio", False)
    args, idx = _inputs(doc, pdir, src, with_logo=False)
    graph, T = build_graph(doc, has_audio, idx, None, audio_only=True)
    p = ff.run([*args, "-filter_complex", graph, "-map", "[aout]", "-t", f"{T:.3f}", "-f", "null", "-"], check=False)
    m = re.search(r"\{\s*\"input_i\".*?\}", p.stderr, re.S)
    if not m:
        return None
    d = json.loads(m.group(0))
    if d.get("input_i") in ("-inf", None) or float(d["input_i"]) < -70:
        return None
    return d


def render(pid: str, progress: Callable[[float, str], None]) -> dict:
    doc = store.load(pid)
    pdir = store.project_dir(pid)
    src = store.source_path(doc)
    rd = _prepare_workdir(pdir)
    keeps = keep_segments(doc["analysis"]["duration"], doc["edit"].get("cuts", []))
    tmap = TimeMap(keeps)
    oi = outro_info(doc, tmap.duration)
    (rd / "overlay.ass").write_text(full_ass(doc, tmap, oi), encoding="utf-8")
    progress(0.02, "Ses seviyesi ölçülüyor (1. geçiş)")
    measured = measure_loudness(doc, src, pdir)
    args, idx = _inputs(doc, pdir, src, with_logo=True)
    graph, T = build_graph(doc, doc["analysis"].get("has_audio", False), idx, measured)
    (rd / "graph.txt").write_text(graph, encoding="utf-8")
    preset, crf = QUALITY.get(doc["export"].get("quality", "yuksek"), QUALITY["yuksek"])
    stamp = time.strftime("%Y%m%d-%H%M%S")
    name = f"{store.slugify(doc['name'])}_{stamp}.mp4"
    out = pdir / "output" / name
    tmp = rd / "out.tmp.mp4"
    cmd = [*[str(x) for x in args], "-filter_complex_script", "graph.txt", "-map", "[vout]", "-map", "[aout]",
           "-t", f"{T:.3f}", "-c:v", "libx264", "-preset", preset, "-crf", str(crf), "-profile:v", "high",
           "-level:v", "4.2", "-pix_fmt", "yuv420p", "-r", str(config.OUT_FPS), "-g", str(config.OUT_FPS * 2),
           "-maxrate", "16M", "-bufsize", "32M",
           "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
           "-movflags", "+faststart", "-metadata", f"title={doc['name']}",
           "-metadata", f"comment=EskilerdenKimKaldi Studio {config.CHANNEL['handle']}",
           "-y", "out.tmp.mp4"]
    # dosya yolları cwd'ye göre: mutlak yolları koru
    progress(0.08, "Video işleniyor (kesim, kadraj, renk, altyazı, ses)")
    ff.run_progress(cmd, T, lambda r: progress(0.08 + 0.82 * r, f"Kodlanıyor… %{int(r * 100)}"), cwd=rd)
    shutil.move(str(tmp), out)
    progress(0.92, "Kalite kontrolü yapılıyor")
    qc = quality_check(out, T, doc)
    srt = pdir / "output" / "altyazi.srt"
    srt.write_text(subtitles.to_srt(doc, tmap), encoding="utf-8")
    rec = {"id": stamp, "file": f"output/{name}", "created_at": store.now_iso(), "duration": round(T, 2),
           "size_bytes": out.stat().st_size, "qc": qc, "measured_lufs": measured and measured.get("input_i")}

    def upd(d):
        d["renders"] = [rec] + (d.get("renders") or [])[:9]
        d["status"] = "hazir"
    store.mutate(pid, upd)
    progress(1.0, "Dışa aktarma tamamlandı")
    return rec


def quality_check(path: Path, expected: float, doc: dict) -> dict:
    info = analysis.tech_info(path)
    loud = analysis.loudness(path)
    checks = []

    def chk(name, ok, val, warn=False):
        checks.append({"name": name, "status": "ok" if ok else ("warn" if warn else "fail"), "value": val})
    chk("Çözünürlük 1080×1920", (info["width"], info["height"]) == (config.OUT_W, config.OUT_H),
        f"{info['width']}×{info['height']}")
    chk("9:16 dikey format", info["aspect"] == "9:16", info["aspect"])
    chk("Video codec H.264", info["video_codec"] == "h264", info["video_codec"])
    chk("Ses codec AAC", info.get("audio_codec") == "aac", info.get("audio_codec"))
    chk("30 FPS", abs(info["fps"] - 30) < 0.1, f"{info['fps']:g}")
    chk("Renk formatı yuv420p", info["pix_fmt"] == "yuv420p", info["pix_fmt"])
    chk("Süre beklenenle uyumlu", abs(info["duration"] - expected) < 0.25,
        f"{info['duration']:.2f} sn (beklenen {expected:.2f})")
    lufs = loud.get("lufs")
    tgt = float(doc["audio"].get("target_lufs", -14))
    chk("Ses yüksekliği (TikTok −14 LUFS)", lufs is not None and abs(lufs - tgt) <= 1.5,
        f"{lufs} LUFS" if lufs is not None else "ölçülemedi", warn=True)
    tp = loud.get("true_peak")
    chk("Tepe seviyesi (patlama yok, ≤ −1 dBTP)", tp is not None and tp <= -0.9, f"{tp} dBTP", warn=True)
    chk("Dosya boyutu (< 287 MB)", info["size_bytes"] < 287 * 1024 * 1024,
        f"{info['size_bytes'] / 1048576:.1f} MB")
    chk("Süre ≤ 10 dk", info["duration"] <= 600, f"{info['duration']:.1f} sn")
    chk("Bit hızı (yüksek kalite)", info["bitrate_kbps"] >= 3500, f"{info['bitrate_kbps']} kbps", warn=True)
    st = doc["subtitles"]["style"]
    chk("Altyazı güvenli alanda", subtitles.SUB_Y_RANGE[0] <= float(st.get("y_percent", 72)) <= subtitles.SUB_Y_RANGE[1],
        f"alt kenar %{st.get('y_percent')}")
    wm = (doc.get("frame") or {}).get("watermark") or {}
    if wm.get("enabled"):
        chk("Yapay zekâ etiketi (TikTok'ta açılacak)", bool(doc["publish"].get("ai_label_confirmed")),
            "Görünür işaret gizlendi → paylaşımda 'Yapay zekâ ile oluşturuldu' etiketi zorunlu", warn=True)
    hk = doc.get("hook", {})
    chk("İlk 2 saniyede hook", bool(hk.get("enabled") and hk.get("text") and float(hk.get("start", 0)) <= 0.5),
        hk.get("text") or "yok", warn=True)
    ok = all(c["status"] != "fail" for c in checks)
    return {"passed": ok, "checks": checks, "lufs": lufs, "true_peak": tp}


# ------------------------------------------------------------------ önizlemeler
def look_preview(pid: str, t: float, look: dict) -> dict:
    doc = store.load(pid)
    pdir = store.project_dir(pid)
    src = store.source_path(doc)
    a = doc["analysis"]
    pv = pdir / "work" / "preview"
    pv.mkdir(parents=True, exist_ok=True)
    for f in pv.glob("look_*.jpg"):
        f.unlink()
    w = 1080 if a["width"] >= a["height"] else int(1080 * a["width"] / a["height"] / 2) * 2
    w = max(w, 540)
    h = int(round(w * a["height"] / a["width"] / 2) * 2)
    key = f"{int(time.time() * 1000)}"
    before = pv / f"look_{key}_a.jpg"
    after = pv / f"look_{key}_b.jpg"
    base = f"scale={w}:{h}:flags=lanczos"
    dl = analysis.delogo_filter((doc.get("frame") or {}).get("watermark"))
    if dl:
        base = dl + "," + base
    analysis.extract_frame(src, t, before, vf=base, q=2)
    lf = looks.build_filters(look, w, h)
    analysis.extract_frame(src, t, after, vf=",".join([base, *lf]), q=2)
    return {"before": f"work/preview/{before.name}", "after": f"work/preview/{after.name}"}


def preview_clip(pid: str, t: float, seconds: float, progress: Callable[[float, str], None]) -> dict:
    """Seçili zamandan kısa, tam işlenmiş (kadraj+renk+altyazı+ses) önizleme klibi."""
    doc = store.load(pid)
    pdir = store.project_dir(pid)
    full = doc["analysis"]["duration"]
    t = max(0.0, min(t, full - 0.5))
    e = min(full, t + seconds)
    # yalnızca bu aralığı koru: geçici kesimlerle
    tmp = dict(doc)
    tmp["edit"] = {"cuts": [c for c in doc["edit"]["cuts"] if c.get("status") == "accepted"] +
                   ([{"start": 0, "end": t, "status": "accepted"}] if t > 0.05 else []) +
                   ([{"start": e, "end": full, "status": "accepted"}] if full - e > 0.05 else [])}
    tmp["outro"] = {**doc.get("outro", {}), "enabled": False}
    tmp["export"] = {**doc["export"], "quality": "hizli"}
    src = store.source_path(doc)
    rd = _prepare_workdir(pdir)
    keeps = keep_segments(full, tmp["edit"]["cuts"])
    tmap = TimeMap(keeps)
    oi = outro_info(tmp, tmap.duration)
    hook_backup = tmp.get("hook")
    if t > 0.5:
        tmp["hook"] = {**doc["hook"], "enabled": False}
    (rd / "overlay.ass").write_text(full_ass(tmp, tmap, oi), encoding="utf-8")
    tmp["hook"] = hook_backup
    args, idx = _inputs(tmp, pdir, src, with_logo=False)
    graph, T = build_graph(tmp, doc["analysis"].get("has_audio", False), idx, None)
    graph = graph.replace("print_format=json", "print_format=none")
    (rd / "graph_prev.txt").write_text(graph, encoding="utf-8")
    pv = pdir / "work" / "preview"
    pv.mkdir(parents=True, exist_ok=True)
    for f in pv.glob("clip_*.mp4"):
        f.unlink()
    name = f"clip_{int(time.time())}.mp4"
    cmd = [*[str(x) for x in args], "-filter_complex_script", "graph_prev.txt", "-map", "[vout]", "-map", "[aout]",
           "-t", f"{T:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-y", str(pv / name)]
    ff.run_progress(cmd, T, lambda r: progress(r, f"Önizleme hazırlanıyor… %{int(r * 100)}"), cwd=rd)
    return {"file": f"work/preview/{name}", "duration": T}


def audio_preview(pid: str, t: float, seconds: float, audio: dict) -> dict:
    doc = store.load(pid)
    doc["audio"] = {**doc["audio"], **audio}
    pdir = store.project_dir(pid)
    src = store.source_path(doc)
    full = doc["analysis"]["duration"]
    t = max(0.0, min(t, full - 1))
    e = min(full, t + seconds)
    pv = pdir / "work" / "preview"
    pv.mkdir(parents=True, exist_ok=True)
    for f in pv.glob("aud_*.m4a"):
        f.unlink()
    key = int(time.time() * 1000)
    orig = pv / f"aud_{key}_orijinal.m4a"
    proc = pv / f"aud_{key}_islenmis.m4a"
    ff.run(["-y", "-ss", f"{t:.3f}", "-t", f"{e - t:.3f}", "-i", src, "-vn", "-c:a", "aac", "-b:a", "192k", orig])
    tmp = dict(doc)
    tmp["edit"] = {"cuts": ([{"start": 0, "end": t, "status": "accepted"}] if t > 0.05 else []) +
                   ([{"start": e, "end": full, "status": "accepted"}] if full - e > 0.05 else [])}
    tmp["outro"] = {"enabled": False}
    args, idx = _inputs(tmp, pdir, src, with_logo=False)
    graph, T = build_graph(tmp, doc["analysis"].get("has_audio", False), idx, None, audio_only=True)
    graph = graph.replace("print_format=json", "print_format=none")
    ff.run([*args, "-filter_complex", graph, "-map", "[aout]", "-t", f"{T:.3f}", "-c:a", "aac", "-b:a", "192k",
            "-y", proc])
    return {"original": f"work/preview/{orig.name}", "processed": f"work/preview/{proc.name}"}
