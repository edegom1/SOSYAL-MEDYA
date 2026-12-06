import { useEffect, useState } from "react";
import { api, fileUrl } from "../api";
import { I } from "../icons";
import { useStudio } from "../state";
import { fmt } from "../util";

export default function Projects({ go }: { go: (page: string) => void }) {
  const { open, toast, project } = useStudio();
  const [list, setList] = useState<any[] | null>(null);
  const load = () => api.projects().then(setList).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  const del = async (id: string, name: string) => {
    if (!confirm(`"${name}" projesi ve tüm dosyaları silinsin mi? Bu işlem geri alınamaz.`)) return;
    await api.remove(id);
    if (project?.id === id) await open(null);
    toast("Proje silindi"); load();
  };
  return (
    <div className="page">
      <div className="row"><div><h1>Projelerim</h1><div className="lead">Tüm projeler bilgisayarınızda saklanır: orijinal video, düzenlenmiş videolar, kapaklar, altyazılar ve yayın metinleri.</div></div>
        <div className="spacer" /><button className="btn pri" onClick={() => go("new")}><I.plus /> Yeni Proje</button></div>
      {list === null ? <div className="muted">Yükleniyor…</div> : !list.length ? (
        <div className="empty"><I.folder size={42} /><div>Henüz proje yok.</div><button className="btn pri" onClick={() => go("new")}>İlk projeyi oluştur</button></div>
      ) : (
        <div className="pgrid">
          {list.map((p) => (
            <div key={p.id} className="pcard" onClick={async () => { await open(p.id); go("edit"); }}>
              <div className="th" style={{ backgroundImage: p.thumb ? `url(${fileUrl(p.id, p.thumb)})` : undefined }} />
              <div className="b">
                <b>{p.name}</b>
                <span className="muted small">{new Date(p.created_at).toLocaleString("tr-TR")} · {fmt(p.duration, false)}</span>
                <div className="row wrap">
                  {p.has_subtitles && <span className="chip ok">altyazı</span>}
                  {p.has_cover && <span className="chip ok">kapak</span>}
                  {p.renders > 0 ? <span className="chip acc">{p.renders} çıktı</span> : <span className="chip">{p.status}</span>}
                  <span className="spacer" />
                  <button className="btn ghost sm" title="Sil" onClick={(e) => { e.stopPropagation(); del(p.id, p.name); }}><I.trash size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
