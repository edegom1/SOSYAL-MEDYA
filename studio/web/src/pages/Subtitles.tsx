import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { I } from "../icons";
import { useStudio } from "../state";
import Workspace from "../components/Workspace";
import { Card, Seg, Slider } from "../components/ui";
import { fmt } from "../util";
import type { Cue } from "../types";

export default function Subtitles() {
  const { project: p, patch, health, time, seek, jobs, track, toast, replace } = useStudio();
  const [model, setModel] = useState(health?.default_model || "medium");
  const listRef = useRef<HTMLDivElement>(null);
  const activeId = p?.subtitles.cues.find((c) => time >= c.start && time < c.end)?.id;
  useEffect(() => {
    const el = listRef.current?.querySelector(".cue.on") as HTMLElement | null;
    el?.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  if (!p) return null;
  const s = p.subtitles;
  const st = s.style;
  const running = jobs.find((j) => j.kind === "transcribe" && (j.status === "calisiyor" || j.status === "bekliyor"))
    || jobs.find((j) => j.kind === "pipeline" && (j.status === "calisiyor" || j.status === "bekliyor"));
  const setStyle = (o: any) => patch({ subtitles: { style: o } });
  const setCues = (cues: Cue[]) => patch({ subtitles: { cues } });
  const upd = (id: string, o: Partial<Cue>) => setCues(s.cues.map((c) => (c.id === id ? { ...c, ...o } : c)));
  const run = async () => { try { track(await api.transcribe(p.id, model)); } catch (e: any) { toast(e.message, "err"); } };
  const mode = async (m: string) => {
    if (m === "karaoke") { patch({ subtitles: { mode: m } }); if (s.mode === "word") replace(await api.rebuildCues(p.id, "karaoke")); return; }
    if (s.cues.length && !confirm("Altyazılar seçilen moda göre yeniden bölünecek; elle yaptığınız metin düzeltmeleri kaybolur. Devam edilsin mi?")) return;
    replace(await api.rebuildCues(p.id, m));
  };
  const addCue = () => {
    const c: Cue = { id: Math.random().toString(36).slice(2, 10), start: +time.toFixed(2), end: +(time + 2).toFixed(2), text: "Yeni altyazı" };
    setCues([...s.cues, c].sort((a, b) => a.start - b.start));
  };
  return (
    <Workspace>
      {() => (
        <div className="ipad">
          <h3 style={{ color: "var(--cream)" }}>Altyazı Stüdyosu</h3>
          <Card title="Otomatik Türkçe altyazı">
            {!health?.whisper && <div className="note warn">Konuşma tanıma modülü kurulu değil.</div>}
            <div className="col">
              <label className="f">Tanıma modeli (yerel, ücretsiz)
                <select value={model} onChange={(e) => setModel(e.target.value)}>
                  {Object.entries(health?.models || {}).map(([k, v]) => <option key={k} value={k}>{v}{health?.downloaded_models.includes(k) ? " ✓ indirildi" : ""}</option>)}
                </select>
              </label>
              <button className="btn pri" disabled={!!running || !health?.whisper} onClick={run}>
                <I.spark /> {running ? `Çalışıyor… %${Math.round(running.progress * 100)}` : p.transcript ? "Yeniden oluştur" : "Konuşmaları tanı ve altyazı oluştur"}
              </button>
              {p.transcript && <div className="muted small">{p.transcript.word_count} kelime · {p.transcript.words_per_minute} kelime/dk · model: {p.transcript.model}</div>}
            </div>
          </Card>
          <Card title="Görünüm" right={<label className="check"><input type="checkbox" checked={s.enabled} onChange={(e) => patch({ subtitles: { enabled: e.target.checked } })} />Altyazı açık</label>}>
            <div className="col">
              <Seg value={s.mode} onChange={mode} options={[["sentence", "Cümle bazlı"], ["word", "Kelime bazlı"], ["karaoke", "Cümle + aktif kelime"]]} />
              <div className="grid2">
                <label className="f">Yazı tipi<select value={st.font} onChange={(e) => setStyle({ font: e.target.value })}>{Object.entries(health?.fonts || {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label className="f">Arka plan<select value={st.background} onChange={(e) => setStyle({ background: e.target.value })}>
                  <option value="shadow">Kontur + gölge</option><option value="box">Yarı saydam kutu</option><option value="none">Yalnızca kontur</option></select></label>
                <label className="f">Yazı rengi<input type="color" value={st.color} onChange={(e) => setStyle({ color: e.target.value })} /></label>
                <label className="f">Vurgu (aktif kelime)<input type="color" value={st.highlight} onChange={(e) => setStyle({ highlight: e.target.value })} /></label>
                <label className="f">Kontur rengi<input type="color" value={st.outline_color} onChange={(e) => setStyle({ outline_color: e.target.value })} /></label>
                <label className="check" style={{ alignSelf: "end" }}><input type="checkbox" checked={st.uppercase} onChange={(e) => setStyle({ uppercase: e.target.checked })} />BÜYÜK HARF</label>
              </div>
              <Slider label="Boyut" min={40} max={96} value={st.size} onChange={(v) => setStyle({ size: v })} />
              <Slider label="Kontur" min={0} max={8} value={st.outline} onChange={(v) => setStyle({ outline: v })} />
              {st.background === "box" && <Slider label="Kutu opaklığı %" min={10} max={95} value={st.bg_opacity} onChange={(v) => setStyle({ bg_opacity: v })} />}
              <Slider label="Konum (alt kenar %)" min={40} max={77} value={st.y_percent} onChange={(v) => setStyle({ y_percent: v })} />
              <div className="muted small">Konum TikTok güvenli alanıyla sınırlıdır: sağdaki butonların ve alttaki açıklama alanının üstüne gelmez. Oynatıcıda "TikTok görünümü"nü açarak kontrol edin.</div>
            </div>
          </Card>
          <Card title={`Altyazılar (${s.cues.length})`} right={<div className="row">
            <button className="btn sm" onClick={addCue}><I.plus size={13} /> Ekle</button>
            <a className="btn sm" href={`/api/projects/${p.id}/subtitles.srt`}><I.download size={13} /> SRT</a></div>}>
            {!s.cues.length && <div className="muted small">Altyazı yok. Yukarıdan otomatik oluşturun.</div>}
            <div className="col" ref={listRef} style={{ gap: 2 }}>
              {s.cues.map((c) => (
                <div key={c.id} className={"cue" + (c.id === activeId ? " on" : "")}>
                  <div className="tm" onClick={() => seek(c.start + 0.01)}>
                    {fmt(c.start)}<br />{fmt(c.end)}
                    <div className="row" style={{ gap: 2, marginTop: 3 }}>
                      <button className="btn ghost sm" style={{ padding: "0 4px" }} title="Başlangıcı şimdiye al" onClick={(e) => { e.stopPropagation(); upd(c.id, { start: +time.toFixed(2) }); }}>⇤</button>
                      <button className="btn ghost sm" style={{ padding: "0 4px" }} title="Bitişi şimdiye al" onClick={(e) => { e.stopPropagation(); upd(c.id, { end: +time.toFixed(2) }); }}>⇥</button>
                    </div>
                  </div>
                  <textarea rows={2} value={c.text} onChange={(e) => upd(c.id, { text: e.target.value })} onFocus={() => seek(c.start + 0.01)} />
                  <button className="btn ghost sm" style={{ padding: 4 }} title="Sil" onClick={() => setCues(s.cues.filter((x) => x.id !== c.id))}><I.trash size={14} /></button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </Workspace>
  );
}
