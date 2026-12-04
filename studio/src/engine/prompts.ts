import { CLIP_MAX, RATIOS, TONES } from './data'
import { DEFAULT_HERO, DEFAULT_MASCOT, fmt, withTimes } from './generate'
import type { Project, Scene } from '../types'

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length
/** Doğal Türkçe konuşma ≈ 2,3 kelime/sn (Yavaş 1,9 · Hızlı 2,7). */
export const wordsPerSec = (pace: Scene['pace']) => (pace === 'Yavaş' ? 1.9 : pace === 'Hızlı' ? 2.7 : 2.3)
export function voiceCheck(s: Scene) {
  const words = wordCount(s.dialogue), rate = wordsPerSec(s.pace)
  const est = words / rate
  return { words, est: Math.round(est * 10) / 10, ok: est <= s.duration - 0.5, max: Math.floor((s.duration - 0.5) * rate) }
}

export const isNarrator = (speaker: string) => /^anlatıcı/i.test(speaker.trim())

export function characterLock(p: Project) {
  const b = p.brief
  const lines = [`MAIN CHARACTER: ${b.heroName || 'Murat'} — ${b.heroDesc.trim() || DEFAULT_HERO}.`]
  if (b.useMascot) lines.push(`MASCOT: ${b.mascotName || 'Eko'} — ${b.mascotDesc.trim() || DEFAULT_MASCOT}.${p.mascotImage ? ' (Use the attached mascot reference image as ground truth.)' : ''}`)
  lines.push('Keep the exact same face, hairstyle/fur, outfit, body proportions, colors and logo placement in every scene. Never redesign characters between clips.')
  return lines.join('\n')
}

export function styleLock(p: Project) {
  const t = TONES[p.brief.tone]
  return `VISUAL STYLE (constant across all scenes): ${t.styleEn}. Aspect ratio ${RATIOS[p.brief.platform].en}. Brand palette: deep navy, electric cyan, white. Photorealistic, 24 fps, commercial-grade.`
}

/** Sahneyi ≤10 sn'lik video parçalarına böler (Gemini/Veo tek klip sınırı). */
export function clipParts(s: Scene) {
  const n = Math.max(1, Math.ceil(s.duration / CLIP_MAX))
  const base = s.duration / n
  const sentences = s.dialogue.match(/[^.!?]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) ?? []
  return Array.from({ length: n }, (_, i) => {
    const per = Math.ceil(sentences.length / n)
    const text = n === 1 ? s.dialogue : sentences.slice(i * per, (i + 1) * per).join(' ')
    return { index: i + 1, total: n, from: Math.round(i * base * 10) / 10, to: Math.round((i + 1) * base * 10) / 10, dialogue: text }
  })
}

export interface ClipPrompt { key: string; scene: number; part: number; parts: number; label: string; seconds: number; text: string }

export function videoPrompts(p: Project): ClipPrompt[] {
  const timed = withTimes(p.scenes)
  const out: ClipPrompt[] = []
  timed.forEach(({ scene: s, start }, si) => {
    const next = p.scenes[si + 1]
    const prev = p.scenes[si - 1]
    clipParts(s).forEach((part) => {
      const last = part.index === part.total
      const first = part.index === 1
      const dur = part.to - part.from
      const lines: string[] = [
        `GEMINI VIDEO PROMPT — Scene ${si + 1}/${p.scenes.length}${part.total > 1 ? `, part ${part.index}/${part.total}` : ''} — ${dur} seconds — ${RATIOS[p.brief.platform].en}`,
        '',
        'CONTINUITY:',
        first
          ? (prev ? `This clip directly follows scene ${si}. Same location logic, wardrobe, time of day and lighting as the end of the previous clip, unless the action below says otherwise. Previous scene ended with: "${prev.visual.slice(0, 160)}"` : 'This is the opening shot. Establish the characters, wardrobe and location exactly as described.')
          : `This is a continuation of the same shot (part ${part.index - 1} → ${part.index}). Start on the exact last frame of the previous part; do not change character, camera position logic, wardrobe, lighting or background.`,
        '',
        characterLock(p),
        styleLock(p),
        '',
        `SCENE & COMPOSITION: ${s.visual}`,
        `CAMERA: ${s.cameraAngle}. Movement: ${s.cameraMove}. Keep the subject framed with safe margins for later titles.`,
        `CHARACTER ACTION (${part.from}–${part.to}s of this scene): ${s.characterAction} Time it as: ${Math.round(dur * 0.3)}s setup, ${Math.round(dur * 0.5)}s main action, ${dur - Math.round(dur * 0.3) - Math.round(dur * 0.5)}s settle into the end pose.`,
        part.dialogue
          ? (isNarrator(s.speaker)
            ? `VOICEOVER (natural Turkish, ${s.speaker}, emotion: ${s.emotion}, pace: ${s.pace.toLowerCase()}). Off-screen narration: no character speaks on camera, no mouth movement; the voice is recorded separately and added in post:\n"${part.dialogue}"`
            : `DIALOGUE (speak in natural Turkish, ${s.speaker}, emotion: ${s.emotion}, pace: ${s.pace.toLowerCase()}; lip movements must be synchronized with the speech):\n"${part.dialogue}"`)
          : 'DIALOGUE: none in this clip (ambient audio only).',
        `AUDIO: ${s.sfx}. Background music: ${s.music}.`,
        'ON-SCREEN TEXT: do NOT generate any text, subtitles, captions, logos or watermarks inside the video. Titles are added in post-production.',
        last
          ? (next ? `TRANSITION OUT: end the clip so it can cut into the next scene (${s.transition}). Next scene opens with: "${next.visual.slice(0, 160)}". End on a clean, stable pose.` : 'TRANSITION OUT: final clip; end on a clean stable frame and hold the last half second for the logo card.')
          : 'TRANSITION OUT: no cut; end mid-action on a stable, well-lit frame so the next part can continue seamlessly.',
        'AVOID: distorted hands, extra fingers, morphing or changing faces, outfit changes, text artifacts, flicker, sudden lighting jumps.',
      ]
      out.push({ key: `${s.id}-${part.index}`, scene: si + 1, part: part.index, parts: part.total, label: `Sahne ${si + 1}${part.total > 1 ? ` · Parça ${part.index}/${part.total}` : ''} · ${fmt(start + part.from)}–${fmt(start + part.to)}`, seconds: dur, text: lines.join('\n') })
    })
  })
  return out
}

