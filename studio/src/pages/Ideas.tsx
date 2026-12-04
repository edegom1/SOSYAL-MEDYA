import { useStudio } from '../store'
import { IDEAS, TONES } from '../engine/data'
import { Icon, PageHead } from '../components/ui'
import { briefFromIdea, createProject, emptyBrief } from '../engine/generate'
import { setDraft } from '../lib'

export function Ideas() {
  const { go, addProject, settings, toast } = useStudio()
  return (
    <>
      <PageHead kicker="Reklam Fikirleri" title="Hazır reklam fikirleri" sub="Bir fikirle başla ya da kendi fikrini yaz. 'Üret' senaryo ve sahneleri hemen oluşturur." />
      <div className="cards">
        {IDEAS.map((i, n) => (
          <article key={i.id} className="idea">
            <div className="idea-top"><span className="num">0{n + 1}</span><span className="pill">{TONES[i.tone].label}</span></div>
            <h3>{i.title}</h3>
            <p className="concept">{i.concept}</p>
            <dl>
              <div><dt>Hedef platform</dt><dd>{i.platformLabel}</dd></div>
              <div><dt>Tahmini süre</dt><dd>~{i.duration} saniye · {i.duration / 10} video parçası</dd></div>
              <div><dt>Hedef kitle</dt><dd>{i.audience}</dd></div>
              <div><dt>Reklamın amacı</dt><dd>{i.goal}</dd></div>
            </dl>
            <div className="idea-act">
              <button className="btn primary" onClick={() => { addProject(createProject(briefFromIdea(i, settings.brand))); toast('Proje oluşturuldu'); go('script') }}><Icon name="sparkle" size={16} /> Üret</button>
              <button className="btn ghost" onClick={() => { setDraft(briefFromIdea(i, settings.brand)); go('new') }}>Formda düzenle</button>
            </div>
          </article>
        ))}
        <article className="idea custom">
          <div className="idea-top"><span className="num">+</span></div>
          <h3>Kendi fikrini yaz</h3>
          <p className="concept">Ürün, sorun ve çözümünü yaz; sistem karakter, sahne ve prompt akışını senin için kursun.</p>
          <div className="idea-act"><button className="btn primary" onClick={() => { setDraft(emptyBrief(settings.brand)); go('new') }}><Icon name="plus" size={16} /> Özel fikir başlat</button></div>
        </article>
      </div>
    </>
  )
}
