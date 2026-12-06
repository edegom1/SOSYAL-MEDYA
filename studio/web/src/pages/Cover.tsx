import { useState } from "react";
import { api, fileUrl } from "../api";
import { I } from "../icons";
import { useStudio } from "../state";
import Workspace from "../components/Workspace";
import { Card } from "../components/ui";
import { fmt } from "../util";

export default function Cover() {
  const { project: p, patch, time, seek, replace, toast } = useStudio();
  const [busy, setBusy] = useState(false);
  if (!p) return null;
  const c = p.cover;
  const cands = p.analysis?.cover_candidates || [];
  const title = c.title || (p.hook.text || "").trim() || p.name;
  const make = async (t?: number) => {
    setBusy(true);
    try {
      replace(await api.coverRender(p.id, { t: t ?? c.selected_t ?? time, title, subtitle: c.subtitle ?? "" }));
      toast("Kapak alternatifleri hazır");
    } catch (e: any) { toast(e.message, "err"); }
    setBusy(false);
  };
  const sel = (c.variants || []).find((v: any) => v.key === c.selected_variant);
  return (
    <Workspace>
      {() => (
        <div className="ipad">
          <h3 style={{ color: "var(--cream)" }}>TikTok Kapak Tasarımı</h3>
          <Card title="1 · Kare seçimi" right={<button className="btn sm" onClick={() => patch({ cover: { selected_t: +time.toFixed(2) } })}>Şu anki kare ({fmt(time)})</button>}>
            <div className="muted small" style={{ marginBottom: 8 }}>Netlik, yüzler, renk ve kontrasta göre otomatik seçilen en dikkat çekici kareler:</div>
            <div className="thumbs">
              {cands.map((k: any) => (
                <div key={k.t} className={"t" + (c.selected_t === k.t ? " on" : "")} onClick={() => { patch({ cover: { selected_t: k.t } }); seek(k.t); }}>
                  <img src={fileUrl(p.id, k.thumb)} />
                  <span>{fmt(k.t)} · {k.score}{k.faces ? ` · ${k.faces} yüz` : ""}</span>
                </div>
              ))}
            </div>
            {c.selected_t != null && !cands.some((k: any) => k.t === c.selected_t) && <div className="chip acc" style={{ marginTop: 8 }}>Seçili kare: {fmt(c.selected_t)}</div>}
          </Card>
          <Card title="2 · Başlık">
            <div className="col">
              <label className="f">Büyük başlık (*vurgu* için yıldız)<textarea rows={2} value={title} onChange={(e) => patch({ cover: { title: e.target.value } })} /></label>
              <div className="row wrap">
                {(p.hook.suggestions || []).slice(0, 4).map((h: any) => <span key={h.text} className="chip click" onClick={() => patch({ cover: { title: h.text.replace(/[“”]/g, "") } })}>{h.text.replace(/\*/g, "").slice(0, 34)}</span>)}
              </div>
              <label className="f">Alt satır (isteğe bağlı)<input value={c.subtitle} onChange={(e) => patch({ cover: { subtitle: e.target.value } })} placeholder="Bu sofraları hatırlayan var mı?" /></label>
              <button className="btn pri" disabled={busy} onClick={() => make()}>{busy ? "Tasarlanıyor…" : <><I.cover /> Kapak alternatiflerini oluştur</>}</button>
              <div className="muted small">Başlık, TikTok profil ızgarasında görünen orta 3:4 alanın içinde tutulur. Görüntü 90'lar renk profilinizle işlenir.</div>
            </div>
          </Card>
          {c.variants?.length > 0 && (
            <Card title="3 · Alternatifler">
              <div className="covers">
                {c.variants.map((v: any) => (
                  <div key={v.key} className={"c" + (c.selected_variant === v.key ? " on" : "")} onClick={() => patch({ cover: { selected_variant: v.key } })}>
                    <img src={fileUrl(p.id, v.thumb)} />
                    <div className="b">{c.selected_variant === v.key && <I.check size={14} />}{v.label}</div>
                  </div>
                ))}
              </div>
              {sel && (
                <div className="row" style={{ marginTop: 12 }}>
                  <a className="btn" href={fileUrl(p.id, sel.png, true)}><I.download size={14} /> PNG</a>
                  <a className="btn" href={fileUrl(p.id, sel.jpg, true)}><I.download size={14} /> JPG</a>
                  <a className="btn ghost" href={fileUrl(p.id, sel.png)} target="_blank">Tam boy aç</a>
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </Workspace>
  );
}