export interface ImagePrompt { sections: { label: string; text: string }[]; negative: string; text: string }
export function imagePrompt(p: Project, s: Scene, index: number): ImagePrompt {
  const t = TONES[p.brief.tone]
  const sections = [
    { label: 'Karakter tasarımı', text: characterLock(p).replace(/\n/g, ' ') },
    { label: 'Mekân', text: p.brief.setting ? `${p.brief.setting}. ${s.visual}` : s.visual },
    { label: 'Işık', text: `${t.styleEn.split(',').slice(1, 3).join(',').trim() || 'cinematic lighting'}; ${s.beat === 'problem' ? 'cooler, slightly underexposed' : s.beat === 'proof' || s.beat === 'solution' ? 'bright warm light' : 'balanced commercial lighting'}` },
    { label: 'Kamera', text: `${s.cameraAngle}; ${s.cameraMove} (still frame)` },
    { label: 'Kompozisyon', text: `Keyframe for scene ${index + 1}: ${s.characterAction} Subject placed on the rule of thirds with space for titles.` },
    { label: 'Renk paleti', text: `Deep navy, electric cyan, white accents; grade: ${t.grade}` },
    { label: 'Görsel kalite', text: 'Photorealistic, ultra-detailed, sharp focus, natural skin/fur texture, 8K commercial photography' },
    { label: 'En-boy oranı', text: RATIOS[p.brief.platform].en },
  ]
  const negative = 'blurry, deformed hands, extra fingers, different face, inconsistent outfit, garbled text, watermark, low resolution'
  return { sections, negative, text: sections.map((x) => `${x.label}: ${x.text}`).join('\n') + `\nNEGATIVE: ${negative}` }
}

export function musicPrompt(p: Project) {
  const t = TONES[p.brief.tone]
  const total = p.scenes.reduce((a, s) => a + s.duration, 0)
  return `${total}-second advertising music bed, ${t.bpm} BPM, ${t.music}. Structure follows the ad: quiet intro, rising tension, a short pause at the turning point, full-energy main theme, clean final hit. Instrumental, no vocals, leave mid-frequency space for voiceover.`
}

export interface EditRow { scene: number; start: number; end: number; title: string; transition: string; voice: string; subtitle: string; effect: string; music: string }
export function editPlan(p: Project): EditRow[] {
  return withTimes(p.scenes).map(({ scene: s, start, end }, i) => ({
    scene: i + 1, start, end, title: s.title, transition: s.transition,
    voice: s.dialogue ? `Ses ${fmt(start + 0.5)}'de başlar, ~${voiceCheck(s).est} sn sürer` : 'Seslendirme yok',
    subtitle: s.onScreen ? `"${s.onScreen}" — ${fmt(start + 0.3)}–${fmt(Math.min(end, start + 4))} arası göster` : 'Yazı yok',
    effect: s.beat === 'turn' ? 'Işık patlaması / flash' : s.beat === 'hook' ? 'Hafif zoom-in, ritme kesme' : s.beat === 'cta' ? 'Logo animasyonu ve sönüş' : 'Yumuşak zoom, ritimli kesme',
    music: s.music,
  }))
}

