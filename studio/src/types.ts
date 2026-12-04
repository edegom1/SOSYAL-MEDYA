export type Status = 'taslak' | 'senaryo' | 'storyboard' | 'gorseller' | 'promptlar' | 'montaj' | 'tamam'
export type Tone = 'samimi' | 'premium' | 'komik' | 'duygusal' | 'enerjik'
export type Ratio = '9:16' | '16:9' | '1:1'
export type BeatKey = 'hook' | 'problem' | 'turn' | 'solution' | 'proof' | 'cta'
export type Pace = 'Yavaş' | 'Normal' | 'Hızlı'

export interface Brief {
  ideaId: string
  title: string
  brand: string
  product: string
  audience: string
  goal: string
  platform: Ratio
  duration: number
  tone: Tone
  hook: string
  problem: string
  solution: string
  cta: string
  slogan: string
  setting: string
  heroName: string
  heroDesc: string
  useMascot: boolean
  mascotName: string
  mascotDesc: string
}

export interface Script {
  mainIdea: string
  emotion: string
  hook3s: string
  story: string
  offer: string
  closing: string
  cta: string
}

export interface Scene {
  id: string
  beat: BeatKey
  title: string
  duration: number
  visual: string
  cameraAngle: string
  cameraMove: string
  characterAction: string
  onScreen: string
  dialogue: string
  speaker: string
  emotion: string
  pace: Pace
  sfx: string
  music: string
  transition: string
  image?: string
}

export interface Project {
  id: string
  createdAt: string
  updatedAt: string
  status: Status
  brief: Brief
  script: Script
  scenes: Scene[]
  mascotImage?: string
  source: 'demo' | 'gemini'
}

export type Mode = 'demo' | 'live'
export interface Settings {
  mode: Mode
  textProvider: string
  imageProvider: string
  videoProvider: string
  geminiModel: string
  brand: string
}

export type PageKey = 'home' | 'ideas' | 'new' | 'script' | 'storyboard' | 'video' | 'visuals' | 'audio' | 'edit' | 'projects' | 'settings'
