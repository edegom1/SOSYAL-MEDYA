import { useState } from "react";
import { api, fileUrl } from "../api";
import { I } from "../icons";
import { useStudio } from "../state";
import Workspace from "../components/Workspace";
import { Card, Copy, Seg } from "../components/ui";
import { fmt, fmtBytes, keepSegments, outDuration } from "../util";

export default function Publish({ go }: { go: (page: string) => void }) {
  const { project: p, patch, jobs, track, toast, replace } = useStudio();
  const [newTag, setNewTag] = useState("");
  if (!p || !p.analysis) return null;
  const pub = p.publish;
  const alt = pub.alternatives || {};
  const renderJob = jobs.find((j) => j.kind === "render" && (j.status === "calisiyor" || j.status === "bekliyor"));
  const last = p.renders?.[0];
  const wmOn = p.frame.watermark?.enabled;
  const keeps = keepSegments(p.analysis.duration, p.edit.cuts);
  const total = outDuration(keeps) + (p.outro?.enabled && p.outro.mode === "extend" ? p.outro.duration : 0);
  const pending = p.edit.cuts.filter((c) => c.status === "pending").length;
  const checklist: [boolean, string, string][] = [
    [!!p.analysis, "Video analiz edildi", "edit"],
    [pending === 0, pending ? `${pending} kurgu önerisi karar bekliyor` : "Kurgu önerileri değerlendirildi", "edit"],
    [!!p.subtitles.cues.length, "Türkçe altyazı hazır", "subtitles"],
    [!!(p.hook.enabled && p.hook.text), "İlk 2 saniye hook'u", "edit"],
    [!!(p.outro?.enabled && p.outro.question), "Kapanış: soru + takip çağrısı", "edit"],
    [p.look.preset !== "orijinal", "90'lar renk profili", "look"],
    [!!p.cover.selected_variant, "Kapak seçildi", "cover"],
  ];
  const exportIt = async () => {
    try { track(await api.render(p.id)); toast("Dışa aktarma başladı"); } catch (e: any) { toast(e.message, "err"); }
  };
  const setTags = (t: string[]) => patch({ publish: { hashtags: t } });
  const addTag = (t: string) => {
    let x = t.trim().replace(/\s+/g, ""); if (!x) return;
    if (!x.startsWith("#")) x = "#" + x;
    if (!pub.hashtags.includes(x)) setTags([...pub.hashtags, x]);
    setNewTag("");
  };
  const fullText = `${pub.description}\n\n${pub.hashtags.join(" ")}`;
  return (
    <Workspace>
      {() => (
        <div className="ipad">
          <h3 style={{ color: "var(--cream)" }}>TikTok Yayın Hazırlığı</h3>
          <Card title="Kontrol listesi">
            <div className="qc">
              {checklist.map(([ok, label, page], i) => (
                <div key={i} style={{ cursor: "pointer" }} onClick={() => go(page)}><span className={"dot " + (ok ? "ok" : "warn")} />{label}</div>
              ))}
            </div>
          </Card>
          <Card title="Çıktı ayarları">
            <div className="row wrap" style={{ marginBottom: 10 }}>
              <span className="chip">1080×1920</span><span className="chip">9:16</span><span className="chip">MP4 · H.264 High</span>
              <span className="chip">AAC 192 kbps</span><span className="chip">30 FPS</span><span className="chip">−14 LUFS</span>
            </div>
            <Seg value={p.export.quality} onChange={(v) => patch({ export: { quality: v } })} options={[["yuksek", "Yüksek kalite"], ["standart", "Standart"], ["hizli", "Hızlı taslak"]]} />
            <label className="check" style={{ marginTop: 10 }}><input type="checkbox" checked={p.export.fade_out_video} onChange={(e) => patch({ export: { fade_out_video: e.target.checked } })} />Sonda görüntüyü karart</label>
            <div className="muted small" style={{ marginTop: 8 }}>Tahmini süre: {fmt(total)} · Orijinal dosya korunur, yeni dosya oluşturulur.</div>
          </Card>
          {wmOn && (
            <Card title="Yapay zekâ etiketi">
              <label className="check" style={{ color: pub.ai_label_confirmed ? "var(--ok)" : "var(--warn)" }}>
                <input type="checkbox" checked={!!pub.ai_label_confirmed} onChange={(e) => patch({ publish: { ai_label_confirmed: e.target.checked } })} />
                Paylaşırken TikTok'ta “Yapay zekâ ile oluşturuldu” etiketini açacağım
              </label>
              <div className="muted small" style={{ marginTop: 6 }}>Görünür Gemini işareti gizlendiği için bu etiket TikTok kuralları gereği zorunludur (Paylaş ekranı → Diğer seçenekler → Yapay zekâ ile oluşturulan içerik).</div>
            </Card>
          )}
          <button className="btn pri big" disabled={!!renderJob} onClick={exportIt}>
            <I.film /> {renderJob ? `${renderJob.message}` : "Videoyu dışa aktar"}
          </button>
          {renderJob && <div className="progress"><i style={{ width: `${renderJob.progress * 100}%` }} /></div>}
          {last && (
            <Card title="Son çıktı" right={<span className={"chip " + (last.qc.passed ? "ok" : "err")}>{last.qc.passed ? "Kalite kontrolü geçti" : "Kontrol edin"}</span>}>
              <video controls src={fileUrl(p.id, last.file)} style={{ width: "100%", maxHeight: 480, background: "#000", borderRadius: 8 }} />
              <div className="qc" style={{ marginTop: 10 }}>
                {last.qc.checks.map((c, i) => <div key={i}><span className={"dot " + c.status} />{c.name}<span className="v">{String(c.value).slice(0, 48)}</span></div>)}
              </div>
              <div className="row wrap" style={{ marginTop: 12 }}>
                <a className="btn" href={fileUrl(p.id, last.file, true)}><I.download size={14} /> MP4 ({fmtBytes(last.size_bytes)})</a>
                <a className="btn pri" href={`/api/projects/${p.id}/package`}><I.download size={14} /> Yayın paketi (ZIP)</a>
              </div>
              <div className="muted small" style={{ marginTop: 6 }}>Paket: video + kapak (PNG/JPG) + altyazı (SRT) + başlık/açıklama/hashtag/sabit yorum metni.</div>
            </Card>
          )}
          <Card title="Başlık" right={<button className="btn sm ghost" onClick={async () => replace(await api.publishSuggest(p.id))}>Yeniden öner</button>}>
            <input style={{ width: "100%" }} value={pub.title} onChange={(e) => patch({ publish: { title: e.target.value } })} />
            <div className="row wrap" style={{ marginTop: 8 }}>{(alt.titles || []).map((t: string) => <span key={t} className="chip click" onClick={() => patch({ publish: { title: t } })}>{t}</span>)}</div>
          </Card>
          <Card title="Açıklama" right={<Copy text={fullText} label="Açıklama + hashtag kopyala" />}>
            <textarea rows={6} value={pub.description} onChange={(e) => patch({ publish: { description: e.target.value } })} />
            <div className="muted small" style={{ margin: "6px 0" }}>{pub.description.length + pub.hashtags.join(" ").length + 2} / 4000 karakter</div>
            <div className="col">{(alt.descriptions || []).map((d: string, i: number) => <button key={i} className="hookopt" onClick={() => patch({ publish: { description: d } })}>{d.split("\n").filter(Boolean).slice(-2, -1)[0] || d.slice(0, 80)}<small>Alternatif {i + 1}</small></button>)}</div>
          </Card>
          <Card title="Hashtag'ler" right={<Copy text={pub.hashtags.join(" ")} />}>
            <div className="tags">{pub.hashtags.map((t: string) => <span key={t} className="tag">{t}<button onClick={() => setTags(pub.hashtags.filter((x: string) => x !== t))}>×</button></span>)}</div>
            <div className="row" style={{ marginTop: 8 }}>
              <input value={newTag} placeholder="#etiket ekle" onChange={(e) => setNewTag(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTag(newTag)} style={{ flex: 1 }} />
              <button className="btn sm" onClick={() => addTag(newTag)}>Ekle</button>
            </div>
            <div className="row wrap" style={{ marginTop: 8 }}>
              {(pub.suggested_hashtags || []).filter((t: string) => !pub.hashtags.includes(t)).map((t: string) => <span key={t} className="chip click" onClick={() => addTag(t)}>+ {t}</span>)}
            </div>
            <div className="muted small" style={{ marginTop: 6 }}>Yalnızca videonun konusuyla ilgili etiketler önerilir (videoda geçen temalara göre).</div>
          </Card>
          <Card title="Sabitlenecek yorum" right={<Copy text={pub.pinned_comment} />}>
            <textarea rows={2} value={pub.pinned_comment} onChange={(e) => patch({ publish: { pinned_comment: e.target.value } })} />
            <div className="col" style={{ marginTop: 8 }}>{(alt.pinned_comments || []).map((d: string) => <button key={d} className="hookopt" onClick={() => patch({ publish: { pinned_comment: d } })}>{d}</button>)}</div>
          </Card>
        </div>
      )}
    </Workspace>
  );
}
