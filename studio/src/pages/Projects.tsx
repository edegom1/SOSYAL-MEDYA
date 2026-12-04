import { useRef } from 'react'
import { useStudio } from '../store'
import { Icon, PageHead, StatusPill } from '../components/ui'
import { STATUSES } from '../engine/data'
import { uid } from '../engine/generate'
import { dateTR, download, slugify } from '../lib'
import type { Project, Status } from '../types'

export function Projects() {
  const { projects, setActive, go, deleteProject, addProject, importProjects, updateProject, toast, active } = useStudio()
  const file = useRef<HTMLInputElement>(null)
  const open = (id: string) => { setActive(id); go('script') }
  const onImport = async (f?: File) => {
    if (!f) return
    try {
      const data = JSON.parse(await f.text())
      const arr: Project[] = (Array.isArray(data) ? data : [data]).filter((x) => x && x.brief && Array.isArray(x.scenes))
      if (!arr.length) throw new Error('geçerli proje bulunamadı')
      importProjects(arr); toast(`${arr.length} proje içe aktarıldı`)
    } catch (e) { toast('İçe aktarma başarısız: ' + (e as Error).message) }
  }
  return (
    <>
      <PageHead kicker="Projelerim" title="Projelerim" sub="Tüm reklamlar bu tarayıcıda kalıcı olarak saklanır. Durumunu değiştirebilir, düzenlemeye devam edebilirsin."
        right={<><input ref={file} type="file" accept="application/json" hidden onChange={(e) => { onImport(e.target.files?.[0]); e.target.value = '' }} />
          <button className="btn ghost" onClick={() => file.current?.click()}><Icon name="upload" size={15} /> İçe aktar</button>
          <button className="btn ghost" disabled={!projects.length} onClick={() => download('4e-projeler.json', JSON.stringify(projects, null, 2), 'application/json')}><Icon name="download" size={15} /> Tümünü yedekle</button></>} />
      {projects.length === 0 ? <div className="empty"><h3>Henüz proje yok</h3><p>İlk reklamını oluştur; otomatik olarak buraya kaydedilir.</p><button className="btn primary" onClick={() => go('ideas')}>Fikirlere git</button></div> : (
        <div className="plist">
          {projects.map((p) => (
            <article key={p.id} className={'pcard' + (active?.id === p.id ? ' act' : '')}>
              <div className="pc-h"><h3>{p.brief.title || 'Adsız'}</h3><StatusPill status={p.status} /></div>
              <p className="muted">{p.brief.duration} sn · {p.brief.platform} · {p.scenes.length} sahne · {p.source === 'gemini' ? 'Gemini' : 'demo'}</p>
              <p className="muted sm">Güncellendi: {dateTR(p.updatedAt)}</p>
              <select value={p.status} aria-label="Durum" onChange={(e) => updateProject(p.id, (x) => ({ ...x, status: e.target.value as Status }))}>{STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
              <div className="pc-act">
                <button className="btn primary sm" onClick={() => open(p.id)}>Aç / düzenle</button>
                <button className="btn ghost sm" onClick={() => { const c: Project = { ...JSON.parse(JSON.stringify(p)), id: uid('p'), status: 'senaryo', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }; c.brief.title += ' (kopya)'; addProject(c); toast('Proje kopyalandı') }}>Kopyala</button>
                <button className="btn ghost sm" onClick={() => download(`${slugify(p.brief.title)}.json`, JSON.stringify(p, null, 2), 'application/json')}>Dışa aktar</button>
                <button className="btn ghost sm danger" onClick={() => { if (confirm(`"${p.brief.title}" silinsin mi? Bu geri alınamaz.`)) { deleteProject(p.id); toast('Proje silindi') } }}>Sil</button>
              </div>
            </article>
          ))}
        </div>)}
    </>
  )
}
