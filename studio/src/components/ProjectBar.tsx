import { useStudio } from '../store'
import { STATUSES } from '../engine/data'
import { ModeBadge } from './ui'
import type { Status } from '../types'

export function ProjectBar() {
  const { active, updateActive } = useStudio()
  if (!active) return null
  return (
    <div className="pbar">
      <input className="pbar-title" value={active.brief.title} placeholder="Proje adı" aria-label="Proje adı"
        onChange={(e) => updateActive((p) => ({ ...p, brief: { ...p.brief, title: e.target.value } }))} />
      <select value={active.status} aria-label="Proje durumu" onChange={(e) => updateActive((p) => ({ ...p, status: e.target.value as Status }))}>
        {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
      <ModeBadge />
    </div>
  )
}
