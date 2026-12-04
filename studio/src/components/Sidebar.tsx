import { useStudio } from '../store'
import { Icon } from './ui'
import type { PageKey } from '../types'

const NAV: { key: PageKey; label: string }[] = [
  { key: 'home', label: 'Ana Sayfa' }, { key: 'ideas', label: 'Reklam Fikirleri' }, { key: 'new', label: 'Yeni Reklam Oluştur' },
  { key: 'script', label: 'Senaryo Stüdyosu' }, { key: 'storyboard', label: 'Storyboard' }, { key: 'video', label: 'AI Video Promptları' },
  { key: 'visuals', label: 'Görsel Stüdyosu' }, { key: 'audio', label: 'Seslendirme ve Müzik' }, { key: 'edit', label: 'Montaj Planı' },
  { key: 'projects', label: 'Projelerim' }, { key: 'settings', label: 'Ayarlar' },
]

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { page, go, active, saved, projects } = useStudio()
  return (
    <aside className={'side' + (open ? ' open' : '')}>
      <div className="brand"><div className="logo">4E</div><div><b>4E YAZILIM</b><small>AI REKLAM STÜDYOSU</small></div></div>
      <nav>
        {NAV.map((n, i) => (
          <button key={n.key} className={page === n.key ? 'on' : ''} onClick={() => { go(n.key); onClose() }}>
            <Icon name={n.key} /><span>{n.label}</span>
            {n.key === 'projects' && <em>{projects.length}</em>}
            {i === 2 && <u />}
          </button>
        ))}
      </nav>
      <div className="side-foot">
        <small>Aktif proje</small>
        <b>{active ? (active.brief.title || 'Adsız') : 'Seçili proje yok'}</b>
        <span className={'save ' + (saved ? 'ok' : '')}>{saved ? '● Kaydedildi' : '○ Kaydediliyor…'}</span>
      </div>
    </aside>
  )
}
