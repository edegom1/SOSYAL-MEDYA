import { useEffect, useMemo, useRef, useState } from "react";
import { useStudio } from "../state";
import { I } from "../icons";
import { FONT_FAMILY, accentTokens, fmt, framePlan, keepSegments, outDuration, toOut, trUpper } from "../util";

const SAFE_L = 70, SAFE_R = 190;

function hexA(hex: string, a: number) {
  const h = (hex || "#000000").replace("#", "");
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function wrap(text: string, max: number) {
  const words = text.split(/\s+/).filter(Boolean);
  if (text.length <= max || words.length < 2) return [text];
  const n = Math.ceil(text.length / max);
  const target = Math.min(max, Math.ceil(text.length / n) + 4);
  const lines: string[] = []; let cur = "";
  for (const w of words) {
    if (cur && cur.length + 1 + w.length > target) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}
function cpl(font: string, size: number) {
  const f: Record<string, number> = { bebas: 0.42, anton: 0.5, oswald: 0.5, caveat: 0.45, playfair: 0.58, playfair_italic: 0.55 };
  return Math.max(8, Math.floor((1080 - SAFE_L - SAFE_R) / (size * (f[font] ?? 0.62))));
}

export default function Player({ showGuides = true }: { showGuides?: boolean }) {
  const { project: p, videoRef, time, setTime, outroPreview, setOutroPreview } = useStudio();
  const bgRef = useRef<HTMLVideoElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const [playing, setPlaying] = useState(false);
  const [skipCuts, setSkipCuts] = useState(true);
  const [guide, setGuide] = useState<"none" | "safe" | "tiktok">("safe");
  const [overlays, setOverlays] = useState(true);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1080));
    ro.observe(el);
    return () => ro.disconnect();
  }, [p?.id]);

  const keeps = useMemo(() => (p?.analysis ? keepSegments(p.analysis.duration, p.edit.cuts) : []), [p?.analysis, p?.edit.cuts]);
  const accepted = useMemo(() => (p?.edit.cuts || []).filter((c) => c.status === "accepted"), [p?.edit.cuts]);

  // rAF ile hassas zaman takibi + kesimleri atlama
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const v = videoRef.current;
      if (v) {
        if (skipCuts && !v.paused) {
          const c = accepted.find((c) => v.currentTime >= c.start && v.currentTime < c.end - 0.03);
          if (c) v.currentTime = c.end;
        }
        setTime(v.currentTime);
        const bg = bgRef.current;
        if (bg && Math.abs(bg.currentTime - v.currentTime) > 0.25) bg.currentTime = v.currentTime;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [accepted, skipCuts, setTime, videoRef]);

  if (!p || !p.source) return <div className="empty">Video yok</div>;
  const plan = framePlan(p);
  const a = p.analysis;
  const src = `/api/projects/${p.id}/source`;

  const toggle = () => {
    const v = videoRef.current; if (!v) return;
    setOutroPreview(false);
    if (v.paused) { v.play(); bgRef.current?.play(); } else { v.pause(); bgRef.current?.pause(); }
  };
  const step = (d: number) => { const v = videoRef.current; if (v) { v.pause(); v.currentTime = Math.max(0, v.currentTime + d); } };

  // video yerleşimi
  let vStyle: React.CSSProperties = { inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${plan.crop_x * 100}% 50%` };
  if (plan.mode === "blur" && a) {
    const fgW = 100 * plan.zoom;
    const h = (fgW / 100) * (1080 * a.height / a.width) / 1920 * 100;
    vStyle = h > 100
      ? { left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${plan.crop_x * 100}% 50%` }
      : { left: `${(100 - Math.min(fgW, 100)) / 2}%`, top: `${(100 - h) / 2}%`, width: `${Math.min(fgW, 100)}%`, height: `${h}%`, objectFit: "cover", objectPosition: `${plan.crop_x * 100}% 50%` };
  }

  // filigran gizleme yaması (önizleme yaklaşımı; dışa aktarmada gerçek delogo uygulanır)
  let wmBox: React.CSSProperties | null = null;
  const wm = p.frame.watermark;
  if (wm?.enabled && a) {
    let s: number, ox: number, oy: number;
    if (plan.mode === "blur") {
      const fgW = 1080 * plan.zoom;
      s = fgW / a.width;
      ox = fgW > 1080 ? -(fgW - 1080) * plan.crop_x : (1080 - fgW) / 2;
      oy = (1920 - a.height * s) / 2;
    } else {
      s = Math.max(1080 / a.width, 1920 / a.height);
      ox = (1080 - a.width * s) * plan.crop_x; oy = (1920 - a.height * s) / 2;
    }
    wmBox = { position: "absolute", left: ox + wm.x * s, top: oy + wm.y * s, width: wm.w * s, height: wm.h * s,
      backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", borderRadius: 8 };
  }

  // katmanlar (çıktı zamanında)
  const out = toOut(time, keeps);
  const inCut = out == null;
  const st = p.subtitles.style;
  const cue = p.subtitles.enabled ? p.subtitles.cues.find((c) => time >= c.start && time < c.end) : undefined;
  const hk = p.hook;
  const hookOn = hk.enabled && hk.text && out != null && out >= hk.start && out < hk.start + hk.duration && !outroPreview;
  const yBottom = 1920 * (Math.max(40, Math.min(77, st.y_percent)) / 100);
  const fam = FONT_FAMILY[st.font] || FONT_FAMILY.montserrat;
  const subText = cue ? (st.uppercase || st.font === "bebas" ? trUpper(cue.text) : cue.text) : "";
  const outroOn = p.outro?.enabled && (outroPreview || (p.outro.mode === "overlay" && out != null && out >= outDuration(keeps) - p.outro.duration));
  const bgCss: React.CSSProperties = st.background === "box"
    ? { background: hexA("#000000", st.bg_opacity / 100), padding: "6px 18px", borderRadius: 4, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }
    : {};
  const stroke = st.background === "box" ? "none" : `${Math.max(1, st.outline)}px ${st.outline_color}`;
  const shadow = st.background === "shadow" ? `0 ${4}px ${8}px rgba(0,0,0,.65)` : "none";

  let activeWord = -1;
  if (cue && p.subtitles.mode === "karaoke" && cue.words?.length) {
    activeWord = cue.words.findIndex((w, i) => time >= w.s && (i === cue.words!.length - 1 || time < cue.words![i + 1].s));
  }

  return (
    <div className="stage-in" style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div className="player">
        <div className="frame916" ref={boxRef} onClick={toggle}>
          {plan.mode === "blur" && <video ref={bgRef} className="bgv" src={src} muted playsInline preload="auto" />}
          <video ref={videoRef} src={src} playsInline preload="auto" style={vStyle}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); if (p.outro?.enabled && p.outro.mode === "extend") setOutroPreview(true); }} />
          <div className="ovl" style={{ transform: `scale(${scale})` }}>
            {wmBox && !outroPreview && <div style={wmBox} />}
            {outroOn && (
              <div style={{ position: "absolute", inset: 0, backdropFilter: "blur(14px) brightness(.8)", WebkitBackdropFilter: "blur(14px) brightness(.8)" }}>
                {p.outro.show_logo && <img src="/api/brand/logo" style={{ position: "absolute", left: 480 - 150, top: 640, width: 300 }} />}
                <div style={{ position: "absolute", left: SAFE_L, right: SAFE_R, top: p.outro.show_logo ? 1010 : 820, textAlign: "center" }}>
                  <div style={{ fontFamily: FONT_FAMILY.playfair, fontSize: 74, color: "#fff3e9", lineHeight: 1.15, textShadow: "0 3px 6px rgba(0,0,0,.6)", WebkitTextStroke: "2px #302010" }}>
                    {wrap(p.outro.question || "", 20).map((l, i) => <div key={i}>{l}</div>)}
                  </div>
                  <div style={{ fontFamily: FONT_FAMILY.montserrat_semi, fontSize: 46, color: "#fff", marginTop: 40, textShadow: "0 2px 4px #000" }}>{p.outro.cta}</div>
                  {p.outro.show_handle && <div style={{ fontFamily: FONT_FAMILY.montserrat, fontSize: 50, color: "#e0a458", marginTop: 26, textShadow: "0 2px 4px #000" }}>TAKİP ET&nbsp; {"@eskilerdenkimkaldi55"}</div>}
                </div>
              </div>
            )}
            {overlays && hookOn && (
              <div style={{ position: "absolute", left: SAFE_L, right: SAFE_R, top: 1920 * hk.y_percent / 100, transform: "translateY(-50%)", textAlign: "center",
                fontFamily: FONT_FAMILY[hk.font], fontSize: hk.size, lineHeight: 1.18, color: hk.color, letterSpacing: 1,
                animation: `hk-${hk.animation} .35s ease-out` }}>
                {(() => {
                  const toks = accentTokens(hk.font === "bebas" ? trUpper(hk.text) : hk.text);
                  const lines = wrap(toks.map((t) => t.w).join(" "), cpl(hk.font, hk.size));
                  let k = 0;
                  return lines.map((ln, i) => (
                    <div key={i}><span style={hk.background === "box" ? { background: "rgba(26,18,12,.72)", padding: "2px 22px", boxDecorationBreak: "clone" } : { WebkitTextStroke: "5px #000", paintOrder: "stroke", textShadow: "0 4px 10px rgba(0,0,0,.7)" }}>
                      {ln.split(" ").map((w, j) => { const t = toks[k++]; return <span key={j} style={{ color: t?.acc ? hk.accent : hk.color }}>{(j ? " " : "") + w}</span>; })}
                    </span></div>
                  ));
                })()}
              </div>
            )}
            {overlays && cue && !outroPreview && !inCut && (
              <div style={{ position: "absolute", left: SAFE_L, right: SAFE_R, bottom: 1920 - yBottom, textAlign: "center",
                fontFamily: fam, fontSize: st.size, lineHeight: 1.25, color: st.color }}>
                {wrap(subText, cpl(st.font, st.size)).map((ln, i, arr) => {
                  let base = arr.slice(0, i).reduce((s, l) => s + l.split(" ").length, 0);
                  return (
                    <div key={i}><span style={{ ...bgCss, WebkitTextStroke: stroke, paintOrder: "stroke", textShadow: shadow }}>
                      {ln.split(" ").map((w, j) => <span key={j} style={{ color: base + j === activeWord ? st.highlight : undefined }}>{(j ? " " : "") + w}</span>)}
                    </span></div>
                  );
                })}
              </div>
            )}
            {p.look.date_stamp && overlays && (
              <>
                <div style={{ position: "absolute", left: 80, top: 210, fontFamily: FONT_FAMILY.oswald, fontSize: 46, color: "#f0f0f0", textShadow: "2px 2px 2px #000" }}>▶ OYNAT</div>
                <div style={{ position: "absolute", right: 200, top: 210, fontFamily: FONT_FAMILY.oswald, fontSize: 46, color: "#f0f0f0", textShadow: "2px 2px 2px #000" }}>{p.look.date_text}</div>
              </>
            )}
            {showGuides && guide === "safe" && (<><div className="safe-t" /><div className="safe-r" /><div className="safe-b" /></>)}
            {showGuides && guide === "tiktok" && (
              <div className="tt-ui">
                <div className="tabsx">Takip edilenler &nbsp;&nbsp; <u>Sana Özel</u></div>
                <div className="rail">
                  <div className="avatar"><img src="/api/brand/logo" /></div>
                  <div><I.heart size={84} />12,4B</div>
                  <div><I.chat size={78} />356</div>
                  <div><I.share size={78} />1.204</div>
                </div>
                <div className="bottom"><b>@eskilerdenkimkaldi55</b><br />{(p.publish.description || "").split("\n")[0].slice(0, 80)}…<br /><span style={{ opacity: .85 }}>♫ orijinal ses</span></div>
                <div className="navx"><span>Ana Sayfa</span><span>Keşfet</span><span>＋</span><span>Gelen</span><span>Profil</span></div>
              </div>
            )}
            {inCut && !outroPreview && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(150,30,30,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, color: "#fff", fontWeight: 700 }}>
                KESİLECEK BÖLÜM
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="ctrl">
        <button className="iconbtn" title="Geri 1 kare" onClick={() => step(-1 / 24)}><I.back /></button>
        <button className="iconbtn pri" title="Oynat / Durdur (Boşluk)" onClick={toggle}>{playing ? <I.pause /> : <I.play />}</button>
        <button className="iconbtn" title="İleri 1 kare" onClick={() => step(1 / 24)}><I.fwd /></button>
        <span className="t">{fmt(time)} / {fmt(a?.duration)}{out != null && keeps.length > 1 ? <> · çıktı {fmt(out)}</> : null}</span>
        <label className="check small"><input type="checkbox" checked={skipCuts} onChange={(e) => setSkipCuts(e.target.checked)} />Kesimleri atla</label>
        <label className="check small"><input type="checkbox" checked={overlays} onChange={(e) => setOverlays(e.target.checked)} />Yazılar</label>
        {p.outro?.enabled && <button className={"btn sm" + (outroPreview ? " pri" : "")} onClick={() => setOutroPreview(!outroPreview)}>Kapanış kartı</button>}
        <div className="spacer" />
        {showGuides && (
          <div className="seg">
            <button className={guide === "none" ? "on" : ""} onClick={() => setGuide("none")}>Temiz</button>
            <button className={guide === "safe" ? "on" : ""} onClick={() => setGuide("safe")}>Güvenli alan</button>
            <button className={guide === "tiktok" ? "on" : ""} onClick={() => setGuide("tiktok")}>TikTok görünümü</button>
          </div>
        )}
      </div>
    </div>
  );
}
