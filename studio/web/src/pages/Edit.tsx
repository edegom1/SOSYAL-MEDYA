import { useMemo, useState } from "react";
import { api } from "../api";
import { I } from "../icons";
import { useStudio } from "../state";
import type { Cut } from "../types";
import Workspace from "../components/Workspace";
import { Card, Seg, Slider, Tabs } from "../components/ui";
import { fmt, keepSegments, outDuration } from "../util";

type Tab = "analiz" | "yonetmen" | "kesim" | "hook" | "kadraj" | "kapanis";

export default function Edit() {
  const [tab, setTab] = useState<Tab>("yonetmen");
  return (
    <Workspace>
      {(ws) => (
        <>
          <Tabs value={tab} onChange={setTab} tabs={[["analiz", "Analiz"], ["yonetmen", "Yönetmen"], ["kesim", "Kurgu"], ["hook", "Hook"], ["kadraj", "Kadraj"], ["kapanis", "Kapanış"]]} />
          <div className="ipad">
            {tab === "analiz" && <Analysis />}
            {tab === "yonetmen" && <Director goCuts={() => setTab("kesim")} />}
            {tab === "kesim" && <Cuts ws={ws} />}
            {tab === "hook" && <Hook />}
            {tab === "kadraj" && <><Frame /><Watermark /></>}
            {tab === "kapanis" && <Outro />}
          </div>
        </>
      )}
    </Workspace>
  );
}

function M({ k, v }: { k: string; v: any }) {
  return <div className="metric"><span>{k}</span><b>{v ?? "–"}</b></div>;
}

export function Analysis() {
  const { project: p, seek, track, toast } = useStudio();
  if (!p) return null;
  const a = p.analysis;
  if (!a) return <div className="note">Analiz sürüyor… Üst çubukta ilerlemeyi görebilirsiniz.</div>;
  const as = a.assessment;
  const tr = p.transcript;
  return (
    <>
      <Card title="Video bilgileri" right={<button className="btn sm ghost" onClick={async () => { try { track(await api.analyze(p.id)); } catch (e: any) { toast(e.message, "err"); } }}>Yeniden analiz</button>}>
        <div className="metrics">
          <M k="Süre" v={`${a.duration.toFixed(2)} sn`} />
          <M k="Çözünürlük" v={`${a.width}×${a.height}`} />
          <M k="FPS" v={a.fps} />
          <M k="En-boy oranı" v={`${a.aspect} (${a.orientation})`} />
          <M k="Görüntü formatı" v={`${(a.video_codec || "").toUpperCase()} · ${a.pix_fmt}`} />
          <M k="Kapsayıcı / bit hızı" v={`${a.container?.split(" ")[0]} · ${a.bitrate_kbps} kbps`} />
        </div>
        <div className="note" style={{ marginTop: 10 }}>{as.video_quality}</div>
        {as.video_notes.map((n: string, i: number) => <div key={i} className="note warn" style={{ marginTop: 6 }}>{n}</div>)}
      </Card>
      <Card title="Ses" right={<span className={"chip " + (as.audio_grade === "İyi" ? "ok" : as.audio_grade === "Orta" ? "warn" : "err")}>Ses kalitesi: {as.audio_grade} ({as.audio_score})</span>}>
        <div className="metrics">
          <M k="Ses seviyesi (LUFS)" v={a.loudness?.lufs} />
          <M k="Tepe (dBTP)" v={a.loudness?.true_peak} />
          <M k="Gürültü tabanı" v={a.astats?.noise_floor_db != null ? `${Math.round(a.astats.noise_floor_db)} dB` : "–"} />
          <M k="Ses formatı" v={a.has_audio ? `${(a.audio_codec || "").toUpperCase()} ${a.sample_rate / 1000} kHz ${a.channels}ch` : "Ses yok"} />
          <M k="Konuşma yoğunluğu" v={tr ? `${tr.words_per_minute} kelime/dk` : `%${Math.round(as.speech_ratio * 100)} konuşma`} />
          <M k="Konuşma süresi" v={tr ? `${tr.speech_seconds} sn / %${Math.round(tr.speech_seconds / a.duration * 100)}` : `%${Math.round(as.speech_ratio * 100)}`} />
        </div>
        {as.audio_notes.length ? as.audio_notes.map((n: string, i: number) => <div key={i} className="note warn" style={{ marginTop: 6 }}>{n}</div>)
          : <div className="note ok" style={{ marginTop: 8 }}>Ses temiz ve dengeli görünüyor.</div>}
      </Card>
      <Card title={`Sahne değişimleri (${a.events.scenes.length})`}>
        <div className="metrics" style={{ marginBottom: 8 }}>
          <M k="Ortalama plan süresi" v={`${as.avg_shot_length} sn`} />
          <M k="Ortalama hareket" v={as.avg_motion} />
        </div>
        <div className="row wrap">
          {a.events.scenes.length ? a.events.scenes.map((s: any) => <span key={s.t} className="chip click" onClick={() => seek(s.t)}>{fmt(s.t)}</span>)
            : <span className="muted small">Sahne kesmesi yok — tek plan çekim.</span>}
        </div>
        {(a.events.freezes.length > 0 || a.events.black.length > 0) && <div className="note warn" style={{ marginTop: 8 }}>
          {a.events.freezes.length} donmuş görüntü, {a.events.black.length} siyah kare bölümü.</div>}
      </Card>
    </>
  );
}

