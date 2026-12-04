import { useRef, useState } from 'react'
import { useStudio } from '../store'
import { CopyButton, Empty, Icon, PageHead } from '../components/ui'
import { ProjectBar } from '../components/ProjectBar'
import { imagePrompt } from '../engine/prompts'
import { providersOf } from '../providers'
import { readImage } from '../lib'

export function Visuals() {
  const { active, updateActive, settings, toast, advance, go } = useStudio()
  const [err, setErr] = useState('')
  const mascotRef = useRef<HTMLInputElement>(null)
  if (!active) return <Empty title="Aktif proje yok" text="Görsel stüdyosu için bir proje seç." action="Fikirlere git" to="ideas" />
  const p = active
  const prov = providersOf('image').find((x) => x.id === settings.imageProvider) ?? providersOf('image')[0]
  const up = async (f: File | undefined, apply: (url: string) => void) => {
    if (!f) return
    try { apply(await readImage(f)); toast('Görsel eklendi'); setErr('') } catch (e) { setErr((e as Error).message) }
  }
  return (
    <>
      <PageHead kicker="Görsel Stüdyosu" title="Sahne görselleri" sub="Her sahne için görsel üretim promptu hazır. Promptu görsel aracında çalıştırıp sonucu sahneye yükle; storyboard'da büyük önizleme olarak görünür." />
      <ProjectBar />
      <div className="note">Görsel sağlayıcı: <b>{prov.name}</b>. {prov.implemented ? 'Görseller bu uygulamada üretilmez; kendi aracında üretip yüklersin.' : 'Bu sağlayıcı henüz bağlı değil — görsel üretimi yapılmaz.'}</div>
      {err && <div className="err" role="alert">{err}</div>}
      <section className="panel ref">
        <div><h3>Referans görsel / maskot</h3><p className="muted">Karakter veya maskotunun referans görselini yükle. Görsel promptlarda "referans olarak kullan" notuyla geçer.</p>
          <input ref={mascotRef} type="file" accept="image/*" hidden onChange={(e) => up(e.target.files?.[0], (u) => updateActive((x) => ({ ...x, mascotImage: u })))} />
          <button className="btn ghost" onClick={() => mascotRef.current?.click()}><Icon name="upload" size={15} /> Referans yükle</button>
          {p.mascotImage && <button className="btn ghost" onClick={() => updateActive((x) => ({ ...x, mascotImage: undefined }))}>Kaldır</button>}</div>
        {p.mascotImage ? <img className="thumb lg" src={p.mascotImage} alt="Referans" /> : <div className="thumb lg ph">Referans yok</div>}
      </section>
      <div className="vis">
        {p.scenes.map((s, i) => {
          const ip = imagePrompt(p, s, i)
          return (
            <article key={s.id} className="vcard">
              <div className="vimg" style={{ aspectRatio: p.brief.platform.replace(':', '/') }}>
                {s.image ? <img src={s.image} alt={`Sahne ${i + 1}`} /> : <div className="frame-ph"><b>{i + 1}</b><small>Görsel bekleniyor</small></div>}
              </div>
              <div className="vbody">
                <div className="vh"><span className="badge">Sahne {i + 1}</span><b>{s.title}</b></div>
                <dl className="secs">{ip.sections.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.text}</dd></div>)}</dl>
                <div className="vact">
                  <CopyButton text={ip.text} label="Promptu kopyala" />
                  <label className="btn ghost"><Icon name="upload" size={15} /> Görsel yükle<input type="file" accept="image/*" hidden onChange={(e) => up(e.target.files?.[0], (u) => updateActive((x) => ({ ...x, scenes: x.scenes.map((y) => (y.id === s.id ? { ...y, image: u } : y)) })))} /></label>
                  {s.image && <button className="btn ghost" onClick={() => updateActive((x) => ({ ...x, scenes: x.scenes.map((y) => (y.id === s.id ? { ...y, image: undefined } : y)) }))}>Kaldır</button>}
                  <button className="btn ghost" disabled title={prov.implemented ? 'Bu sağlayıcı yerinde görsel üretmez' : 'Sağlayıcı bağlı değil'}>Görsel üret</button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
      <div className="form-act"><button className="btn primary lg" onClick={() => { advance('gorseller'); toast('Durum: Görseller hazır'); go('video') }}>Görseller hazır · Video promptlarına geç →</button></div>
    </>
  )
}
