import { useRef, useState } from "react";
import { api, fileUrl } from "../api";
import { I } from "../icons";
import { useStudio } from "../state";
import Workspace from "../components/Workspace";
import { Card, Seg, Slider } from "../components/ui";
import { fmt } from "../util";

export default function Audio() {
  const { project: p, patch, health, time, toast, replace } = useStudio();
  const [ab, setAb] = useState<{ original: string; processed: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const musicIn = useRef<HTMLInputElement>(null);
  const ambIn = useRef<HTMLInputElement>(null);
  if (!p) return null;
  const au = p.audio;
  const set = (o: any) => { patch({ audio: o }); setAb(null); };
  const a = p.analysis;
  const doAb = async () => {
    setBusy(true);
    try { setAb(await api.audioPreview(p.id, time, au)); } catch (e: any) { toast(e.message, "err"); }
    setBusy(false);
  };
  const upload = async (kind: "music" | "ambience", f?: File) => {
    if (!f) return;
    try { replace(await api.uploadAudio(p.id, kind, f)); toast("Ses dosyası yüklendi"); } catch (e: any) { toast(e.message, "err"); }
  };
  return (
    <Workspace>
      {() => (
        <div className="ipad">
          <h3 style={{ color: "var(--cream)" }}>Ses Stüdyosu</h3>
          {a?.assessment && (
            <div className="row wrap">
              <span className={"chip " + (a.assessment.audio_grade === "İyi" ? "ok" : "warn")}>Kaynak: {a.assessment.audio_grade}</span>
              <span className="chip">{a.loudness?.lufs} LUFS</span>
              <span className="chip">tepe {a.loudness?.true_peak} dBTP</span>
              {a.hum?.detected && <span className="chip warn">{a.hum.freq} Hz uğultu → otomatik filtre</span>}
            </div>
          )}
          <Card title="Konuşma iyileştirme">
            <div className="col">
              <span className="small muted">Arka plan gürültüsü azaltma</span>
              <Seg value={au.denoise} onChange={(v) => set({ denoise: v })} options={[["kapali", "Kapalı"], ["hafif", "Hafif"], ["orta", "Orta"], ["guclu", "Güçlü"]]} />
              <label className="check"><input type="checkbox" checked={au.clarity} onChange={(e) => set({ clarity: e.target.checked })} />Konuşma netleştirme (boğukluk azaltma, anlaşılırlık, hafif de-esser)</label>
              <label className="check"><input type="checkbox" checked={au.leveling} onChange={(e) => set({ leveling: e.target.checked })} />Ses seviyelerini dengeleme (kısık/yüksek replikleri eşitler)</label>
              <label className="check"><input type="checkbox" checked={au.limiter} onChange={(e) => set({ limiter: e.target.checked })} />Ani ses patlamalarını önleme (kompresör + sınırlayıcı)</label>
              <label className="check"><input type="checkbox" checked={au.smooth_cuts} onChange={(e) => set({ smooth_cuts: e.target.checked })} />Kesim noktalarında yumuşak ses geçişi (tıkırtı önleme)</label>
              <label className="check"><input type="checkbox" checked={au.fades} onChange={(e) => set({ fades: e.target.checked })} />Başta/sonda yumuşak açılış-kapanış</label>
              <Slider label="Konuşma kazancı" min={-6} max={6} step={0.5} value={au.speech_gain_db} onChange={(v) => set({ speech_gain_db: v })} suffix=" dB" />
              <Slider label="Hedef seviye" min={-18} max={-10} step={0.5} value={au.target_lufs} onChange={(v) => set({ target_lufs: v })} suffix=" LUFS" />
              <div className="muted small">TikTok için önerilen −14 LUFS. İşlem doğal ses karakterini korur; robotik efekt uygulanmaz.</div>
            </div>
          </Card>
          <Card title="90'lar ortam sesi (isteğe bağlı)">
            <div className="col">
              <select value={au.ambience.type} onChange={(e) => set({ ambience: { type: e.target.value } })}>
                <option value="">Yok</option>
                {Object.entries(health?.ambience || {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                {au.ambience.custom_file && <option value="ozel">Kendi dosyam: {au.ambience.custom_file}</option>}
              </select>
              {au.ambience.type && au.ambience.type !== "ozel" && <audio controls src={`/api/ambience/${au.ambience.type}`} style={{ width: "100%", height: 34 }} />}
              <Slider label="Ortam seviyesi" min={1} max={100} value={au.ambience.volume} onChange={(v) => set({ ambience: { volume: v } })} />
              <div className="muted small">Stüdyoda sentezlenmiş, telifsiz sesler. Konuşmanın altında hafifçe kalır. Gerçek kayıt kullanmak için kendi (lisanslı/CC0) dosyanızı yükleyin.</div>
              <button className="btn sm" onClick={() => ambIn.current?.click()}>Kendi ortam sesimi yükle</button>
              <input ref={ambIn} type="file" accept="audio/*" hidden onChange={(e) => upload("ambience", e.target.files?.[0])} />
            </div>
          </Card>
          <Card title={<><I.music /> Müzik</>}>
            <div className="col">
              {au.music.file ? <div className="row"><span className="chip acc">{au.music.name || au.music.file}</span>
                <button className="btn sm ghost" onClick={() => set({ music: { file: "", name: "", licensed: false } })}>Kaldır</button></div>
                : <div className="muted small">Henüz müzik yok.</div>}
              <button className="btn sm" onClick={() => musicIn.current?.click()}>Müzik dosyası yükle</button>
              <input ref={musicIn} type="file" accept="audio/*" hidden onChange={(e) => upload("music", e.target.files?.[0])} />
              {au.music.file && (
                <>
                  <audio controls src={fileUrl(p.id, "assets/" + au.music.file)} style={{ width: "100%", height: 34 }} />
                  <Slider label="Müzik seviyesi" min={1} max={100} value={au.music.volume} onChange={(v) => set({ music: { volume: v } })} />
                  <label className="check"><input type="checkbox" checked={au.music.ducking} onChange={(e) => set({ music: { ducking: e.target.checked } })} />Konuşurken müziği otomatik kıs (ducking)</label>
                  <label className="check" style={{ color: au.music.licensed ? "var(--ok)" : "var(--warn)" }}>
                    <input type="checkbox" checked={au.music.licensed} onChange={(e) => set({ music: { licensed: e.target.checked } })} />
                    Bu müziği kullanma hakkım var (kendi eserim / lisanslı / telifsiz)
                  </label>
                  {!au.music.licensed && <div className="note warn small">Telif onayı verilmeden müzik dışa aktarılan videoya eklenmez.</div>}
                </>
              )}
            </div>
          </Card>
          <Card title="Öncesi / sonrası dinle (A/B)">
            <div className="muted small" style={{ marginBottom: 8 }}>Oynatma kafasının bulunduğu {fmt(time)} noktasından 10 saniyelik parça, gerçek FFmpeg işlemiyle hazırlanır.</div>
            <button className="btn pri" disabled={busy} onClick={doAb}>{busy ? "Hazırlanıyor…" : "A/B örneği oluştur"}</button>
            {ab && (
              <div className="col" style={{ marginTop: 10 }}>
                <span className="small muted">A — Orijinal</span>
                <audio controls src={fileUrl(p.id, ab.original)} style={{ width: "100%", height: 34 }} />
                <span className="small muted">B — İşlenmiş</span>
                <audio controls src={fileUrl(p.id, ab.processed)} style={{ width: "100%", height: 34 }} />
              </div>
            )}
          </Card>
        </div>
      )}
    </Workspace>
  );
}
