"""Altyazı ipuçları oluşturma ve ASS/SRT üretimi (altyazı + hook + VHS damgası)."""
from __future__ import annotations

import re
import uuid

from . import config
from .textutil import tr_upper

# Yalnızca büyük harf çizen fontlar: küçük "i" noktasız "I" görünür; metin Türkçe kurala göre büyütülmeli
CAPS_ONLY_FONTS = {"bebas"}
from .timeline import TimeMap

# TikTok güvenli alan (1080x1920): sağdaki etkileşim butonları ve alttaki açıklama alanı
SAFE = {"left": 70, "right": 190, "top": 210, "bottom_limit": 1480}
SUB_Y_RANGE = (40, 77)   # altyazı alt kenarının izin verilen yüzde aralığı


def _cue(words: list[dict]) -> dict:
    text = " ".join(w["w"] for w in words)
    return {"id": uuid.uuid4().hex[:8], "start": words[0]["s"], "end": words[-1]["e"],
            "text": text, "words": [{"w": w["w"], "s": w["s"], "e": w["e"]} for w in words]}


def build_cues(transcript: dict | None, mode: str = "sentence") -> list[dict]:
    if not transcript:
        return []
    if mode == "word":
        max_chars, max_words, max_dur = 16, 3, 1.6
    else:
        max_chars, max_words, max_dur = 50, 14, 5.5
    cues: list[dict] = []
    for seg in transcript.get("segments", []):
        words = seg.get("words") or []
        if not words:
            continue
        # kelimelere düzeltilmiş noktalamayı geri yansıt: segment metnini kelime sayısı eşleşirse kullan
        fixed = seg.get("text", "").split()
        if len(fixed) == len(words):
            words = [{**w, "w": fx} for w, fx in zip(words, fixed)]
        cur: list[dict] = []
        for w in words:
            if cur:
                length = len(" ".join(x["w"] for x in cur)) + 1 + len(w["w"])
                gap = w["s"] - cur[-1]["e"]
                if length > max_chars or len(cur) >= max_words or w["e"] - cur[0]["s"] > max_dur or gap > 0.7:
                    cues.append(_cue(cur))
                    cur = []
            cur.append(w)
            last = w["w"]
            if last and last[-1] in ".?!…" and mode != "word":
                cues.append(_cue(cur))
                cur = []
            elif mode == "word" and last and last[-1] in ".?!…,":
                cues.append(_cue(cur))
                cur = []
            elif mode != "word" and last.endswith(",") and len(" ".join(x["w"] for x in cur)) > 22:
                cues.append(_cue(cur))
                cur = []
        if cur:
            cues.append(_cue(cur))
    # süreleri düzenle: okunabilirlik için en az 0.7 sn (kelime modunda 0.35), çakışma yok
    min_d = 0.35 if mode == "word" else 0.7
    for i, c in enumerate(cues):
        nxt = cues[i + 1]["start"] if i + 1 < len(cues) else c["end"] + 2
        end = max(c["end"] + 0.15, c["start"] + min_d)
        c["end"] = round(min(end, nxt - 0.02) if nxt > c["start"] + 0.1 else end, 3)
        c["start"] = round(c["start"], 3)
    return cues


# ------------------------------------------------------------------ yardımcılar
def ass_color(hex_color: str, alpha: int = 0) -> str:
    h = (hex_color or "#FFFFFF").lstrip("#")
    if len(h) != 6:
        h = "FFFFFF"
    r, g, b = h[0:2], h[2:4], h[4:6]
    return f"&H{alpha:02X}{b}{g}{r}".upper()


def ass_text(s: str) -> str:
    return s.replace("\\", "/").replace("{", "(").replace("}", ")").replace("\n", " ")


