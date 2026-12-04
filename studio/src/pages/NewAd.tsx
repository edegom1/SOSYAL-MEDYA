import { useState } from 'react'
import { useStudio } from '../store'
import { DURATIONS, IDEAS, RATIOS, TONES } from '../engine/data'
import { Field, PageHead } from '../components/ui'
import { briefFromIdea, createProject, emptyBrief } from '../engine/generate'
import { readImage, takeDraft } from '../lib'
import type { Brief, Ratio, Tone } from '../types'

export function NewAd() {
  const { go, addProject, settings, toast, updateActive } = useStudio()
  const [b, setB] = useState<Brief>(() => takeDraft<Brief>() ?? emptyBrief(settings.brand))
  const [mascotImg, setMascotImg] = useState<string | undefined>()
  const [err, setErr] = useState('')
  const set = <K extends keyof Brief>(k: K, v: Brief[K]) => setB((x) => ({ ...x, [k]: v }))
  const t = (k: keyof Brief) => ({ value: b[k] as string, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value as never) })

  const submit = () => {
    const miss: string[] = []
    if (!b.title.trim()) miss.push('reklam başlığı')
    if (!b.product.trim()) miss.push('ürün/hizmet')
    if (!b.problem.trim()) miss.push('sorun')
    if (!b.solution.trim()) miss.push('çözüm')
    if (miss.length) { setErr('Eksik alanlar: ' + miss.join(', ')); return }
    setErr('')
    const brief = { ...b, ideaId: IDEAS.some((i) => i.id === b.ideaId) ? b.ideaId : 'ozel' }
    const p = createProject(brief)
    if (mascotImg) p.mascotImage = mascotImg
    addProject(p)
    updateActive((x) => x)
    toast('Senaryo ve sahneler oluşturuldu')
    go('script')
  }

  return (
    <>
      <PageHead kicker="Yeni Reklam Oluştur" title="Reklam brifi" sub="Alanları doldur; sistem senaryoyu, sahneleri ve promptları üretir. Sonradan her şeyi düzenleyebilirsin." />
      <div className="form">
        <div className="presets">
          <span>Hazır fikirden doldur:</span>
          {IDEAS.map((i) => <button key={i.id} className={'chip' + (b.ideaId === i.id ? ' on' : '')} onClick={() => setB(briefFromIdea(i, settings.brand))}>{i.title.split(' ').slice(0, 3).join(' ')}…</button>)}
          <button className="chip" onClick={() => setB(emptyBrief(settings.brand))}>Boş form</button>
        </div>
        <fieldset><legend>Reklam</legend>
          <Field label="Reklam başlığı *" wide><input {...t('title')} placeholder="Ör. Gece nöbetindeki kedi" /></Field>
          <Field label="Marka"><input {...t('brand')} /></Field>
          <Field label="Ürün / hizmet *"><input {...t('product')} placeholder="Ör. 4E Yazılım Sosyal Medya Asistanı" /></Field>
          <Field label="Hedef kitle" wide><input {...t('audience')} /></Field>
          <Field label="Reklamın amacı" wide><input {...t('goal')} placeholder="Ör. demo talebi toplamak" /></Field>
        </fieldset>
        <fieldset><legend>Hikâye</legend>
          <Field label="Sorun *" wide hint="Ör: gece gelen mesajlara geç yanıt vermek"><input {...t('problem')} /></Field>
          <Field label="Çözüm *" wide><textarea rows={2} {...t('solution')} /></Field>
          <Field label="İlk 3 saniyelik kanca" wide><input {...t('hook')} /></Field>
          <Field label="Slogan"><input {...t('slogan')} /></Field>
          <Field label="Harekete geçirici mesaj (CTA)"><input {...t('cta')} /></Field>
          <Field label="Mekân" wide><input {...t('setting')} placeholder="Ör. sabah ışıklı küçük bir kafe" /></Field>
        </fieldset>
        <fieldset><legend>Biçim</legend>
          <Field label="Platform / en-boy"><select value={b.platform} onChange={(e) => set('platform', e.target.value as Ratio)}>{Object.entries(RATIOS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
          <Field label="Süre" hint={`${b.duration / 10} video parçası × 10 sn`}><select value={b.duration} onChange={(e) => set('duration', Number(e.target.value))}>{DURATIONS.map((d) => <option key={d} value={d}>{d} saniye</option>)}</select></Field>
          <Field label="Ton"><select value={b.tone} onChange={(e) => set('tone', e.target.value as Tone)}>{Object.entries(TONES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
        </fieldset>
        <fieldset><legend>Karakter ve maskot (devamlılık kilidi)</legend>
          <Field label="Ana karakter adı"><input {...t('heroName')} /></Field>
          <Field label="Ana karakter görünümü (İngilizce önerilir)" wide hint="Bu tanım her sahnenin promptuna aynen eklenir."><textarea rows={2} {...t('heroDesc')} /></Field>
          <label className="check wide"><input type="checkbox" checked={b.useMascot} onChange={(e) => set('useMascot', e.target.checked)} /> Maskot kullan</label>
          {b.useMascot && <>
            <Field label="Maskot adı"><input {...t('mascotName')} /></Field>
            <Field label="Maskot görünümü" wide><textarea rows={2} {...t('mascotDesc')} /></Field>
            <Field label="Maskot referans görseli (isteğe bağlı)" wide>
              <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setMascotImg(await readImage(f)); toast('Referans görsel eklendi') } catch (x) { setErr((x as Error).message) } }} />
              {mascotImg && <img className="thumb" src={mascotImg} alt="Maskot referansı" />}
            </Field></>}
        </fieldset>
        {err && <div className="err" role="alert">{err}</div>}
        <div className="form-act"><button className="btn primary lg" onClick={submit}>Senaryoyu oluştur</button></div>
      </div>
    </>
  )
}
