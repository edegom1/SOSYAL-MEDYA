import { useEffect, useMemo, useRef, useState } from "react";
import { useStudio } from "../state";
import { fileUrl } from "../api";
import { fmt } from "../util";
import type { Cut } from "../types";

const RULER = 20, THUMB = 54, WAVE = 44, SPEECH = 14, CUES = 22, PAD = 4;
const H = RULER + THUMB + WAVE + SPEECH + CUES + PAD * 5;

type Props = { selected?: string | null; onSelect?: (id: string | null) => void; onRange?: (r: [number, number] | null) => void; range?: [number, number] | null };

export default function Timeline({ selected, onSelect, onRange, range }: Props) {
  const { project: p, time, seek } = useStudio();
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(800);
  const [zoom, setZoom] = useState(1);
  const [thumbs, setThumbs] = useState<HTMLImageElement[]>([]);
  const drag = useRef<{ x0: number; t0: number; moved: boolean } | null>(null);
  const a = p?.analysis;
  const dur = a?.duration || 1;
  const W = Math.max(width, width * zoom);

  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el); return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!p || !a?.thumbs) { setThumbs([]); return; }
    const imgs: HTMLImageElement[] = [];
    let loaded = 0;
    for (let i = 1; i <= a.thumbs.count; i++) {
      const im = new Image();
      im.src = fileUrl(p.id, `work/thumbs/${String(i).padStart(4, "0")}.jpg`);
      im.onload = () => { loaded++; if (loaded % 10 === 0 || loaded === a.thumbs.count) setThumbs([...imgs]); };
      imgs.push(im);
    }
    setThumbs(imgs);
  }, [p?.id, a?.thumbs?.count]);

  const words = useMemo(() => (p?.transcript?.segments || []).flatMap((s) => s.words), [p?.transcript]);
  const x = (t: number) => (t / dur) * W;

  useEffect(() => {
    const c = cv.current; if (!c || !p || !a) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px";
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    g.fillStyle = "#17181b"; g.fillRect(0, 0, W, H);
    // cetvel
    g.fillStyle = "#9a9ca3"; g.font = "10px system-ui"; g.strokeStyle = "#3b404a";
    const step = [0.5, 1, 2, 5, 10, 15, 30, 60].find((s) => (s / dur) * W > 60) || 60;
    for (let t = 0; t <= dur; t += step) {
      g.beginPath(); g.moveTo(x(t) + 0.5, 12); g.lineTo(x(t) + 0.5, RULER); g.stroke();
      g.fillText(fmt(t, step < 1), x(t) + 3, 11);
    }
    let y = RULER + PAD;
    // küçük resimler
    const iv = a.thumbs?.interval || 1;
    if (thumbs.length) {
      const tw = (iv / dur) * W;
      const ratio = a.width / a.height;
      const natW = THUMB * ratio;
      const stepN = Math.max(1, Math.ceil(natW / Math.max(tw, 1)));
      for (let i = 0; i < thumbs.length; i += stepN) {
        const im = thumbs[i];
        if (im.complete && im.naturalWidth) g.drawImage(im, x(i * iv), y, Math.min(natW, W - x(i * iv)), THUMB);
      }
    }
    y += THUMB + PAD;
    // dalga formu
    const peaks: number[] = a.peaks || [];
    g.fillStyle = "#4b6f8f";
    const mid = y + WAVE / 2;
    for (let px = 0; px < W; px++) {
      const i = Math.floor((px / W) * peaks.length);
      const v = peaks[i] || 0;
      g.fillRect(px, mid - (v * WAVE) / 2, 1, Math.max(1, v * WAVE));
    }
    // sessizlikler
    g.fillStyle = "rgba(255,255,255,.04)";
    for (const s of a.silences || []) g.fillRect(x(s.start), y, x(s.end) - x(s.start), WAVE);
    y += WAVE + PAD;
    // konuşma (kelimeler)
    g.fillStyle = "#5fbf7f";
    for (const w of words) g.fillRect(x(w.s), y + 3, Math.max(1, x(w.e) - x(w.s) - 1), SPEECH - 6);
    if (!words.length) { g.fillStyle = "#6c6f77"; g.fillText("konuşma: altyazı oluşturulunca görünür", 6, y + 11); }
    y += SPEECH + PAD;
    // altyazı blokları
    for (const c of p.subtitles.cues) {
      g.fillStyle = "rgba(224,164,88,.25)"; g.strokeStyle = "rgba(224,164,88,.7)";
      g.fillRect(x(c.start), y, x(c.end) - x(c.start) - 1, CUES); g.strokeRect(x(c.start) + .5, y + .5, x(c.end) - x(c.start) - 2, CUES - 1);
      g.save(); g.beginPath(); g.rect(x(c.start), y, x(c.end) - x(c.start) - 3, CUES); g.clip();
      g.fillStyle = "#f3e3c3"; g.font = "11px system-ui"; g.fillText(c.text, x(c.start) + 4, y + 15); g.restore();
    }
    // sahne geçişleri
    g.strokeStyle = "#6aa8e0"; g.setLineDash([3, 3]);
    for (const s of a.events?.scenes || []) { g.beginPath(); g.moveTo(x(s.t) + .5, RULER); g.lineTo(x(s.t) + .5, H); g.stroke(); }
    g.setLineDash([]);
    // kesimler
    for (const c of p.edit.cuts as Cut[]) {
      const x0 = x(c.start), w = x(c.end) - x0;
      if (c.status === "accepted") g.fillStyle = "rgba(229,103,94,.45)";
      else if (c.status === "pending") g.fillStyle = "rgba(230,180,80,.22)";
      else g.fillStyle = "rgba(120,120,120,.12)";
      g.fillRect(x0, RULER, w, H - RULER);
      if (c.status !== "rejected") {
        g.strokeStyle = c.status === "accepted" ? "#e5675e" : "#e6b450";
        if (c.status === "pending") {
          g.save(); g.beginPath(); g.rect(x0, RULER, w, H - RULER); g.clip();
          g.strokeStyle = "rgba(230,180,80,.35)";
          for (let k = -H; k < w; k += 8) { g.beginPath(); g.moveTo(x0 + k, H); g.lineTo(x0 + k + H, RULER); g.stroke(); }
          g.restore();
        }
      }
      if (c.id === selected) { g.strokeStyle = "#f2c27c"; g.lineWidth = 2; g.strokeRect(x0 + 1, RULER + 1, w - 2, H - RULER - 2); g.lineWidth = 1; }
    }
    // seçim aralığı
    if (range) {
      g.fillStyle = "rgba(106,168,224,.25)"; g.fillRect(x(range[0]), RULER, x(range[1]) - x(range[0]), H - RULER);
      g.strokeStyle = "#6aa8e0"; g.strokeRect(x(range[0]) + .5, RULER + .5, x(range[1]) - x(range[0]), H - RULER - 1);
    }
    // oynatma kafası
    g.fillStyle = "#f2c27c"; g.fillRect(x(time) - 1, 0, 2, H);
    g.beginPath(); g.moveTo(x(time) - 6, 0); g.lineTo(x(time) + 6, 0); g.lineTo(x(time), 9); g.fill();
  }, [p, a, W, thumbs, time, words, selected, range]);

  // oynatma kafasını görünür tut
  useEffect(() => {
    const el = wrap.current; if (!el || zoom <= 1) return;
    const px = x(time);
    if (px < el.scrollLeft || px > el.scrollLeft + el.clientWidth - 30) el.scrollLeft = px - el.clientWidth / 3;
  }, [time, zoom]);

  if (!p || !a) return null;
  const tAt = (e: React.MouseEvent) => {
    const r = cv.current!.getBoundingClientRect();
    return Math.max(0, Math.min(dur, ((e.clientX - r.left) / W) * dur));
  };
  const down = (e: React.MouseEvent) => { drag.current = { x0: e.clientX, t0: tAt(e), moved: false }; };
  const move = (e: React.MouseEvent) => {
    const d = drag.current; if (!d) return;
    if (Math.abs(e.clientX - d.x0) > 4) { d.moved = true; const t = tAt(e); onRange?.([Math.min(d.t0, t), Math.max(d.t0, t)]); }
  };
  const up = (e: React.MouseEvent) => {
    const d = drag.current; drag.current = null; if (!d) return;
    if (!d.moved) {
      const t = tAt(e);
      seek(t);
      onRange?.(null);
      const c = (p.edit.cuts as Cut[]).find((c) => t >= c.start && t <= c.end);
      onSelect?.(c ? c.id : null);
    }
  };

  return (
    <div className="timeline">
      <div className="tl-head">
        <b style={{ color: "var(--cream)" }}>Zaman çizelgesi</b>
        <span className="legend"><i style={{ background: "#5fbf7f" }} />konuşma</span>
        <span className="legend"><i style={{ background: "rgba(224,164,88,.6)" }} />altyazı</span>
        <span className="legend"><i style={{ background: "#e6b450" }} />öneri</span>
        <span className="legend"><i style={{ background: "#e5675e" }} />kesilecek</span>
        <span className="legend"><i style={{ background: "#6aa8e0" }} />sahne geçişi / seçim</span>
        <span className="muted small">· Tıkla: git · Sürükle: aralık seç</span>
        <div className="spacer" />
        <span className="small muted">Yakınlaştır</span>
        <input type="range" min={1} max={8} step={0.25} value={zoom} onChange={(e) => setZoom(+e.target.value)} style={{ width: 120 }} />
      </div>
      <div className="tl-scroll" ref={wrap}>
        <canvas ref={cv} onMouseDown={down} onMouseMove={move} onMouseUp={up} onMouseLeave={() => (drag.current = null)} />
      </div>
    </div>
  );
}
