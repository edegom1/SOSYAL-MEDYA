import { useStudio } from '../store'
import { Empty, Field, Icon, PageHead } from '../components/ui'
import { ProjectBar } from '../components/ProjectBar'
import { Reorderable } from '../components/Reorderable'
import { fmt, move, newScene, uid, withTimes } from '../engine/generate'
import { RATIOS } from '../engine/data'
import type { Scene } from '../types'

export function Storyboard() {
  const { active, updateActive, go, advance, toast } = useStudio()
  if (!active) return <Empty title="Aktif proje yok" text="Storyboard için önce bir proje seç." action="Fikirlere git" to="ideas" />
  const p = active
  const upd = (id: string, patch: Partial<Scene>) => updateActive((x) => ({ ...x, scenes: x.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))
  const timed = withTimes(p.scenes)
  const total = timed.at(-1)?.end ?? 0
  const ratio = p.brief.platform.replace(':', '/')

  return (
    <>
      <PageHead kicker="Storyboard" title="Sahne sahne storyboard" sub="Sahneleri sürükleyerek sırala. Karakter, kıyafet, mekân ve ışık devamlılığı her promptta otomatik korunur."
        right={<button className="btn ghost" onClick={() => { updateActive((x) => ({ ...x, scenes: [...x.scenes, newScene(x.brief)] })); toast('Sahne eklendi') }}><Icon name="plus" size={15} /> Sahne ekle</button>} />
      <ProjectBar />
      <div className="tl" aria-label="Zaman çizelgesi">
        {timed.map(({ scene: s, start, end }, i) => (
          <div key={s.id} className="tl-seg" style={{ flex: s.duration }} title={s.title}><b>{i + 1}</b><span>{fmt(start)}–{fmt(end)}</span></div>
        ))}
        <div className="tl-total">{fmt(total)}</div>
      </div>
      <Reorderable className="sb" items={p.scenes} onMove={(a, b) => updateActive((x) => ({ ...x, scenes: move(x.scenes, a, b) }))}
        render={(s, i, handle) => {
          const { start, end } = timed[i]
          return (
            <article className="scene">
              <div className="scene-l">
                <div className="frame" style={{ aspectRatio: ratio }}>
                  {s.image ? <img src={s.image} alt={`Sahne ${i + 1} görseli`} /> : <div className="frame-ph"><b>{i + 1}</b><small>{s.cameraAngle}</small><em>{RATIOS[p.brief.platform].en}</em></div>}
                  <span className="tc">{fmt(start)}–{fmt(end)}</span>
                </div>
                <div className="scene-tools">{handle}
                  <button className="mini" title="Kopyala" onClick={() => updateActive((x) => { const c = { ...s, id: uid('s'), image: undefined }; const a = x.scenes.slice(); a.splice(i + 1, 0, c); return { ...x, scenes: a } })}><Icon name="copy" size={13} /></button>
                  <button className="mini danger" title="Sil" disabled={p.scenes.length <= 1} onClick={() => updateActive((x) => ({ ...x, scenes: x.scenes.filter((y) => y.id !== s.id) }))}><Icon name="trash" size={13} /></button>
                </div>
              </div>
              <div className="scene-r">
                <div className="scene-h"><span className="badge">Sahne {i + 1}</span>
                  <input className="inl" value={s.title} onChange={(e) => upd(s.id, { title: e.target.value })} aria-label="Sahne başlığı" />
                  <label className="dur">Süre <input type="number" min={2} max={30} value={s.duration} onChange={(e) => upd(s.id, { duration: Math.max(2, Math.min(30, Number(e.target.value) || 10)) })} /> sn</label>
                  {s.duration > 10 && <span className="warn">{Math.ceil(s.duration / 10)} parçaya bölünecek</span>}
                </div>
                <div className="grid2">
                  <Field label="Görsel açıklaması" wide><textarea rows={3} value={s.visual} onChange={(e) => upd(s.id, { visual: e.target.value })} /></Field>
                  <Field label="Kamera açısı"><input value={s.cameraAngle} onChange={(e) => upd(s.id, { cameraAngle: e.target.value })} /></Field>
                  <Field label="Kamera hareketi"><input value={s.cameraMove} onChange={(e) => upd(s.id, { cameraMove: e.target.value })} /></Field>
                  <Field label="Karakter hareketi" wide><textarea rows={2} value={s.characterAction} onChange={(e) => upd(s.id, { characterAction: e.target.value })} /></Field>
                  <Field label="Ekranda gösterilecek yazı"><input value={s.onScreen} onChange={(e) => upd(s.id, { onScreen: e.target.value })} /></Field>
                  <Field label="Geçiş efekti"><input value={s.transition} onChange={(e) => upd(s.id, { transition: e.target.value })} /></Field>
                  <Field label="Konuşma metni" wide><textarea rows={2} value={s.dialogue} onChange={(e) => upd(s.id, { dialogue: e.target.value })} /></Field>
                  <Field label="Ses efektleri"><input value={s.sfx} onChange={(e) => upd(s.id, { sfx: e.target.value })} /></Field>
                  <Field label="Arka plan müziği"><input value={s.music} onChange={(e) => upd(s.id, { music: e.target.value })} /></Field>
                </div>
              </div>
            </article>
          )
        }} />
      <div className="form-act"><button className="btn primary lg" onClick={() => { advance('storyboard'); toast('Storyboard onaylandı'); go('visuals') }}>Storyboard'u onayla · Görsel stüdyosuna geç →</button></div>
    </>
  )
}
