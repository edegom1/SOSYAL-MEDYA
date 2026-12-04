import { useState } from 'react'
import { useStudio } from '../store'
import { Empty, Field, PageHead, Icon } from '../components/ui'
import { ProjectBar } from '../components/ProjectBar'
import { buildScenes } from '../engine/generate'
import { refineWithGemini, hasKey } from '../providers'
import type { Script } from '../types'

const FIELDS: { k: keyof Script; label: string; rows: number }[] = [
  { k: 'mainIdea', label: 'Reklamın ana fikri', rows: 2 }, { k: 'emotion', label: 'İzleyicide oluşturulmak istenen duygu', rows: 1 },
  { k: 'hook3s', label: 'İlk 3 saniyelik dikkat çekici giriş', rows: 2 }, { k: 'story', label: 'Ana hikâye', rows: 3 },
  { k: 'offer', label: 'Ürün / hizmet tanıtımı', rows: 2 }, { k: 'closing', label: 'Güçlü kapanış', rows: 1 }, { k: 'cta', label: 'Harekete geçirici mesaj (CTA)', rows: 1 },
]

export function ScriptStudio() {
  const { active, updateActive, go, advance, settings, toast } = useStudio()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!active) return <Empty title="Aktif proje yok" text="Önce bir reklam fikri seç veya yeni reklam oluştur." action="Reklam fikirlerine git" to="ideas" />
  const p = active
  const live = settings.mode === 'live' && settings.textProvider === 'gemini'

  const regenerate = () => {
    if (!confirm('Tüm senaryo ve sahne metinleri şablondan yeniden üretilecek; yaptığın düzenlemeler silinir. Devam edilsin mi?')) return
    const { scenes, script } = buildScenes(p.brief)
    updateActive((x) => ({ ...x, scenes, script, source: 'demo', status: 'senaryo' }))
    toast('Şablondan yeniden üretildi')
  }
  const refine = async () => {
    setBusy(true); setErr('')
    try {
      const patch = await refineWithGemini(p, settings.geminiModel)
      updateActive((x) => ({ ...x, source: 'gemini', scenes: x.scenes.map((s) => ({ ...s, ...(patch[s.id] ?? {}) })) }))
      toast('Gemini sahne metinlerini geliştirdi')
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHead kicker="Senaryo Stüdyosu" title="Senaryo" sub="Reklam yönetmeni bakışıyla hazırlanan akış. Her alanı düzenleyebilirsin; sahneler alttan değişir."
        right={<><button className="btn ghost" onClick={regenerate}>Şablondan yeniden üret</button>
          <button className="btn ghost" disabled={!live || !hasKey('gemini') || busy} onClick={refine} title={live ? '' : 'Ayarlar\'dan Gerçek Üretim modunu ve Gemini sağlayıcısını seç'}><Icon name="sparkle" size={15} /> {busy ? 'Gemini çalışıyor…' : 'Gemini ile geliştir'}</button></>} />
      <ProjectBar />
      {!live && <div className="note">Demo modu: metinler yerel şablonlardan üretildi, yapay zekâ çağrısı yapılmadı. Gemini ile geliştirmek için Ayarlar'dan anahtar ekleyip Gerçek Üretim modunu aç.</div>}
      {err && <div className="err" role="alert">{err}</div>}
      <section className="panel script">
        {FIELDS.map((f) => (
          <Field key={f.k} label={f.label} wide>
            <textarea rows={f.rows} value={p.script[f.k]} onChange={(e) => updateActive((x) => ({ ...x, script: { ...x.script, [f.k]: e.target.value } }))} />
          </Field>
        ))}
        <div className="meta"><span><b>Hedef kitle</b>{p.brief.audience || '—'}</span><span><b>Amaç</b>{p.brief.goal || '—'}</span><span><b>Slogan</b>{p.brief.slogan || '—'}</span></div>
      </section>
      <h2 className="sub">Sahne akışı <em>{p.scenes.length} sahne · {p.scenes.reduce((a, s) => a + s.duration, 0)} sn</em></h2>
      <div className="flow">
        {p.scenes.map((s, i) => (
          <article key={s.id} className="flow-row">
            <div className="flow-n">{i + 1}<small>{s.title}</small></div>
            <Field label="Görsel / hikâye"><textarea rows={3} value={s.visual} onChange={(e) => updateActive((x) => ({ ...x, scenes: x.scenes.map((y) => (y.id === s.id ? { ...y, visual: e.target.value } : y)) }))} /></Field>
            <Field label="Konuşma metni"><textarea rows={3} value={s.dialogue} onChange={(e) => updateActive((x) => ({ ...x, scenes: x.scenes.map((y) => (y.id === s.id ? { ...y, dialogue: e.target.value } : y)) }))} /></Field>
          </article>
        ))}
      </div>
      <div className="form-act"><button className="btn primary lg" onClick={() => { advance('senaryo'); go('storyboard') }}>Storyboard'a geç →</button></div>
    </>
  )
}
