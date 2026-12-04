import { useState, type ReactNode } from 'react'
import { copyText } from '../lib'
import { useStudio } from '../store'
import { statusLabel } from '../engine/data'
import type { PageKey, Status } from '../types'

const ICONS: Record<string, string> = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  ideas: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  new: 'M12 5v14M5 12h14',
  script: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  storyboard: 'M3 5h8v6H3zM13 5h8v6h-8zM3 13h8v6H3zM13 13h8v6h-8z',
  video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  visuals: 'M4 4h16v16H4zM4 15l5-5 4 4 3-3 4 4M9 8.5h.01',
  audio: 'M9 18V6l10-2v12M9 18a3 3 0 1 1-3-3M19 16a3 3 0 1 1-3-3',
  edit: 'M3 7h18M3 12h18M3 17h18M8 5v4M15 10v4M11 15v4',
  projects: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-2-4-2 .5-1.5-1.2L15 4h-4l-.5 2.3L9 7.5 7 7l-2 4 2 1v1l-2 1 2 4 2-.5 1.5 1.2L11 20h4l.5-2.3 1.5-1.2 2 .5 2-4-2-1z',
  copy: 'M9 9h11v11H9zM5 15V4h11',
  check: 'M5 12l5 5 9-10',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  grip: 'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14', upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  play: 'M7 4l13 8-13 8z', sparkle: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', plus: 'M12 5v14M5 12h14',
}
export const Icon = ({ name, size = 18 }: { name: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[name] ?? ''} /></svg>
)

export function CopyButton({ text, label = 'Kopyala', small }: { text: string; label?: string; small?: boolean }) {
  const [ok, setOk] = useState(false)
  const { toast } = useStudio()
  return (
    <button className={'btn ' + (small ? 'sm ' : '') + (ok ? 'ok' : 'ghost')} onClick={async () => {
      if (await copyText(text)) { setOk(true); toast('Panoya kopyalandı'); setTimeout(() => setOk(false), 1600) } else toast('Kopyalanamadı — metni elle seçin')
    }}>
      <Icon name={ok ? 'check' : 'copy'} size={15} /> {ok ? 'Kopyalandı' : label}
    </button>
  )
}

export function StatusPill({ status }: { status: Status }) {
  return <span className={'pill st-' + status}>{statusLabel(status)}</span>
}

export function ModeBadge() {
  const { settings, go } = useStudio()
  return (
    <button className={'mode ' + settings.mode} onClick={() => go('settings')} title="Ayarlar'da değiştir">
      <i /> {settings.mode === 'demo' ? 'DEMO MODU · şablon üretimi' : 'GERÇEK ÜRETİM MODU'}
    </button>
  )
}

export function Empty({ title, text, action, to }: { title: string; text: string; action?: string; to?: PageKey }) {
  const { go } = useStudio()
  return (
    <div className="empty"><div className="empty-ic"><Icon name="video" size={34} /></div><h3>{title}</h3><p>{text}</p>
      {action && to && <button className="btn primary" onClick={() => go(to)}>{action}</button>}</div>
  )
}

export function Field({ label, hint, children, wide }: { label: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return <label className={'field' + (wide ? ' wide' : '')}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

export function PageHead({ kicker, title, sub, right }: { kicker: string; title: string; sub?: string; right?: ReactNode }) {
  return <header className="phead"><div><div className="kicker">{kicker}</div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{right && <div className="phead-r">{right}</div>}</header>
}
