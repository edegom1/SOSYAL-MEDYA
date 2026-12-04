import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { PageKey, Project, Settings, Status } from './types'
import { statusIndex } from './engine/data'

const KEY = 'e4studio.v1'
interface Persisted { projects: Project[]; activeId: string | null; settings: Settings }
const DEFAULT_SETTINGS: Settings = { mode: 'demo', textProvider: 'demo', imageProvider: 'manual', videoProvider: 'manual', geminiModel: 'gemini-2.5-flash', brand: '4E Yazılım' }

function load(): Persisted {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (raw && Array.isArray(raw.projects)) return { projects: raw.projects, activeId: raw.activeId ?? null, settings: { ...DEFAULT_SETTINGS, ...raw.settings } }
  } catch { /* bozuk kayıt: sıfırdan başla */ }
  return { projects: [], activeId: null, settings: DEFAULT_SETTINGS }
}

interface Ctx {
  projects: Project[]
  active: Project | null
  settings: Settings
  page: PageKey
  go: (p: PageKey) => void
  addProject: (p: Project) => void
  updateProject: (id: string, fn: (p: Project) => Project) => void
  updateActive: (fn: (p: Project) => Project) => void
  advance: (s: Status) => void
  setActive: (id: string | null) => void
  deleteProject: (id: string) => void
  importProjects: (ps: Project[]) => void
  setSettings: (s: Partial<Settings>) => void
  toast: (msg: string) => void
  toasts: { id: number; msg: string }[]
  saved: boolean
}
const C = createContext<Ctx | null>(null)
export const useStudio = () => { const c = useContext(C); if (!c) throw new Error('StudioProvider yok'); return c }

const PAGES: PageKey[] = ['home', 'ideas', 'new', 'script', 'storyboard', 'video', 'visuals', 'audio', 'edit', 'projects', 'settings']
const pageFromHash = (): PageKey => { const h = location.hash.replace('#/', '') as PageKey; return PAGES.includes(h) ? h : 'home' }

export function StudioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Persisted>(load)
  const [page, setPage] = useState<PageKey>(pageFromHash)
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([])
  const [saved, setSaved] = useState(true)
  const tid = useRef(0)

  useEffect(() => {
    setSaved(false)
    const t = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(data)); setSaved(true) } catch { setSaved(false) }
    }, 250)
    return () => clearTimeout(t)
  }, [data])
  useEffect(() => { const f = () => setPage(pageFromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])

  const go = useCallback((p: PageKey) => { location.hash = '#/' + p; setPage(p); window.scrollTo({ top: 0 }) }, [])
  const toast = useCallback((msg: string) => {
    const id = ++tid.current
    setToasts((t) => [...t, { id, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600)
  }, [])
  const addProject = useCallback((p: Project) => setData((d) => ({ ...d, projects: [p, ...d.projects], activeId: p.id })), [])
  const updateProject = useCallback((id: string, fn: (p: Project) => Project) =>
    setData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === id ? { ...fn(p), updatedAt: new Date().toISOString() } : p)) })), [])
  const updateActive = useCallback((fn: (p: Project) => Project) => setData((d) => ({
    ...d, projects: d.projects.map((p) => (p.id === d.activeId ? { ...fn(p), updatedAt: new Date().toISOString() } : p)),
  })), [])
  const advance = useCallback((s: Status) => updateActive((p) => (statusIndex(s) > statusIndex(p.status) ? { ...p, status: s } : p)), [updateActive])
  const setActive = useCallback((id: string | null) => setData((d) => ({ ...d, activeId: id })), [])
  const deleteProject = useCallback((id: string) => setData((d) => ({ ...d, projects: d.projects.filter((p) => p.id !== id), activeId: d.activeId === id ? null : d.activeId })), [])
  const importProjects = useCallback((ps: Project[]) => setData((d) => {
    const ids = new Set(d.projects.map((p) => p.id))
    return { ...d, projects: [...ps.filter((p) => !ids.has(p.id)), ...d.projects] }
  }), [])
  const setSettings = useCallback((s: Partial<Settings>) => setData((d) => ({ ...d, settings: { ...d.settings, ...s } })), [])

  const active = useMemo(() => data.projects.find((p) => p.id === data.activeId) ?? null, [data])
  const value: Ctx = { projects: data.projects, active, settings: data.settings, page, go, addProject, updateProject, updateActive, advance, setActive, deleteProject, importProjects, setSettings, toast, toasts, saved }
  return <C.Provider value={value}>{children}</C.Provider>
}
