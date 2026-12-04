import type { Project, Scene } from './types'

/**
 * Sağlayıcı mimarisi: her yetenek (metin / görsel / video) bir arayüzdür.
 * Yeni sağlayıcı eklemek = bu listeye bir kayıt eklemek. Hiçbir sağlayıcı
 * yapılandırılmadıkça "gerçek üretim" yapılmış gibi gösterilmez.
 */
export type Kind = 'text' | 'image' | 'video'
export interface ProviderDef { id: string; kind: Kind; name: string; implemented: boolean; needsKey: boolean; note: string }

export const PROVIDERS: ProviderDef[] = [
  { id: 'demo', kind: 'text', name: 'Demo şablon motoru', implemented: true, needsKey: false, note: 'Yerel şablonlarla senaryo üretir. Yapay zekâ çağrısı YAPMAZ.' },
  { id: 'gemini', kind: 'text', name: 'Google Gemini (metin)', implemented: true, needsKey: true, note: 'Sahne metinlerini Gemini API ile yeniden yazar. Anahtar gerekir.' },
  { id: 'manual', kind: 'image', name: 'Manuel (prompt kopyala → görseli yükle)', implemented: true, needsKey: false, note: 'Promptu kendi araçlarında çalıştır, sonucu sahneye yükle.' },
  { id: 'gemini-image', kind: 'image', name: 'Gemini görsel üretimi', implemented: false, needsKey: true, note: 'Entegrasyon arayüzü hazır; henüz bağlanmadı.' },
  { id: 'manual', kind: 'video', name: 'Manuel (promptu Gemini/Veo\'ya yapıştır)', implemented: true, needsKey: false, note: 'Promptları kopyalayıp Gemini uygulamasında kullan.' },
  { id: 'veo', kind: 'video', name: 'Gemini Veo video API', implemented: false, needsKey: true, note: 'Entegrasyon arayüzü hazır; henüz bağlanmadı.' },
]
export const providersOf = (k: Kind) => PROVIDERS.filter((p) => p.kind === k)

const KEY_STORE = 'e4studio.keys.v1'
type Keys = Record<string, string>
export const loadKeys = (): Keys => { try { return JSON.parse(localStorage.getItem(KEY_STORE) || '{}') } catch { return {} } }
export function saveKey(id: string, value: string) {
  const k = loadKeys()
  if (value) k[id] = value; else delete k[id]
  localStorage.setItem(KEY_STORE, JSON.stringify(k))
}
export const hasKey = (id: string) => !!loadKeys()[id]
export const maskKey = (v: string) => (v.length <= 8 ? '••••' : v.slice(0, 4) + '••••••••' + v.slice(-3))

type Patch = Partial<Pick<Scene, 'visual' | 'characterAction' | 'onScreen' | 'dialogue' | 'cameraAngle' | 'cameraMove' | 'sfx' | 'music' | 'transition' | 'emotion'>>

/** Gemini ile sahne metinlerini geliştirir. Ağ hatasında istisna fırlatır; sessizce sahte sonuç dönmez. */
export async function refineWithGemini(p: Project, model: string): Promise<Record<string, Patch>> {
  const key = loadKeys().gemini
  if (!key) throw new Error('Gemini API anahtarı girilmemiş.')
  const payload = p.scenes.map((s) => ({ id: s.id, beat: s.beat, duration: s.duration, visual: s.visual, characterAction: s.characterAction, onScreen: s.onScreen, dialogue: s.dialogue }))
  const prompt = `Sen deneyimli bir Türk reklam yönetmenisin. Aşağıdaki reklam için sahne metinlerini daha akıcı, doğal ve etkileyici hâle getir.
Marka: ${p.brief.brand}. Ürün: ${p.brief.product}. Hedef kitle: ${p.brief.audience}. Ton: ${p.brief.tone}. Slogan: ${p.brief.slogan}.
Kurallar: karakterleri/mekânı değiştirme; her sahnenin "dialogue" alanı süresine (duration sn) sığsın (~2,3 kelime/sn); Türkçe yaz; gereksiz uzatma.
Girdi JSON: ${JSON.stringify(payload)}
Yalnızca aynı id'leri koruyan bir JSON dizisi döndür; alanlar: id, visual, characterAction, onScreen, dialogue.`
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
  })
  if (!res.ok) throw new Error(`Gemini yanıtı başarısız (${res.status}). Anahtarı ve model adını kontrol edin.`)
  const data = await res.json()
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini boş yanıt döndürdü.')
  const arr = JSON.parse(text) as (Patch & { id: string })[]
  if (!Array.isArray(arr)) throw new Error('Gemini beklenmeyen biçimde yanıt verdi.')
  const out: Record<string, Patch> = {}
  const allowed: (keyof Patch)[] = ['visual', 'characterAction', 'onScreen', 'dialogue']
  for (const item of arr) {
    if (!p.scenes.some((s) => s.id === item.id)) continue
    const patch: Patch = {}
    for (const f of allowed) if (typeof item[f] === 'string' && item[f]!.trim()) patch[f] = item[f]!.trim()
    out[item.id] = patch
  }
  return out
}
