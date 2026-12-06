import { useRef, useState } from "react";
import { api, fileUrl } from "../api";
import { useStudio } from "../state";
import Workspace from "../components/Workspace";
import { Card, Slider } from "../components/ui";
import { fmt } from "../util";

const KEYS: [string, string, number, number][] = [
  ["temperature", "Renk sıcaklığı", -100, 100], ["contrast", "Kontrast", -50, 50], ["brightness", "Parlaklık", -50, 50],
  ["saturation", "Doygunluk", -60, 40], ["sharpness", "Keskinlik", 0, 100], ["grain", "Film greni", 0, 100],
  ["vignette", "Vignette", 0, 100], ["vhs", "VHS efekti", 0, 100], ["analog", "Analog doku", 0, 100],
];

function Compare({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const mv = (e: React.MouseEvent | React.TouchEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    setPos(Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)));
  };
  return (
    <div className="compare" ref={ref} onMouseMove={(e) => e.buttons === 1 && mv(e)} onMouseDown={mv} onTouchMove={mv}>
      <img src={before} draggable={false} />
      <div className="after" style={{ width: `${pos}%` }}><img src={after} draggable={false} style={{ width: ref.current?.clientWidth }} /></div>
      <div className="handle" style={{ left: `${pos}%` }} />
      <span className="lbl" style={{ left: 8 }}>SONRA</span>
      <span className="lbl" style={{ right: 8 }}>ÖNCE</span>
    </div>
  );
}

export default function Look() {
  const { project: p, patch, health, time, toast, track, jobs } = useStudio();
  const [cmp, setCmp] = useState<{ before: string; after: string; t: number } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!p) return null;
  const L = p.look;
  const set = (o: any) => patch({ look: { ...o, preset: o.preset ?? (Object.keys(o).some((k) => KEYS.some(([kk]) => kk === k)) ? "ozel" : L.preset) } });
  const applyPreset = (k: string) => {
    const pr = health?.presets[k]; if (!pr) return;
    const o: any = { preset: k, intensity: 100 };
    for (const [key] of KEYS) o[key] = pr[key];
    patch({ look: o });
  };
  const compare = async () => {
    setBusy(true);
    try { const r = await api.lookPreview(p.id, time, L); setCmp({ before: fileUrl(p.id, r.before), after: fileUrl(p.id, r.after), t: time }); }
    catch (e: any) { toast(e.message, "err"); }
    setBusy(false);
  };
  const clipJob = jobs.find((j) => j.kind === "preview");
  const clip = async () => { try { track(await api.previewClip(p.id, time, 6)); } catch (e: any) { toast(e.message, "err"); } };
  return (
    <Workspace>
      {() => (
        <div className="ipad">
          <h3 style={{ color: "var(--cream)" }}>90'lar Görüntü Stüdyosu</h3>
          <Card title="Hazır profiller">
            <div className="presets">
              {Object.entries(health?.presets || {}).map(([k, v]: any) => (
                <button key={k} className={"preset" + (L.preset === k ? " on" : "")} onClick={() => { applyPreset(k); setCmp(null); }}>
                  <b>{v.label}</b><span>{v.desc}</span>
                </button>
              ))}
            </div>
            {L.preset === "ozel" && <div className="muted small" style={{ marginTop: 6 }}>Özel ayar kullanılıyor.</div>}
          </Card>
          <Card title="Öncesi / sonrası" right={<span className="muted small">{fmt(time)}</span>}>
            <div className="row wrap" style={{ marginBottom: 8 }}>
              <button className="btn pri" disabled={busy} onClick={compare}>{busy ? "Hazırlanıyor…" : "Bu karede karşılaştır"}</button>
              <button className="btn" disabled={clipJob?.status === "calisiyor"} onClick={clip}>{clipJob?.status === "calisiyor" ? `Klip… %${Math.round(clipJob.progress * 100)}` : "6 sn hareketli önizleme"}</button>
            </div>
            {cmp ? <Compare before={cmp.before} after={cmp.after} /> : <div className="muted small">Gerçek FFmpeg işlemiyle tam çözünürlükte kare üretilir; kaydırarak karşılaştırın.</div>}
            {clipJob?.status === "bitti" && clipJob.result?.file && (
              <video controls src={fileUrl(p.id, clipJob.result.file)} style={{ width: "100%", marginTop: 10, borderRadius: 8, background: "#000", maxHeight: 420 }} />
            )}
          </Card>
          <Card title="İnce ayar">
            <div className="col">
              <Slider label="Genel yoğunluk %" min={0} max={150} value={L.intensity} onChange={(v) => patch({ look: { intensity: v } })} />
              {KEYS.map(([k, label, mn, mx]) => <Slider key={k} label={label} min={mn} max={mx} value={L[k]} onChange={(v) => set({ [k]: v })} />)}
              <label className="check"><input type="checkbox" checked={L.date_stamp} onChange={(e) => patch({ look: { date_stamp: e.target.checked } })} />VHS tarih damgası</label>
              {L.date_stamp && <input value={L.date_text} onChange={(e) => patch({ look: { date_text: e.target.value } })} />}
              <div className="muted small">Efektler bilinçli olarak sınırlandırılmıştır: renk sıcaklığı parlaklığı koruyarak uygulanır, yüz tonları doğal kalır. Çift tıklama kaydırıcıyı sıfırlar.</div>
            </div>
          </Card>
        </div>
      )}
    </Workspace>
  );
}
