import { useMemo } from 'react'
import { useStudio } from '../store'
import { CopyButton, Empty, PageHead } from '../components/ui'
import { ProjectBar } from '../components/ProjectBar'
import { videoPrompts } from '../engine/prompts'

export function VideoPrompts() {
  const { active, advance, toast, go } = useStudio()
  const clips = useMemo(() => (active ? videoPrompts(active) : []), [active])
  if (!active) return <Empty title="Aktif proje yok" text="Video promptları için bir proje seç." action="Fikirlere git" to="ideas" />
  const all = clips.map((c) => c.text).join('\n\n' + '='.repeat(40) + '\n\n')
  return (
    <>
      <PageHead kicker="AI Video Promptları" title="Gemini video promptları" sub="Her prompt en fazla 10 saniyelik tek klip için hazırlanır. 10 sn'yi aşan sahneler otomatik parçalanır ve her parçaya devamlılık komutu eklenir."
        right={<CopyButton text={all} label="Tümünü kopyala" />} />
      <ProjectBar />
      <div className="note">Bu promptlar <b>kopyala-yapıştır</b> içindir: Gemini/Veo'da kendin çalıştırırsın. Uygulama video üretmez; Veo API bağlantısı henüz yapılandırılmadı. {clips.length} klip · toplam {clips.reduce((a, c) => a + c.seconds, 0)} sn.</div>
      <div className="clips">
        {clips.map((c) => (
          <article key={c.key} className="clip">
            <header><div><span className="badge">{c.label}</span><small>{c.seconds} sn{c.parts > 1 ? ` · devamlılık parçası ${c.part}/${c.parts}` : ''}</small></div><CopyButton text={c.text} /></header>
            <pre>{c.text}</pre>
          </article>
        ))}
      </div>
      <div className="form-act"><button className="btn primary lg" onClick={() => { advance('promptlar'); toast('Durum: Video promptları hazır'); go('audio') }}>Promptlar hazır · Ses ve müziğe geç →</button></div>
    </>
  )
}
