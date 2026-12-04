export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch { /* eski tarayıcı / izin yok */ }
  const ta = document.createElement('textarea')
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'
  document.body.appendChild(ta); ta.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch { ok = false }
  ta.remove()
  return ok
}

export function download(name: string, content: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Görseli yükler, localStorage'a sığması için 640px'e küçültüp JPEG data-URL döndürür. */
export function readImage(file: File, max = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Yalnızca görsel dosyası yükleyin.'))
    const fr = new FileReader()
    fr.onerror = () => reject(new Error('Dosya okunamadı.'))
    fr.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Görsel açılamadı.'))
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/jpeg', 0.82))
      }
      img.src = fr.result as string
    }
    fr.readAsDataURL(file)
  })
}

export const slugify = (s: string) => s.toLocaleLowerCase('tr').replace(/[^a-z0-9ğüşıöç]+/g, '-').replace(/^-|-$/g, '') || 'reklam'
export const dateTR = (iso: string) => new Date(iso).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

const DRAFT = 'e4studio.draft.v1'
export const setDraft = (b: unknown) => sessionStorage.setItem(DRAFT, JSON.stringify(b))
export const takeDraft = <T,>(): T | null => { try { const v = sessionStorage.getItem(DRAFT); sessionStorage.removeItem(DRAFT); return v ? (JSON.parse(v) as T) : null } catch { return null } }
