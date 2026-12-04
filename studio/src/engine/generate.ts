import { BEAT_DEFAULTS, BEAT_NAMES, BEAT_PLANS, CLIP_MAX, TONES, ideaById, type BeatText, type IdeaDef } from './data'
import type { BeatKey, Brief, Project, Scene, Script } from '../types'

export const DEFAULT_HERO = 'a friendly 35-year-old Turkish small business owner, short dark hair, light stubble, navy blue shirt with rolled sleeves, warm brown eyes'
export const DEFAULT_MASCOT = 'a small round friendly robot named Eko, glossy white body, big cyan LED eyes, a glowing "4E" badge on its chest, tiny antenna, expressive eyebrows'

let counter = 0
export const uid = (p = 'x') => `${p}${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

export function emptyBrief(brand = '4E Yazılım'): Brief {
  return {
    ideaId: 'ozel', title: '', brand, product: '', audience: '', goal: '', platform: '9:16', duration: 30, tone: 'samimi',
    hook: '', problem: '', solution: '', cta: '', slogan: '', setting: '', heroName: 'Murat', heroDesc: DEFAULT_HERO,
    useMascot: false, mascotName: 'Eko', mascotDesc: DEFAULT_MASCOT,
  }
}

export function briefFromIdea(idea: IdeaDef, brand = '4E Yazılım'): Brief {
  return {
    ...emptyBrief(brand), ideaId: idea.id, title: idea.title, product: idea.product, audience: idea.audience, goal: idea.goal,
    platform: idea.platform, duration: idea.duration, tone: idea.tone, hook: idea.hook, problem: idea.problem, solution: idea.solution,
    cta: idea.cta, slogan: idea.slogan, setting: idea.setting, heroName: idea.heroName, heroDesc: idea.heroDesc,
  }
}

const lc = (s: string) => (s ? s.charAt(0).toLocaleLowerCase('tr') + s.slice(1) : s)
const trim = (s: string) => s.trim().replace(/[.\s]+$/, '')

/** Kullanıcının kendi fikri için genel (şablon) sahne metinleri. */
function genericBeats(b: Brief): Record<BeatKey, BeatText> {
  const hn = b.heroName || 'Murat'
  const mn = b.mascotName || 'Eko'
  const setting = b.setting || 'işyeri'
  const problem = trim(b.problem) || 'işleri yetiştirmeye çalışmak'
  const solution = trim(b.solution) || 'işinizi kolaylaştıran bir çözüm'
  const hook = b.hook || 'İşinizi büyütmenin daha kolay bir yolu olsaydı?'
  const slogan = b.slogan || 'Fikriniz, 4E Yazılım ile hayata geçsin.'
  const cta = trim(b.cta) || '4E Yazılım ile iletişime geçin'
  const tone = TONES[b.tone]
  return {
    hook: { visual: `${setting}. ${hn} yorgun ve bunalmış görünüyor; ekranda dikkat çeken soru belirir.`, characterAction: `${hn} kameraya yaklaşırken derin bir nefes alır.`, onScreen: hook, dialogue: hook },
    problem: { visual: `Her gün tekrar eden sorun: ${problem}. Hızlı detay kesmeleri: saat, telefon, ekran.`, characterAction: `${hn} telefona ve saate bakar, alnını ovuşturur.`, onScreen: 'Her gün aynı sorun', dialogue: `Her gün aynı döngü: ${problem}. Zaman gidiyor, müşteri gidiyor.` },
    turn: b.useMascot
      ? { visual: `${mn} ekranda parlayarak belirir. Işık soğuktan sıcağa döner.`, characterAction: `${mn} göz kırpar; ${hn} ilk kez gülümser.`, onScreen: 'Daha kolay bir yol var', dialogue: 'Sonra fark ettiniz: bunun çok daha kolay bir yolu var.' }
      : { visual: 'Telefonda bir 4E Yazılım bildirimi yanar. Işık soğuktan sıcağa döner.', characterAction: `${hn} bildirime dokunur ve ilk kez gülümser.`, onScreen: 'Daha kolay bir yol var', dialogue: 'Sonra fark ettiniz: bunun çok daha kolay bir yolu var.' },
    solution: { visual: `${b.product || '4E Yazılım çözümü'} devreye girer. Temiz modern arayüz laptop ve telefon ekranında animasyonla belirir.${b.useMascot ? ` ${mn} özellikleri gösterir.` : ''}`, characterAction: `${hn} birkaç dokunuşla işi tamamlar.`, onScreen: b.product || '4E Yazılım', dialogue: `${b.brand} ile ${lc(solution)}.` },
    proof: { visual: `Birkaç hafta sonra: ${hn} rahat, işler akıyor, müşteriler memnun. Parlak sıcak ışık.`, characterAction: `${hn} gülümseyerek müşteriyle konuşur.`, onScreen: 'İşler akıyor', dialogue: tone.proofLine },
    cta: { visual: `Temiz marka arka planında ${b.brand} logosu ve slogan belirir.${b.useMascot ? ` ${mn} el sallar.` : ''}`, characterAction: `${hn} kameraya selam verir.`, onScreen: slogan, dialogue: `${slogan} ${b.brand}. ${cta}.` },
  }
}

function buildScript(b: Brief, beats: Record<BeatKey, BeatText>, idea?: IdeaDef): Script {
  const tone = TONES[b.tone]
  return {
    mainIdea: idea?.mainIdea ?? `${b.heroName || 'Murat'}, "${trim(b.problem)}" derdiyle uğraşan bir işletme sahibidir; ${b.brand} çözümüyle bu sorun ${b.duration} saniyede çözülür.`,
    emotion: idea?.emotion ?? tone.emotion,
    hook3s: beats.hook.dialogue,
    story: `${beats.hook.visual} → ${beats.problem.visual} → ${beats.solution.visual}`.replace(/\.\s*→/g, ' →'),
    offer: `${b.product}: ${trim(b.solution)}.`,
    closing: `"${b.slogan}" — ${b.brand}`,
    cta: trim(b.cta),
  }
}

export function buildScenes(b: Brief): { scenes: Scene[]; script: Script } {
  const idea = ideaById(b.ideaId)
  const beats = idea && idea.id === b.ideaId ? mergeIdea(idea, b) : genericBeats(b)
  const total = Math.round(b.duration / CLIP_MAX)
  const plan = BEAT_PLANS[Math.min(6, Math.max(2, total))]
  const tone = TONES[b.tone]
  const speaker = idea?.speaker ?? 'Anlatıcı'
  const scenes: Scene[] = plan.map((beat) => {
    const t = beats[beat]
    const d = BEAT_DEFAULTS[beat]
    return {
      id: uid('s'), beat, title: BEAT_NAMES[beat], duration: CLIP_MAX,
      visual: t.visual, cameraAngle: t.cameraAngle ?? d.cameraAngle, cameraMove: t.cameraMove ?? d.cameraMove,
      characterAction: t.characterAction, onScreen: t.onScreen, dialogue: t.dialogue, speaker,
      emotion: t.emotion ?? tone.emotion, pace: tone.pace, sfx: t.sfx ?? d.sfx, music: `${d.music} — ${tone.music}`, transition: beat === 'cta' ? d.transition : `${tone.transition}`,
    }
  })
  return { scenes, script: buildScript(b, beats, idea) }
}

/** Hazır fikir, kullanıcı formda hook/cta/slogan vb. alanları değiştirdiyse sahne metnine yansıtır. */
function mergeIdea(idea: IdeaDef, b: Brief): Record<BeatKey, BeatText> {
  const out = JSON.parse(JSON.stringify(idea.beats)) as Record<BeatKey, BeatText>
  if (b.hook && b.hook !== idea.hook) { out.hook.dialogue = b.hook; out.hook.onScreen = b.hook }
  if (b.slogan !== idea.slogan || b.cta !== idea.cta) {
    const slogan = b.slogan || idea.slogan, cta = trim(b.cta || idea.cta)
    out.cta.onScreen = slogan
    out.cta.dialogue = `${slogan} ${cta}.`
  }
  return out
}

export function createProject(brief: Brief): Project {
  const { scenes, script } = buildScenes(brief)
  const now = new Date().toISOString()
  return { id: uid('p'), createdAt: now, updatedAt: now, status: 'senaryo', brief, script, scenes, source: 'demo' }
}

export const totalDuration = (scenes: Scene[]) => scenes.reduce((a, s) => a + s.duration, 0)
export function withTimes(scenes: Scene[]) {
  let t = 0
  return scenes.map((s) => { const r = { scene: s, start: t, end: t + s.duration }; t += s.duration; return r })
}
export const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.round(sec % 60)).padStart(2, '0')}`

export function move<T>(arr: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) return arr
  const a = arr.slice(); const [x] = a.splice(from, 1); a.splice(to, 0, x); return a
}

export function newScene(brief: Brief): Scene {
  const d = BEAT_DEFAULTS.solution, tone = TONES[brief.tone]
  return { id: uid('s'), beat: 'solution', title: 'Yeni sahne', duration: CLIP_MAX, visual: '', cameraAngle: d.cameraAngle, cameraMove: d.cameraMove, characterAction: '', onScreen: '', dialogue: '', speaker: 'Anlatıcı', emotion: tone.emotion, pace: tone.pace, sfx: d.sfx, music: tone.music, transition: tone.transition }
}
