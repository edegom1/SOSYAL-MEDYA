import { useStudio } from '../store'
import { CopyButton, Empty, Icon, PageHead } from '../components/ui'
import { ProjectBar } from '../components/ProjectBar'
import { capcutSteps, editPlan, exportMarkdown, socialPack, voiceCheck } from '../engine/prompts'
import { fmt, withTimes } from '../engine/generate'
import { TONES } from '../engine/data'
import { download, slugify } from '../lib'

export function EditPlan() {
  const { active, advance, updateActive, toast, go } = useStudio()
  if (!active) return <Empty title="Aktif proje yok" text="Montaj planı için bir proje seç." action="Fikirlere git" to="ideas" />
  const p = active
  const rows = editPlan(p)
  const timed = withTimes(p.scenes)
  const total = timed.at(-1)?.end ?? 1
  const sp = socialPack(p)
  const pct = (n: number) => `${(n / total) * 100}%`
  return (
    <>
      <PageHead kicker="Montaj Planı" title="Montaj planı ve paylaşım paketi" sub="CapCut veya benzeri programda adım adım uygulanabilir plan."
        right={<><button className="btn ghost" onClick={() => download(`${slugify(p.brief.title)}.md`, exportMarkdown(p), 'text/markdown')}><Icon name="download" size={15} /> Markdown indir</button>
          <button className="btn ghost" onClick={() => download(`${slugify(p.brief.title)}.json`, JSON.stringify(p, null, 2), 'application/json')}><Icon name="download" size={15} /> JSON indir</button></>} />
      <ProjectBar />
      <section className="panel">
        <h3>Zaman çizelgesi <small>{fmt(total)} · {p.brief.platform}</small></h3>
        <div className="tracks">
          <div className="axis">{timed.map(({ end }) => <i key={end} style={{ left: pct(end) }}>{fmt(end)}</i>)}</div>
          {([
            ['Video', (s: typeof p.scenes[number], i: number) => `S${i + 1} ${s.title}`],
            ['Ses', (s: typeof p.scenes[number]) => (s.dialogue ? `~${voiceCheck(s).est} sn` : '—')],
            ['Yazı', (s: typeof p.scenes[number]) => s.onScreen || '—'],
            ['Müzik', (s: typeof p.scenes[number]) => s.music.split('—')[0]],
          ] as const).map(([name, fn]) => (
            <div className="track" key={name}><span className="tn">{name}</span>
              <div className="lane">{timed.map(({ scene: s, start }, i) => <div key={s.id} className={'blk-' + name} style={{ left: pct(start), width: pct(s.duration) }} title={fn(s, i)}>{fn(s, i)}</div>)}</div></div>
          ))}
        </div>
      </section>
      <section className="panel scroll">
        <table className="tbl"><thead><tr><th>Sahne</th><th>Süre</th><th>Geçiş</th><th>Ses</th><th>Altyazı / yazı</th><th>Efekt</th><th>Müzik zamanlaması</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.scene}><td><b>{r.scene}.</b> {r.title}</td><td>{fmt(r.start)}–{fmt(r.end)}</td><td>{r.transition}</td><td>{r.voice}</td><td>{r.subtitle}</td><td>{r.effect}</td><td>{r.music}</td></tr>)}</tbody></table>
      </section>
      <section className="panel"><h3>CapCut uygulama adımları</h3><ol className="steps">{capcutSteps(p).map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="muted">Renk: {TONES[p.brief.tone].grade}.</p></section>
      <h2 className="sub">Sosyal medya paylaşım paketi</h2>
      <div className="social">
        {([['TikTok açıklaması', sp.tiktok], ['Instagram Reels açıklaması', sp.reels], ['YouTube Shorts başlığı', sp.shorts], ['Hashtag önerileri', sp.hashtags.join(' ')], ['Kapak görseli metni', sp.coverText], ['CTA önerileri', sp.ctas.join('\n')]] as const).map(([t, v]) => (
          <article key={t} className="soc"><header><b>{t}</b><CopyButton text={v} small /></header><pre>{v}</pre></article>
        ))}
      </div>
      <div className="form-act">
        <button className="btn ghost lg" onClick={() => { advance('montaj'); toast('Durum: Montaj bekliyor') }}>Montaja gönder</button>
        <button className="btn primary lg" onClick={() => { updateActive((x) => ({ ...x, status: 'tamam' })); toast('Reklam tamamlandı'); go('projects') }}>Tamamlandı olarak işaretle</button>
      </div>
    </>
  )
}
