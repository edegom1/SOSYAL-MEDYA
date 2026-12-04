import { describe, expect, it } from 'vitest'
import { IDEAS } from './data'
import { briefFromIdea, createProject, emptyBrief, move } from './generate'
import { clipParts, exportMarkdown, imagePrompt, socialPack, videoPrompts, voiceCheck } from './prompts'

describe('hazır fikirler', () => {
  it('5 fikir var ve her biri 30 sn / 3 sahne üretir', () => {
    expect(IDEAS).toHaveLength(5)
    for (const i of IDEAS) {
      const p = createProject(briefFromIdea(i))
      expect(p.scenes).toHaveLength(3)
      expect(p.scenes.every((s) => s.duration === 10)).toBe(true)
      expect(p.status).toBe('senaryo')
    }
  })
  it('seslendirme her sahnenin süresine sığar', () => {
    for (const i of IDEAS) for (const dur of [20, 30, 40, 60]) {
      const p = createProject({ ...briefFromIdea(i), duration: dur })
      for (const s of p.scenes) expect(voiceCheck(s).ok, `${i.id}/${dur}/${s.beat}: ${voiceCheck(s).words} kelime`).toBe(true)
    }
  })
})

describe('video promptları', () => {
  const p = createProject(briefFromIdea(IDEAS[0]))
  it('her sahne için karakter kilidi, Türkçe diyalog ve yazı yasağı içerir', () => {
    const c = videoPrompts(p)
    expect(c).toHaveLength(3)
    for (const x of c) {
      expect(x.text).toContain('MAIN CHARACTER')
      expect(x.text).toContain('do NOT generate any text')
      expect(x.seconds).toBeLessThanOrEqual(10)
    }
    expect(c[1].text).toContain('directly follows scene 1')
    expect(c[0].text).toContain('Next scene opens with')
  })
  it('anlatıcı kamera dışı seslendirme, ekrandaki karakter dudak senkronu alır', () => {
    expect(videoPrompts(p)[0].text).toContain('Off-screen narration')
    const q = createProject(briefFromIdea(IDEAS[0]))
    q.scenes[0].speaker = 'Pamuk'
    expect(videoPrompts(q)[0].text).toContain('lip movements must be synchronized')
  })
  it('10 sn üstü sahne parçalara bölünür ve devamlılık komutu alır', () => {
    const q = createProject(briefFromIdea(IDEAS[0]))
    q.scenes[0].duration = 25
    expect(clipParts(q.scenes[0])).toHaveLength(3)
    const c = videoPrompts(q).filter((x) => x.scene === 1)
    expect(c).toHaveLength(3)
    expect(c.every((x) => x.seconds <= 10)).toBe(true)
    expect(c[1].text).toContain('continuation of the same shot')
    expect(c[0].text).toContain('TRANSITION OUT: no cut')
  })
  it('düzenlenen sahne metni prompta yansır', () => {
    const q = createProject(briefFromIdea(IDEAS[1]))
    q.scenes[0].dialogue = 'Özel test cümlesi.'
    expect(videoPrompts(q)[0].text).toContain('Özel test cümlesi.')
  })
})

describe('diğer çıktılar', () => {
  it('görsel promptu 8 bölüm içerir', () => {
    const p = createProject(briefFromIdea(IDEAS[2]))
    expect(imagePrompt(p, p.scenes[0], 0).sections).toHaveLength(8)
  })
  it('özel fikir sahne üretir; maskot açıkken promptlara girer', () => {
    const b = { ...emptyBrief(), title: 'Test', product: 'X', problem: 'zaman kaybı', solution: 'otomasyon', useMascot: true, duration: 60 }
    const p = createProject(b)
    expect(p.scenes).toHaveLength(6)
    expect(videoPrompts(p)[0].text).toContain('MASCOT')
  })
  it('sosyal paket ve markdown dolu', () => {
    const p = createProject(briefFromIdea(IDEAS[4]))
    const sp = socialPack(p)
    expect(sp.tiktok && sp.reels && sp.shorts && sp.coverText).toBeTruthy()
    expect(sp.hashtags.length).toBeGreaterThan(3)
    expect(exportMarkdown(p)).toContain('## Gemini video promptları')
  })
  it('move sırayı değiştirir', () => { expect(move([1, 2, 3], 0, 2)).toEqual([2, 3, 1]) })
})
