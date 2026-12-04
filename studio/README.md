# 4E AI Reklam Stüdyosu

Fikirden senaryoya, storyboard'dan Gemini video promptlarına tüm reklam hazırlık sürecini yöneten React + TypeScript uygulaması. Üst dizindeki Python tabanlı sosyal medya sisteminden bağımsızdır.

```bash
cd studio && npm install
npm run dev      # geliştirme
npm test         # motor testleri (vitest)
npm run build    # üretim derlemesi
```

## Dürüstlük notu: demo ve gerçek üretim
- **Demo modu (varsayılan):** senaryo/sahne/prompt metinleri yerel şablon motorundan gelir (`src/engine`). Yapay zekâ çağrısı yapılmaz ve öyleymiş gibi gösterilmez.
- **Gerçek üretim modu:** Ayarlar'dan Gemini anahtarı girilirse "Gemini ile geliştir" sahne metinlerini Gemini API ile yeniden yazar (`src/providers.ts`). **Bu çağrı canlı anahtarla henüz denenmedi**; ağ erişimi olmayan geliştirme ortamında yazıldı.
- **Görsel ve video üretimi uygulama içinde yapılmaz.** Promptlar kopyalanıp Gemini/Veo'da çalıştırılır; üretilen görsel sahneye yüklenir. `gemini-image` ve `veo` sağlayıcıları arayüz olarak tanımlı ama bağlı değildir.
- API anahtarı yalnızca tarayıcıda (localStorage) saklanır, dışa aktarmalara girmez. Çok kullanıcılı kullanım için anahtarı sunucuda tutan bir ara katman gerekir.

## Yapı
`src/engine` veri + üretim + prompt kuralları · `src/providers.ts` sağlayıcı kayıt defteri · `src/store.tsx` kalıcı proje deposu · `src/pages` 11 ekran · `src/components` ortak bileşenler.
Her sahne ≤10 sn'lik tek video klibidir; daha uzun sahneler otomatik parçalanır ve her parçaya devamlılık komutu eklenir.
