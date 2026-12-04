import { useState } from 'react'
import { StudioProvider, useStudio } from './store'
import { Sidebar } from './components/Sidebar'
import { Home } from './pages/Home'
import { Ideas } from './pages/Ideas'
import { NewAd } from './pages/NewAd'
import { ScriptStudio } from './pages/Script'
import { Storyboard } from './pages/Storyboard'
import { VideoPrompts } from './pages/VideoPrompts'
import { Visuals } from './pages/Visuals'
import { AudioStudio } from './pages/Audio'
import { EditPlan } from './pages/Edit'
import { Projects } from './pages/Projects'
import { SettingsPage } from './pages/Settings'
import { Icon } from './components/ui'
import type { PageKey } from './types'

const PAGES: Record<PageKey, () => React.JSX.Element> = {
  home: Home, ideas: Ideas, new: NewAd, script: ScriptStudio, storyboard: Storyboard, video: VideoPrompts,
  visuals: Visuals, audio: AudioStudio, edit: EditPlan, projects: Projects, settings: SettingsPage,
}

function Shell() {
  const { page, toasts } = useStudio()
  const [open, setOpen] = useState(false)
  const Page = PAGES[page]
  return (
    <div className="app">
      <button className="burger" aria-label="Menü" onClick={() => setOpen((o) => !o)}><Icon name="storyboard" /></button>
      <Sidebar open={open} onClose={() => setOpen(false)} />
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <main key={page} className="main"><Page /></main>
      <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className="toast">{t.msg}</div>)}</div>
    </div>
  )
}
export default function App() { return <StudioProvider><Shell /></StudioProvider> }
