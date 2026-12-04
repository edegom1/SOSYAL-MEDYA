import { useState } from 'react'
import { useStudio } from '../store'
import { Field, PageHead } from '../components/ui'
import { PROVIDERS, loadKeys, maskKey, providersOf, saveKey } from '../providers'

export function SettingsPage() {
  const { settings, setSettings, toast } = useStudio()
  const [key, setKey] = useState('')
  const [stored, setStored] = useState(loadKeys().gemini ?? '')
  const live = settings.mode === 'live'
  const keyOk = !!stored
  return (
    <>
      <PageHead kicker="Ayarlar" title="Ayarlar" sub="Üretim modu, yapay zekâ sağlayıcıları ve anahtar yönetimi." />
      <section className="panel">
        <h3>Üretim modu</h3>
        <div className="seg">
          <button className={!live ? 'on' : ''} onClick={() => setSettings({ mode: 'demo' })}><b>Demo modu</b><small>Yerel şablonlar. Yapay zekâ çağrısı yapılmaz; hiçbir çıktı "AI üretti" diye sunulmaz.</small></button>
          <button className={live ? 'on' : ''} onClick={() => setSettings({ mode: 'live' })}><b>Gerçek üretim modu</b><small>Yapılandırılmış sağlayıcıları kullanır. Anahtar yoksa ilgili düğmeler pasif kalır.</small></button>
        </div>
        {live && !keyOk && <div className="err">Gerçek üretim modu seçili ama Gemini anahtarı yok. "Gemini ile geliştir" çalışmaz; üretim yapılmış gibi gösterilmez.</div>}
      </section>
      <section className="panel">
        <h3>Sağlayıcılar</h3>
        <div className="grid3">
          {(['text', 'image', 'video'] as const).map((k) => (
            <Field key={k} label={k === 'text' ? 'Metin / senaryo' : k === 'image' ? 'Görsel' : 'Video'}>
              <select value={settings[(k + 'Provider') as 'textProvider']} onChange={(e) => setSettings({ [k + 'Provider']: e.target.value } as never)}>
                {providersOf(k).map((p) => <option key={p.id} value={p.id}>{p.name}{p.implemented ? '' : ' — hazırlanıyor'}</option>)}
              </select>
            </Field>
          ))}
        </div>
        <ul className="plist-info">{PROVIDERS.map((p) => <li key={p.kind + p.id}><b>{p.name}</b> <span className={'pill ' + (p.implemented ? 'st-tamam' : '')}>{p.implemented ? 'çalışıyor' : 'bağlı değil'}</span> <small>{p.note}</small></li>)}</ul>
      </section>
      <section className="panel">
        <h3>Gemini API anahtarı</h3>
        <p className="muted">Anahtar yalnızca bu tarayıcıda saklanır; proje dışa aktarmalarına ve yedeklere dahil edilmez. İstekler tarayıcıdan doğrudan Google'a gider. Ortak kullanım/üretim için anahtarı sunucu tarafında tutan bir ara katman önerilir.</p>
        <div className="keyrow">
          <input type="password" autoComplete="off" placeholder={stored ? maskKey(stored) : 'AIza…'} value={key} onChange={(e) => setKey(e.target.value)} aria-label="Gemini API anahtarı" />
          <button className="btn primary" disabled={!key.trim()} onClick={() => { saveKey('gemini', key.trim()); setStored(key.trim()); setKey(''); toast('Anahtar kaydedildi') }}>Kaydet</button>
          <button className="btn ghost" disabled={!stored} onClick={() => { saveKey('gemini', ''); setStored(''); toast('Anahtar silindi') }}>Sil</button>
        </div>
        <p className={'muted ' + (keyOk ? 'okc' : '')}>{keyOk ? 'Anahtar kayıtlı: ' + maskKey(stored) : 'Anahtar yok'}</p>
        <Field label="Gemini model adı"><input value={settings.geminiModel} onChange={(e) => setSettings({ geminiModel: e.target.value })} /></Field>
      </section>
      <section className="panel">
        <h3>Marka ve veri</h3>
        <Field label="Varsayılan marka adı"><input value={settings.brand} onChange={(e) => setSettings({ brand: e.target.value })} /></Field>
        <button className="btn ghost danger" onClick={() => { if (confirm('TÜM projeler ve ayarlar silinecek. Emin misin?')) { localStorage.removeItem('e4studio.v1'); location.reload() } }}>Tüm verileri sil</button>
      </section>
    </>
  )
}