def wrap_lines(text: str, max_chars: int) -> list[str]:
    words = text.split()
    if len(text) <= max_chars or len(words) < 2:
        return [text]
    # dengeli iki satır (gerekirse daha fazla)
    lines, cur = [], ""
    target = max_chars
    n_lines = -(-len(text) // max_chars)
    target = min(max_chars, -(-len(text) // n_lines) + 4)
    for w in words:
        if cur and len(cur) + 1 + len(w) > target:
            lines.append(cur)
            cur = w
        else:
            cur = f"{cur} {w}".strip()
    if cur:
        lines.append(cur)
    return lines


def ts(t: float) -> str:
    t = max(0.0, t)
    cs = int(round(t * 100))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def _font(key: str) -> tuple[str, int]:
    f = config.FONTS.get(key, config.FONTS["montserrat"])
    return f[1], -1 if f[2] else 0


def chars_per_line(font: str, size: int, width: int = 1080 - SAFE["left"] - SAFE["right"]) -> int:
    factor = {"bebas": 0.42, "anton": 0.5, "oswald": 0.5, "caveat": 0.45, "playfair": 0.58,
              "playfair_italic": 0.55}.get(font, 0.62)
    return max(8, int(width / (size * factor)))


def accent_flags(raw: str) -> list[bool]:
    """'*' ile işaretli kelimelerin vurgu bayrakları (kelime sırasıyla)."""
    flags, on = [], False
    for tok in raw.split():
        start = tok.startswith("*")
        if start:
            on = True
        flags.append(on)
        if tok.endswith("*") and (len(tok) > 1 or not start):
            on = False
    return flags


def accent_lines(raw: str, lines: list[str], prim: str, acc: str) -> str:
    flags = accent_flags(raw)
    out, i = [], 0
    for ln in lines:
        parts = []
        for w in ln.split():
            t = ass_text(w)
            parts.append("{\\c" + acc + "}" + t + "{\\c" + prim + "}" if i < len(flags) and flags[i] else t)
            i += 1
        out.append(" ".join(parts))
    return r"\N".join(out)


def accent_markup(text: str, base: str, accent: str) -> str:
    """*kelime* ile işaretlenen kısımları vurgu rengine boyar."""
    def rep(m):
        return "{\\c" + accent + "}" + m.group(1) + "{\\c" + base + "}"
    return re.sub(r"\*([^*]+)\*", rep, text)


# ------------------------------------------------------------------ ASS üretimi
def build_ass(doc: dict, tmap: TimeMap, include_subs: bool = True, include_hook: bool = True,
              W: int = config.OUT_W, H: int = config.OUT_H) -> str:
    st = doc["subtitles"]["style"]
    font, bold = _font(st.get("font", "montserrat"))
    size = int(st.get("size", 64))
    prim = ass_color(st.get("color", "#FFFFFF"))
    outline_col = ass_color(st.get("outline_color", "#000000"))
    bg = st.get("background", "shadow")
    bg_alpha = int(255 * (1 - int(st.get("bg_opacity", 55)) / 100))
    y_pct = max(SUB_Y_RANGE[0], min(SUB_Y_RANGE[1], float(st.get("y_percent", 72))))
    margin_v = int(H * (1 - y_pct / 100))
    if bg == "box":
        border_style, outline, shadow = 3, 14, 0
        outline_col = ass_color("#000000", bg_alpha)
        back = ass_color("#000000", 255)
    elif bg == "none":
        border_style, outline, shadow = 1, int(st.get("outline", 4)), 0
        back = ass_color("#000000", 255)
    else:
        border_style, outline, shadow = 1, int(st.get("outline", 4)), 3
        back = ass_color("#000000", max(bg_alpha, 60))

    hk = doc.get("hook", {})
    hfont, hbold = _font(hk.get("font", "bebas"))
    hsize = int(hk.get("size", 104))
    hprim = ass_color(hk.get("color", "#FFFFFF"))
    hacc = ass_color(hk.get("accent", "#FFD54A"))
    if hk.get("background", "box") == "box":
        h_bs, h_out, h_sh, h_oc = 3, 22, 0, ass_color("#1A120C", 70)
    else:
        h_bs, h_out, h_sh, h_oc = 1, 6, 4, ass_color("#000000")

    lines = [
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "WrapStyle: 2",
        "ScaledBorderAndShadow: yes", "YCbCr Matrix: TV.709", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, "
        "Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, "
        "MarginL, MarginR, MarginV, Encoding",
        f"Style: Sub,{font},{size},{prim},{ass_color(st.get('highlight', '#FFD54A'))},{outline_col},{back},{bold},0,0,0,"
        f"100,100,0,0,{border_style},{outline},{shadow},2,{SAFE['left']},{SAFE['right']},{margin_v},1",
        f"Style: Hook,{hfont},{hsize},{hprim},{hacc},{h_oc},{ass_color('#000000', 120)},{hbold},0,0,0,"
        f"100,100,1,0,{h_bs},{h_out},{h_sh},5,{SAFE['left']},{SAFE['right']},0,1",
        f"Style: Stamp,{_font('oswald')[0]},46,&H00F0F0F0,&H00FFFFFF,&H00202020,&H80000000,0,0,0,0,"
        f"100,100,2,0,1,2,2,7,0,0,0,1",
        "", "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]

    if include_subs and doc["subtitles"].get("enabled", True):
        mode = doc["subtitles"].get("mode", "sentence")
        upper = bool(st.get("uppercase")) or st.get("font") in CAPS_ONLY_FONTS
        cpl = chars_per_line(st.get("font", "montserrat"), size)
        hl = ass_color(st.get("highlight", "#FFD54A"))
        for c in doc["subtitles"].get("cues", []):
            iv = tmap.interval(float(c["start"]), float(c["end"]))
            if not iv or not c.get("text", "").strip():
                continue
            text = c["text"].strip()
            if upper:
                text = tr_upper(text)
            if mode == "karaoke":
                lines += _karaoke_events(c, text, tmap, iv, cpl, prim, hl)
                continue
            body = r"\N".join(ass_text(x) for x in wrap_lines(text, cpl))
            lines.append(f"Dialogue: 1,{ts(iv[0])},{ts(iv[1])},Sub,,0,0,0,,{{\\fad(60,60)}}{body}")

    if include_hook and hk.get("enabled") and hk.get("text", "").strip():
        lines += _hook_events(hk, hprim, hacc, tmap.duration, W, H)

    look = doc.get("look", {})
    if look.get("date_stamp"):
        txt = ass_text(look.get("date_text") or "12 OCA 1995")
        end = ts(tmap.duration)
        lines.append(f"Dialogue: 2,{ts(0)},{end},Stamp,,0,0,0,,{{\\pos(80,{SAFE['top']})}}▶ OYNAT")
        lines.append(f"Dialogue: 2,{ts(0)},{end},Stamp,,0,0,0,,{{\\an9\\pos({W - SAFE['right'] - 10},{SAFE['top']})}}{txt}")
    return "\n".join(lines) + "\n"


def _karaoke_events(c, text, tmap, iv, cpl, prim, hl) -> list[str]:
    words = c.get("words") or []
    toks = text.split()
    if len(words) != len(toks):
        # metin elle düzenlenmiş: süreyi harf sayısına göre dağıt
        total = sum(len(t) for t in toks) or 1
        t0, dur = float(c["start"]), float(c["end"]) - float(c["start"])
        words, acc = [], 0
        for t in toks:
            s = t0 + dur * acc / total
            acc += len(t)
            words.append({"s": s, "e": t0 + dur * acc / total})
    out = []
    lines = wrap_lines(text, cpl)
    # her kelime için satır kırılımı korunarak tam metin; aktif kelime vurgulu
    breaks, n = set(), 0
    for ln in lines[:-1]:
        n += len(ln.split())
        breaks.add(n)
    for i, w in enumerate(words):
        a = tmap.to_out(float(w["s"]), snap="forward")
        b_src = float(words[i + 1]["s"]) if i + 1 < len(words) else float(c["end"])
        b = tmap.to_out(b_src, snap="backward")
        if a is None or b is None:
            continue
        a, b = max(a, iv[0]), min(b, iv[1])
        if b - a < 0.02:
            continue
        parts = []
        for j, tok in enumerate(toks):
            if j in breaks:
                parts.append(r"\N")
            elif j:
                parts.append(" ")
            t = ass_text(tok)
            parts.append("{\\c" + hl + "}" + t + "{\\c" + prim + "}" if j == i else t)
        out.append(f"Dialogue: 1,{ts(a)},{ts(b)},Sub,,0,0,0,,{''.join(parts)}")
    return out


def _hook_events(hk: dict, prim: str, acc: str, total: float, W: int, H: int) -> list[str]:
    start = max(0.0, float(hk.get("start", 0)))
    end = min(total, start + max(0.5, float(hk.get("duration", 2.6))))
    x = (SAFE["left"] + W - SAFE["right"]) // 2
    y = int(H * max(12, min(70, float(hk.get("y_percent", 24)))) / 100)
    cpl = chars_per_line(hk.get("font", "bebas"), int(hk.get("size", 104)))
    raw = hk["text"].strip()
    if hk.get("font", "bebas") in CAPS_ONLY_FONTS:
        raw = tr_upper(raw)
    lines = wrap_lines(raw.replace("*", ""), cpl)
    body = accent_lines(raw, lines, prim, acc)
    anim = hk.get("animation", "pop")
    dur_ms = int((end - start) * 1000)
    if anim == "fade":
        tag = f"\\an5\\pos({x},{y})\\fad(300,350)"
    elif anim == "slide":
        tag = f"\\an5\\move({x},{y + 140},{x},{y},0,380)\\fad(200,350)"
    elif anim == "zoom":
        tag = f"\\an5\\pos({x},{y})\\fad(250,350)\\t(0,{dur_ms},\\fscx110\\fscy110)"
    elif anim == "typewriter":
        return _typewriter(raw, lines, prim, acc, start, end, x, y)
    else:  # pop
        tag = (f"\\an5\\pos({x},{y})\\fad(120,350)\\fscx65\\fscy65"
               f"\\t(0,170,\\fscx110\\fscy110)\\t(170,300,\\fscx100\\fscy100)")
    return [f"Dialogue: 3,{ts(start)},{ts(end)},Hook,,0,0,0,,{{{tag}}}{body}"]


def _typewriter(raw, lines, prim, acc, start, end, x, y) -> list[str]:
    flags = accent_flags(raw)
    words = [w for ln in lines for w in ln.split()]
    n = sum(len(w) for w in words) + max(0, len(words) - 1)
    reveal = min(1.2, (end - start) * 0.55)
    steps = max(1, min(n, 24))
    out = []
    for k in range(1, steps + 1):
        upto = round(n * k / steps)
        a = start + reveal * (k - 1) / steps
        b = start + reveal * k / steps if k < steps else end
        # görünmeyen kısım saydam: satır düzeni sabit kalır
        shown, count, wi = [], 0, 0
        for ln in lines:
            parts = []
            for j, w in enumerate(ln.split()):
                vis = w[: max(0, min(len(w), upto - count))]
                hid = w[len(vis):]
                count += len(w) + 1
                col = acc if wi < len(flags) and flags[wi] else prim
                wi += 1
                piece = "{\\c" + col + "}" + ass_text(vis)
                if hid:
                    piece += "{\\alpha&HFF&}" + ass_text(hid) + "{\\alpha&H00&}"
                parts.append(piece)
            shown.append(" ".join(parts))
        body = r"\N".join(shown)
        fade = "\\fad(0,350)" if k == steps else ""
        out.append(f"Dialogue: 3,{ts(a)},{ts(b)},Hook,,0,0,0,,{{\\an5\\pos({x},{y}){fade}}}{body}")
    return out


def to_srt(doc: dict, tmap: TimeMap) -> str:
    def stc(t):
        ms = int(round(t * 1000))
        h, ms = divmod(ms, 3600000)
        m, ms = divmod(ms, 60000)
        s, ms = divmod(ms, 1000)
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
    out, n = [], 0
    for c in doc["subtitles"].get("cues", []):
        iv = tmap.interval(float(c["start"]), float(c["end"]))
        if not iv or not c.get("text", "").strip():
            continue
        n += 1
        out.append(f"{n}\n{stc(iv[0])} --> {stc(iv[1])}\n{c['text'].strip()}\n")
    return "\n".join(out)
