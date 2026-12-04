import { useStudio } from '../store'
import { IDEAS } from '../engine/data'
import { StatusPill, Icon, ModeBadge } from '../components/ui'
import { dateTR } from '../lib'
import { briefFromIdea, createProject } from '../engine/generate'

export function Home() {
  const { projects, go, setActive, addProject, settings } = useStudio()
  const ongoing = projects.filter((p) => p.status !== 'tamam')
  const done = projects.filter((p) => p.status === 'tamam')
  const open = (id: string) => { setActive(id); go('script') }
  const quick = (id: string) => { const idea = IDEAS.find((i) => i.id === id)!; addProject(createProject(briefFromIdea(idea, settings.brand))); go('script') }
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-glow" />
        <ModeBadge />
        <h1>Fikrini seç,<br /><span>reklamını birlikte üretelim.</span></h1>
        <p>Fikirden senaryoya, storyboard'dan Gemini video promptlarına — tüm reklam hazırlık sürecini tek merkezden yönet.</p>
        <div className="hero-cta">
          <button className="btn primary lg" onClick={() => go('new')}><Icon name="plus" /> Yeni reklam oluştur</button>
          <button className="btn ghost lg" onClick={() => go('ideas')}><Icon name="ideas" /> Hazır reklam fikirleri</button>
        </div>
        <ol className="pipe">
          {['Fikir', 'Senaryo', 'Storyboard', 'Video promptları', 'Görseller', 'Ses & müzik', 'Montaj', 'Paylaşım'].map((x, i) => <li key={x}><b>{i + 1}</b>{x}</li>)}
        </ol>
      </section>

      <section className="blk">
        <div className="blk-h"><h2>Hazır reklam fikirleri</h2><button className="link" onClick={() => go('ideas')}>Tümünü gör →</button></div>
        <div className="rail">
          {IDEAS.map((i, n) => (
            <article key={i.id} className="mini-idea">
              <span className="num">0{n + 1}</span><h3>{i.title}</h3><p>{i.platformLabel.split(' · ')[0]} · ~{i.duration} sn</p>
              <button className="btn sm primary" onClick={() => quick(i.id)}>Üret</button>
            </article>
          ))}
        </div>
      </section>

      <div className="two">
        <section className="blk">
          <div className="blk-h"><h2>Devam eden projeler <em>{ongoing.length}</em></h2></div>
          {ongoing.length === 0 ? <p className="muted">Henüz devam eden proje yok. Bir fikirle başla.</p> : ongoing.slice(0, 5).map((p) => (
            <button key={p.id} className="row" onClick={() => open(p.id)}><b>{p.brief.title || 'Adsız'}</b><StatusPill status={p.status} /><small>{dateTR(p.updatedAt)}</small></button>
          ))}
        </section>
        <section className="blk">
          <div className="blk-h"><h2>Tamamlanan reklamlar <em>{done.length}</em></h2></div>
          {done.length === 0 ? <p className="muted">Tamamlanan reklam yok. Projeyi "Tamamlandı" yaptığında burada görünür.</p> : done.slice(0, 5).map((p) => (
            <button key={p.id} className="row" onClick={() => open(p.id)}><b>{p.brief.title || 'Adsız'}</b><StatusPill status={p.status} /><small>{dateTR(p.updatedAt)}</small></button>
          ))}
        </section>
      </div>
    </div>
  )
}