function Director({ goCuts }: { goCuts: () => void }) {
  const { project: p, seek, replace, toast } = useStudio();
  if (!p) return null;
  const d = p.director;
  const pending = p.edit.cuts.filter((c) => c.status === "pending").length;
  if (!d) return <div className="note">Yönetmen raporu analiz bitince hazırlanır.</div>;
  return (
    <>
      <Card title={<><I.film /> Yönetmen değerlendirmesi</>} right={<button className="btn sm ghost" onClick={async () => { replace(await api.director(p.id)); toast("Öneriler yenilendi"); }}>Yenile</button>}>
        <div className="row wrap" style={{ marginBottom: 12 }}>
          {Object.entries(d.themes).map(([k, v]) => <span key={k} className="chip acc" title={v.hits.join(", ")}>{v.label}</span>)}
        </div>
        {!p.transcript && <div className="note warn" style={{ marginBottom: 10 }}>Konuşma tanıma henüz yapılmadı; replik bazlı öneriler için Altyazı Stüdyosu'ndan altyazı oluşturun.</div>}
        <div className="col" style={{ gap: 12 }}>
          {d.items.map((it, i) => (
            <div key={i} className={"dir " + it.level}>
              <div className="q">{it.question}</div>
              <div className="v" style={{ cursor: it.t != null ? "pointer" : undefined }} onClick={() => it.t != null && seek(it.t)}>{it.verdict}</div>
              <div className="d">{it.detail}</div>
            </div>
          ))}
        </div>
      </Card>
      {pending > 0 && <button className="btn pri" onClick={goCuts}><I.cut /> {pending} kurgu önerisini incele</button>}
      <div className="note small">İlke: Konuşmalar asla kesilmez, cümle başı ve sonu korunur, karakter tepkileri bozulmaz. Hiçbir öneri siz onaylamadan uygulanmaz.</div>
    </>
  );
}

function Cuts({ ws }: { ws: { selected: string | null; setSelected: (s: string | null) => void; range: [number, number] | null; setRange: (r: [number, number] | null) => void } }) {
  const { project: p, patch, seek, time, videoRef } = useStudio();
  const [inP, setIn] = useState<number | null>(null);
  const words = useMemo(() => (p?.transcript?.segments || []).flatMap((s) => s.words), [p?.transcript]);
  if (!p || !p.analysis) return null;
  const cuts = p.edit.cuts;
  const setCuts = (c: Cut[]) => patch({ edit: { cuts: c } });
  const setStatus = (id: string, status: Cut["status"]) => setCuts(cuts.map((c) => (c.id === id ? { ...c, status } : c)));
  const keeps = keepSegments(p.analysis.duration, cuts);
  const outD = outDuration(keeps);
  const r = ws.range ?? (inP != null && time > inP ? [inP, time] as [number, number] : null);
  const speechHit = r ? words.filter((w) => w.s < r[1] && w.e > r[0]) : [];
  const addManual = () => {
    if (!r) return;
    const c: Cut = { id: Math.random().toString(36).slice(2, 10), start: +r[0].toFixed(2), end: +r[1].toFixed(2), kind: "manuel",
      reason: "Manuel kesim", detail: speechHit.length ? `Uyarı: ${speechHit.length} kelimelik konuşmayı kesiyor.` : "", status: "accepted", origin: "manual" };
    setCuts([...cuts, c].sort((a, b) => a.start - b.start));
    ws.setRange(null); setIn(null);
  };
  const preview = (c: Cut) => { seek(Math.max(0, c.start - 1.5)); setTimeout(() => videoRef.current?.play(), 120); };
  return (
    <>
      <Card title="Süre özeti">
        <div className="metrics">
          <div className="metric"><span>Orijinal</span><b>{fmt(p.analysis.duration)}</b></div>
          <div className="metric"><span>Kesimlerden sonra</span><b style={{ color: "var(--accent2)" }}>{fmt(outD)} <small className="muted">(−{(p.analysis.duration - outD).toFixed(1)} sn)</small></b></div>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn sm ok" onClick={() => setCuts(cuts.map((c) => (c.status === "pending" ? { ...c, status: "accepted" } : c)))}><I.check size={14} /> Bekleyenleri kabul et</button>
          <button className="btn sm" onClick={() => setCuts(cuts.map((c) => (c.origin === "auto" ? { ...c, status: "pending" } : c)))}>Kararları sıfırla</button>
        </div>
      </Card>
      <Card title={`Kurgu önerileri ve kesimler (${cuts.length})`}>
        {!cuts.length && <div className="muted small">Kesim önerisi yok. Video zaten akıcı görünüyor.</div>}
        <div className="col">
          {cuts.map((c) => (
            <div key={c.id} className={`sugg ${c.status} ${ws.selected === c.id ? "sel" : ""}`} onClick={() => ws.setSelected(c.id)}>
              <div className="h">
                <b>{c.reason}</b>
                {c.origin === "auto" && c.confidence && <span className={"chip " + (c.confidence === "yüksek" ? "ok" : c.confidence === "düşük" ? "warn" : "")}>güven: {c.confidence}</span>}
                {c.origin === "manual" && <span className="chip acc">manuel</span>}
                <span className="spacer" />
                <span className="chip click" onClick={(e) => { e.stopPropagation(); seek(c.start); }}>{fmt(c.start)}–{fmt(c.end)}</span>
              </div>
              {c.detail && <p>{c.detail}</p>}
              <div className="row">
                <button className="btn sm" onClick={(e) => { e.stopPropagation(); preview(c); }}><I.play size={12} /> Önizle</button>
                <span className="spacer" />
                {c.origin === "auto" ? (
                  <>
                    <button className={"btn sm " + (c.status === "accepted" ? "pri" : "ok")} onClick={(e) => { e.stopPropagation(); setStatus(c.id, c.status === "accepted" ? "pending" : "accepted"); }}><I.check size={13} />{c.status === "accepted" ? "Kabul edildi" : "Kabul"}</button>
                    <button className={"btn sm " + (c.status === "rejected" ? "" : "no")} onClick={(e) => { e.stopPropagation(); setStatus(c.id, c.status === "rejected" ? "pending" : "rejected"); }}><I.x size={13} />{c.status === "rejected" ? "Reddedildi" : "Reddet"}</button>
                  </>
                ) : (
                  <button className="btn sm no" onClick={(e) => { e.stopPropagation(); setCuts(cuts.filter((x) => x.id !== c.id)); }}><I.trash size={13} /> Sil</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Manuel kesim">
        <div className="muted small" style={{ marginBottom: 8 }}>Zaman çizelgesinde sürükleyerek aralık seçin ya da giriş/çıkış noktası belirleyin.</div>
        <div className="row wrap">
          <button className="btn sm" onClick={() => { setIn(time); ws.setRange(null); }}>Giriş = {inP != null ? fmt(inP) : "şimdi"}</button>
          <button className="btn sm" disabled={inP == null || time <= inP} onClick={() => { ws.setRange([inP!, time]); }}>Çıkış = {fmt(time)}</button>
          {r && <span className="chip">{fmt(r[0])} – {fmt(r[1])} ({(r[1] - r[0]).toFixed(2)} sn)</span>}
        </div>
        {r && speechHit.length > 0 && <div className="note warn" style={{ marginTop: 8 }}>Dikkat: bu aralık konuşmayı kesiyor (“{speechHit.map((w) => w.w).join(" ").slice(0, 60)}”). Cümleler bölünebilir.</div>}
        <button className="btn pri" style={{ marginTop: 10 }} disabled={!r} onClick={addManual}><I.cut /> Aralığı kes</button>
      </Card>
    </>
  );
}

function Hook() {
  const { project: p, patch, health, seek } = useStudio();
  if (!p) return null;
  const h = p.hook;
  const set = (o: any) => patch({ hook: o });
  return (
    <>
      <Card title="Hook önerileri (ilk 2 saniye)">
        <div className="muted small" style={{ marginBottom: 8 }}>Videoda geçen sözcük ve temalara göre üretildi; olmayan bir olay anlatmaz.</div>
        <div className="hookgrid">
          {(h.suggestions || []).map((s: any) => (
            <button key={s.text} className={"hookopt" + (h.text === s.text ? " on" : "")} onClick={() => { set({ text: s.text }); seek(0); }}>
              {s.text.replace(/\*/g, "")}<small>{s.why}</small>
            </button>
          ))}
        </div>
      </Card>
      <Card title="Hook metni" right={<label className="check"><input type="checkbox" checked={h.enabled} onChange={(e) => set({ enabled: e.target.checked })} />Göster</label>}>
        <textarea rows={2} value={h.text} onChange={(e) => set({ text: e.target.value })} />
        <div className="muted small" style={{ margin: "4px 0 10px" }}>Vurgulamak istediğiniz kelimeleri *yıldız* içine alın.</div>
        <div className="grid2">
          <label className="f">Yazı tipi<select value={h.font} onChange={(e) => set({ font: e.target.value })}>{Object.entries(health?.fonts || {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="f">Arka plan<select value={h.background} onChange={(e) => set({ background: e.target.value })}><option value="box">Koyu kutu</option><option value="outline">Kontur + gölge</option></select></label>
          <label className="f">Yazı rengi<input type="color" value={h.color} onChange={(e) => set({ color: e.target.value })} /></label>
          <label className="f">Vurgu rengi<input type="color" value={h.accent} onChange={(e) => set({ accent: e.target.value })} /></label>
        </div>
        <div className="col" style={{ marginTop: 10 }}>
          <Slider label="Yazı boyutu" min={60} max={160} value={h.size} onChange={(v) => set({ size: v })} />
          <Slider label="Dikey konum %" min={12} max={60} value={h.y_percent} onChange={(v) => set({ y_percent: v })} />
          <Slider label="Başlangıç (sn)" min={0} max={3} step={0.1} value={h.start} onChange={(v) => set({ start: v })} />
          <Slider label="Süre (sn)" min={1} max={6} step={0.1} value={h.duration} onChange={(v) => set({ duration: v })} />
        </div>
        <div style={{ marginTop: 10 }} className="col">
          <span className="small muted">Animasyon</span>
          <Seg value={h.animation} onChange={(v) => { set({ animation: v }); seek(0); }} options={[["pop", "Pop"], ["fade", "Belirme"], ["slide", "Kayma"], ["zoom", "Yakınlaşma"], ["typewriter", "Daktilo"]]} />
        </div>
      </Card>
    </>
  );
}

function Watermark() {
  const { project: p, patch, replace, toast } = useStudio();
  if (!p || !p.analysis) return null;
  const wm = p.frame.watermark || { enabled: false, x: 0, y: 0, w: 0, h: 0 };
  const a = p.analysis;
  const set = (o: any) => patch({ frame: { watermark: { ...wm, ...o } } });
  const preset = async (kind: string) => { try { replace(await api.watermarkPreset(p.id, kind)); } catch (e: any) { toast(e.message, "err"); } };
  return (
    <Card title="Gemini işaretini gizle (filigran)" right={<label className="check"><input type="checkbox" checked={!!wm.enabled} disabled={!wm.w} onChange={(e) => set({ enabled: e.target.checked })} />Gizle</label>}>
      <div className={"note " + (a.watermark ? "ok" : "")} style={{ marginBottom: 8 }}>
        {a.watermark ? `Sabit duran işaret otomatik bulundu: ${a.watermark.w}×${a.watermark.h} px, (${a.watermark.x}, ${a.watermark.y}).` : "Otomatik tespit edilemedi; hazır Gemini konumunu kullanabilirsiniz."}
        {" "}İşaret, çevresindeki piksellerden doldurularak gizlenir (FFmpeg delogo).
      </div>
      <div className="row wrap">
        {a.watermark && <button className="btn sm" onClick={() => preset("auto")}>Tespit edilen konum</button>}
        <button className="btn sm" onClick={() => preset("gemini")}>Hazır: Gemini ✦ sağ alt</button>
      </div>
      {wm.w > 0 && (
        <div className="col" style={{ marginTop: 10 }}>
          <Slider label="X" min={1} max={a.width - 10} value={wm.x} onChange={(v) => set({ x: v })} />
          <Slider label="Y" min={1} max={a.height - 10} value={wm.y} onChange={(v) => set({ y: v })} />
          <Slider label="Genişlik" min={8} max={Math.round(a.width / 3)} value={wm.w} onChange={(v) => set({ w: Math.min(v, a.width - wm.x - 2) })} />
          <Slider label="Yükseklik" min={8} max={Math.round(a.height / 4)} value={wm.h} onChange={(v) => set({ h: Math.min(v, a.height - wm.y - 2) })} />
        </div>
      )}
      <div className="note warn small" style={{ marginTop: 10 }}>
        Görünür işaret kalktığı için TikTok'ta paylaşırken <b>“Yapay zekâ ile oluşturuldu”</b> etiketini açmanız zorunludur (TikTok kuralı). Videodaki görünmez SynthID filigranı silinmez.
      </div>
    </Card>
  );
}

function Frame() {
  const { project: p, patch } = useStudio();
  if (!p || !p.analysis) return null;
  const f = p.frame;
  const a = p.analysis;
  const vertical = Math.abs(a.width / a.height - 9 / 16) < 0.03;
  return (
    <Card title="9:16 kadraj">
      <div className={"note " + (vertical ? "ok" : "warn")} style={{ marginBottom: 10 }}>
        {vertical ? "Kaynak zaten 9:16 dikey: gereksiz kırpma yapılmaz, yalnızca 1080×1920'ye ölçeklenir."
          : `Kaynak ${a.aspect} ${a.orientation}. Görüntü asla esnetilmez: bulanık arka plan veya akıllı kırpma kullanılır.`}
      </div>
      <Seg value={f.mode} onChange={(v) => patch({ frame: { mode: v } })} options={[["auto", "Otomatik"], ["blur", "Bulanık arka plan"], ["crop", "Akıllı kırpma"]]} />
      <div className="col" style={{ marginTop: 12 }}>
        <label className="check"><input type="checkbox" checked={f.auto_face} onChange={(e) => patch({ frame: { auto_face: e.target.checked } })} />Yüzlere göre ortala {a.face_center_x != null ? `(tespit: %${Math.round(a.face_center_x * 100)})` : "(yüz bulunamadı)"}</label>
        <Slider label="Yatay konum" min={0} max={1} step={0.01} value={f.crop_x} onChange={(v) => patch({ frame: { crop_x: v, auto_face: false } })} />
        <Slider label="Ön plan yakınlaştırma" min={1} max={2} step={0.05} value={f.zoom} onChange={(v) => patch({ frame: { zoom: v } })} />
        <div className="muted small">Yakınlaştırma yalnızca bulanık arka plan modunda geçerlidir (yatay videoyu daha büyük gösterir).</div>
      </div>
    </Card>
  );
}

function Outro() {
  const { project: p, patch, setOutroPreview } = useStudio();
  if (!p) return null;
  const o = p.outro;
  const set = (x: any) => { patch({ outro: x }); setOutroPreview(true); };
  return (
    <>
      <Card title="Kapanış kartı: soru + takip çağrısı" right={<label className="check"><input type="checkbox" checked={o.enabled} onChange={(e) => set({ enabled: e.target.checked })} />Etkin</label>}>
        <div className="muted small" style={{ marginBottom: 10 }}>Videonun sonunda izleyiciye soru sorar, yorum yapmaya ve takip etmeye davet eder. Logonuz ve @eskilerdenkimkaldi55 görünür.</div>
        <Seg value={o.mode} onChange={(v) => set({ mode: v })} options={[["extend", "Son kareyi uzat"], ["overlay", "Son saniyelere bindir"]]} />
        <div className="note small" style={{ marginTop: 8 }}>
          {o.mode === "extend" ? "Video bittikten sonra son kare donar, yumuşakça bulanıklaşır ve kart belirir. Yarım kalan son cümleleri de yumuşatır." : "Videoyu uzatmaz; son saniyelerin üzerine bulanık arka planla bindirilir."}
        </div>
        <div className="col" style={{ marginTop: 10 }}>
          <Slider label="Süre (sn)" min={2} max={6} step={0.5} value={o.duration} onChange={(v) => set({ duration: v })} />
        </div>
      </Card>
      <Card title="İzleyiciye soru">
        <textarea rows={2} value={o.question} onChange={(e) => set({ question: e.target.value })} />
        <div className="hookgrid" style={{ marginTop: 8 }}>
          {(o.suggestions || []).map((q: string) => <button key={q} className={"hookopt" + (o.question === q ? " on" : "")} onClick={() => set({ question: q })}>{q}</button>)}
        </div>
      </Card>
      <Card title="Çağrı ve kanal">
        <label className="f">Çağrı metni<input value={o.cta} onChange={(e) => set({ cta: e.target.value })} /></label>
        <div className="row wrap" style={{ marginTop: 10, gap: 14 }}>
          <label className="check"><input type="checkbox" checked={o.show_logo} onChange={(e) => set({ show_logo: e.target.checked })} />Logo</label>
          <label className="check"><input type="checkbox" checked={o.show_handle} onChange={(e) => set({ show_handle: e.target.checked })} />"Takip et @eskilerdenkimkaldi55"</label>
        </div>
      </Card>
    </>
  );
}