export function capcutSteps(p: Project): string[] {
  const tone = TONES[p.brief.tone], r = RATIOS[p.brief.platform]
  return [
    `CapCut'ta yeni proje aç: oran ${p.brief.platform}, çözünürlük ${r.px}, 30 fps.`,
    'Gemini\'den indirdiğin tüm klipleri içe aktar; dosya adlarını S01, S02 ... diye düzenle (parçalı sahnelerde S02a, S02b).',
    'Klipleri aşağıdaki zaman çizelgesindeki sırayla ana videoya diz; her klibin ilk/son 0,3 sn\'sini kırp.',
    'Seslendirmeyi (kendi sesin veya TTS) ayrı ses kanalına, tabloda yazan saniyelere yerleştir.',
    'Müzik: ayrı kanala ekle; seslendirme sırasında ses seviyesini −12 dB düşür.',
    'Ekran yazılarını "Metin" aracıyla tabloda yazan zamanlarda ekle (güvenli alanda kal).',
    'Geçişleri tablodaki sahne sınırlarına uygula; aynı efekt setini tutarlı kullan.',
    `Renk: ${tone.grade}. Tüm kliplere aynı filtre/ayar kopyalanır.`,
    'Son kare: logo ve slogan; son 2 sn görünür kalsın.',
    'Dışa aktar: H.264 MP4, 1080p, 30 fps, yüksek kalite. Yayın öncesi sesi −14 LUFS civarına çek.',
  ]
}

export function socialPack(p: Project) {
  const b = p.brief
  const tag = (s: string) => '#' + s.replace(/[^\p{L}\p{N}]+/gu, '')
  const tags = [...new Set(['#4EYazılım', '#sosyalmedya', '#yapayzeka', '#dijitalpazarlama', '#kobi', '#reklam', tag(b.title.split(' ').slice(0, 2).join('')), '#içerikstratejisi'])].filter((x) => x.length > 2)
  const hook = p.scenes[0]?.dialogue || b.hook
  const cta = b.cta.replace(/\.$/, '')
  return {
    tiktok: `${hook}\n${b.slogan}\n👉 ${cta}\n${tags.slice(0, 5).join(' ')} #fyp`,
    reels: `${hook}\n\n${b.solution.charAt(0).toLocaleUpperCase('tr') + b.solution.slice(1)}.\n\n${b.slogan}\n👉 ${cta}\n\n${tags.join(' ')}`,
    shorts: `${(b.title || hook).slice(0, 70)} | ${b.brand}`,
    hashtags: tags,
    coverText: (p.scenes[0]?.onScreen || b.hook).slice(0, 40),
    ctas: [cta, `${b.slogan} ${b.brand}`, 'Profildeki bağlantıdan ücretsiz deneyin', 'Yorumlara "DEMO" yaz, sana ulaşalım'],
  }
}

export function exportMarkdown(p: Project): string {
  const b = p.brief, sp = socialPack(p)
  const L: string[] = []
  L.push(`# ${b.title || 'Reklam'}`, `_${b.brand} · ${b.duration} sn · ${b.platform} · ${TONES[b.tone].label} · kaynak: ${p.source === 'gemini' ? 'Gemini ile geliştirildi' : 'demo şablon'}_`, '')
  L.push('## Senaryo', `- **Ana fikir:** ${p.script.mainIdea}`, `- **Duygu:** ${p.script.emotion}`, `- **İlk 3 sn:** ${p.script.hook3s}`, `- **Ana hikâye:** ${p.script.story}`, `- **Tanıtım:** ${p.script.offer}`, `- **Kapanış:** ${p.script.closing}`, `- **CTA:** ${p.script.cta}`, '')
  L.push('## Storyboard')
  withTimes(p.scenes).forEach(({ scene: s, start, end }, i) => L.push(`### Sahne ${i + 1} — ${s.title} (${fmt(start)}–${fmt(end)})`, `- Görsel: ${s.visual}`, `- Kamera: ${s.cameraAngle} · ${s.cameraMove}`, `- Karakter: ${s.characterAction}`, `- Ekran yazısı: ${s.onScreen}`, `- Konuşma (${s.speaker}): ${s.dialogue}`, `- SFX: ${s.sfx}`, `- Müzik: ${s.music}`, `- Geçiş: ${s.transition}`, ''))
  L.push('## Gemini video promptları')
  videoPrompts(p).forEach((c) => L.push(`### ${c.label}`, '```', c.text, '```', ''))
  L.push('## Görsel promptları')
  p.scenes.forEach((s, i) => L.push(`### Sahne ${i + 1}`, '```', imagePrompt(p, s, i).text, '```', ''))
  L.push('## Sosyal medya', '### TikTok', sp.tiktok, '', '### Instagram Reels', sp.reels, '', '### YouTube Shorts başlığı', sp.shorts, '', `Kapak yazısı: ${sp.coverText}`, `Hashtag: ${sp.hashtags.join(' ')}`)
  return L.join('\n')
}
