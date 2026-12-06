import { useRef, useState } from "react";
import { uploadProject } from "../api";
import { I } from "../icons";
import { useStudio } from "../state";

export default function NewProject({ go }: { go: (page: string) => void }) {
  const { open, health, toast } = useStudio();
  const [name, setName] = useState("1990'larda Kış Akşamı – Ailecek Yemek");
  const [model, setModel] = useState(health?.default_model || "medium");
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [prog, setProg] = useState<number | null>(null);
  const inp = useRef<HTMLInputElement>(null);
  const pick = (f?: File | null) => {
    if (!f) return;
    if (!/\.(mp4|mov|webm)$/i.test(f.name)) { toast("Desteklenen formatlar: MP4, MOV, WEBM", "err"); return; }
    setFile(f);
  };
  const start = async () => {
    if (!file) return;
    setProg(0);
    try {
      const p = await uploadProject(name, file, model, setProg);
      await open(p.id);
      go("edit");
      toast("Video yüklendi; analiz ve altyazı otomatik başladı");
    } catch (e: any) { toast("Yükleme başarısız: " + e.message, "err"); setProg(null); }
  };
  return (
    <div className="page" style={{ maxWidth: 860 }}>
      <h1>Yeni Proje</h1>
      <div className="lead">Gemini'den aldığınız tek parça videoyu yükleyin. Stüdyo videoyu analiz eder, konuşmaları Türkçe yazıya döker ve yönetmen önerilerini hazırlar. Orijinal dosyanız asla değiştirilmez.</div>
      <div className="col" style={{ gap: 14 }}>
        <label className="f">Proje adı<input value={name} onChange={(e) => setName(e.target.value)} style={{ fontSize: 15 }} /></label>
        <div className={"drop" + (over ? " over" : "")} onClick={() => inp.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files?.[0]); }}>
          <I.film size={40} />
          <h2>{file ? file.name : "Videoyu buraya sürükleyin ya da tıklayın"}</h2>
          <div className="muted">{file ? `${(file.size / 1048576).toFixed(1)} MB` : "MP4 · MOV · WEBM — tek parça, hazır video"}</div>
          <input ref={inp} type="file" accept=".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <label className="f" style={{ maxWidth: 420 }}>Altyazı için konuşma tanıma modeli
          <select value={model} onChange={(e) => setModel(e.target.value)}>
            {Object.entries(health?.models || {}).map(([k, v]) => <option key={k} value={k}>{v}{health?.downloaded_models.includes(k) ? " ✓" : ""}</option>)}
          </select>
        </label>
        {prog != null ? (
          <div className="col"><div className="progress"><i style={{ width: `${prog * 100}%` }} /></div><span className="muted small">Yükleniyor… %{Math.round(prog * 100)}</span></div>
        ) : (
          <button className="btn pri big" style={{ alignSelf: "flex-start" }} disabled={!file || !name.trim()} onClick={start}><I.spark /> Yükle ve analiz et</button>
        )}
        <div className="card small muted" style={{ lineHeight: 1.6 }}>
          Otomatik olarak yapılanlar: teknik analiz (süre, çözünürlük, FPS, ses seviyesi, gürültü), sahne değişimleri, sessizlikler, Gemini işareti tespiti, kapak adayı kareler, Türkçe konuşma tanıma, yönetmen değerlendirmesi, hook ve kapanış sorusu önerileri, TikTok açıklaması ve hashtag'ler. Hiçbir düzenleme siz onaylamadan uygulanmaz.
        </div>
      </div>
    </div>
  );
}
