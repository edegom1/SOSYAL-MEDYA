import { useStudio } from '../store'
import { CopyButton, Empty, Field, PageHead } from '../components/ui'
import { ProjectBar } from '../components/ProjectBar'
import { PACES, TONES } from '../engine/data'
import { musicPrompt, voiceCheck } from '../engine/prompts'
import { fmt, withTimes } from '../engine/generate'
import type { Pace, Scene } from '../types'

export function AudioStudio() {
  const { active, updateActive, go } = useStudio()
  if (!active) return <Empty title="Aktif proje yok" text="Seslendirme için bir proje seç." action="Fikirlere git" to="ideas" />
  const p = active
  const tone = TONES[p.brief.tone]
  const upd = (id: string, patch: Partial<Scene>) => updateActive((x) => ({ ...x, scenes: x.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))
  const full = p.scenes.map((s, i) => `${i + 1}. [${s.speaker}] ${s.dialogue}`).join('\n')
  return (
    <>
      <PageHead kicker="Seslendirme ve Müzik" title="Ses ve müzik stüdyosu" sub="Seslendirme metni, konuşmacı, duygu, hız, müzik ve efektler sahne bazında. Süre kontrolü konuşmanın sahneye sığıp sığmadığını gösterir."
        right={<CopyButton text={full} label="Tüm metni kopyala" />} />
      <ProjectBar />
      <div className="note">Ses sentezi bu uygulamada yapılmaz (TTS sağlayıcısı bağlı değil). Metinleri kendi sesinle ya da bir TTS aracıyla seslendir. Önerilen ses: <b>{tone.voice}</b>.</div>
      <div className="avs">
        {withTimes(p.scenes).map(({ scene: s, start, end }, i) => {
          const v = voiceCheck(s)
          return (
            <article key={s.id} className="acard">
              <div className="ah"><span className="badge">Sahne {i + 1}</span><b>{s.title}</b><small>{fmt(start)}–{fmt(end)}</small>
                <span className={'fit ' + (v.ok ? 'ok' : 'bad')}>{v.words} kelime · ~{v.est} sn {v.ok ? '✓ sığıyor' : `✗ uzun (en çok ~${v.max} kelime)`}</span></div>
              <Field label="Seslendirme metni" wide><textarea rows={2} value={s.dialogue} onChange={(e) => upd(s.id, { dialogue: e.target.value })} /></Field>
              <div className="grid3">
                <Field label="Konuşmacı karakter"><input value={s.speaker} onChange={(e) => upd(s.id, { speaker: e.target.value })} /></Field>
                <Field label="Duygu tonu"><input value={s.emotion} onChange={(e) => upd(s.id, { emotion: e.target.value })} /></Field>
                <Field label="Konuşma hızı"><select value={s.pace} onChange={(e) => upd(s.id, { pace: e.target.value as Pace })}>{PACES.map((x) => <option key={x}>{x}</option>)}</select></Field>
                <Field label="Arka plan müziği" wide><input value={s.music} onChange={(e) => upd(s.id, { music: e.target.value })} /></Field>
                <Field label="Ses efektleri"><input value={s.sfx} onChange={(e) => upd(s.id, { sfx: e.target.value })} /></Field>
              </div>
            </article>
          )
        })}
      </div>
      <section className="panel"><h3>Müzik üretim promptu</h3><p className="muted">{tone.bpm} BPM · {tone.music}</p><pre className="pre">{musicPrompt(p)}</pre><CopyButton text={musicPrompt(p)} /></section>
      <div className="form-act"><button className="btn primary lg" onClick={() => go('edit')}>Montaj planına geç →</button></div>
    </>
  )
}
