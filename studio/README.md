# ESKİLERDENKİMKALDI STUDIO

**@eskilerdenkimkaldi55** kanalı için profesyonel TikTok post-prodüksiyon stüdyosu.
Gemini'den alınan **tek parça** videoyu yükler; analiz, kurgu önerileri, 90'lar renk düzenlemesi, ses
iyileştirme, otomatik Türkçe altyazı, hook, kapanış kartı, kapak ve yayın metinleri hazırlar ve
**1080×1920 · H.264 · AAC · 30 FPS** TikTok videosu olarak dışa aktarır.

Her şey **bilgisayarınızda, ücretsiz** çalışır: FFmpeg (video/ses işleme), faster-whisper (Türkçe konuşma
tanıma), OpenCV (yüz/netlik/filigran analizi), Pillow (kapak tasarımı). Ücretli API kullanılmaz.

## Kurulum ve çalıştırma

Gerekenler: **Python 3.10+**, **FFmpeg**, **Node.js 18+** (yalnızca ilk kurulumda arayüzü derlemek için).

**Windows** (PowerShell):
```
winget install Gyan.FFmpeg
winget install Python.Python.3.12
winget install OpenJS.NodeJS.LTS
```
Sonra `studio\baslat.bat` dosyasına çift tıklayın.

**macOS / Linux:** `brew install ffmpeg node python` (veya `apt install ffmpeg nodejs npm python3-venv`), sonra `./studio/baslat.sh`.

İlk açılışta Python kütüphaneleri kurulur ve arayüz derlenir (birkaç dakika). Tarayıcıda
<http://127.0.0.1:8770> otomatik açılır. İlk altyazı işleminde seçilen konuşma tanıma modeli bir kez
indirilir (medium ≈ 1,5 GB) ve sonra internetsiz çalışır.

## İş akışı

1. **Yeni Proje** – videoyu sürükleyip bırakın (MP4/MOV/WEBM). Otomatik olarak: teknik analiz, sahne
   değişimleri, sessizlikler, Gemini işareti tespiti, kapak adayları, Türkçe konuşma tanıma, yönetmen raporu.
2. **Video Düzenle**
   - *Analiz*: süre, çözünürlük, FPS, format, en-boy oranı, ses kalitesi/seviyesi, gürültü, konuşma yoğunluğu, sahne değişimleri.
   - *Yönetmen*: "İzleyici ilk saniyede neden durmalı?", "Hangi replik çocukluk anısı uyandırıyor?", "Video nerede bitiyor?" vb.
   - *Kurgu*: ölü başlangıç, uzun sessizlik, kuyruk, donmuş görüntü önerileri. **Konuşmalar asla kesilmez**, cümle başı/sonu
     ve tepki anları korunur. Her öneri kabul/ret edilir; zaman çizelgesinden sürükleyerek manuel kesim yapılabilir.
   - *Hook*: videoda geçen temalara dayalı ilk 2 saniye metinleri; konum, boyut, renk, animasyon (pop, belirme, kayma, yakınlaşma, daktilo), süre.
   - *Kadraj*: dikey video kırpılmaz; yatay video esnetilmez (bulanık arka plan / yüz merkezli kırpma). **Gemini ✦ işaretini gizleme**.
   - *Kapanış*: son kare donar, izleyiciye soru + "Yorumlara yaz, takip et @eskilerdenkimkaldi55" + logo.
3. **Ses Stüdyosu** – gürültü azaltma, 50 Hz uğultu filtresi, konuşma netleştirme, seviye dengeleme, patlama önleme,
   yumuşak geçişler, −14 LUFS (iki geçişli) normalizasyon, 7 sentezlenmiş telifsiz 90'lar ortam sesi, kendi müziğiniz
   (lisans onayı + konuşmada otomatik kısma). A/B dinleme.
4. **Altyazı Stüdyosu** – cümle / kelime / aktif-kelime vurgulu modlar, yazı tipi, renk, kutu, konum (TikTok güvenli alanı
   içinde), düzenlenebilir satırlar, SRT.
5. **Görüntü Stüdyosu** – 90'lar Sinematik, Sıcak Aile Nostaljisi, VHS Kaset, Eski Televizyon, Doğal Nostalji; sıcaklık,
   kontrast, parlaklık, doygunluk, keskinlik, film greni, vignette, VHS, analog doku; gerçek kare ile öncesi/sonrası.
6. **Kapak Tasarımı** – otomatik seçilen en iyi kareler, 4 şablon (Sinema Afişi, Aile Albümü, VHS Kaset, Dantel Nostalji), PNG + JPG.
7. **TikTok Yayın Hazırlığı** – dışa aktarma + otomatik kalite kontrolü, başlık/açıklama/hashtag/sabit yorum alternatifleri,
   tek tıkla ZIP yayın paketi.
8. **Projelerim** – tüm projeler `studio/data/projects/` altında saklanır ve yeniden açılıp düzenlenebilir.

Oynatıcıda **Güvenli alan** ve **TikTok görünümü** katmanlarıyla yazıların butonların/açıklamanın altında kalıp kalmadığı
kontrol edilir. Kısayollar: Boşluk = oynat/durdur, ←/→ = kare kare, Shift+←/→ = 1 sn.

## İlkeler
- **Orijinal dosya salt okunurdur**; her dışa aktarma yeni bir dosya üretir (`output/`).
- Hook, açıklama ve sorular yalnızca videoda gerçekten geçen sözcük/temalardan üretilir; olmayan olay, diyalog veya yıl uydurulmaz.
- Telifli müzik eklenmez; yalnızca kullanma hakkınız olduğunu onayladığınız dosyalar kullanılır.
- Görünür Gemini işareti gizlendiğinde, TikTok kuralı gereği paylaşımda **"Yapay zekâ ile oluşturuldu"** etiketini açmanız
  gerekir; kalite kontrol ve yayın listesi bunu hatırlatır. Videodaki görünmez SynthID filigranı değiştirilmez.

## Geliştirici notları
```
studio/
  server/eks/        FastAPI arka uç (analysis, transcribe, content=yönetmen, looks, audiofx, ambience,
                     subtitles, render, cover, brand, pipeline, jobs, store, app)
  server/tests/      pytest: birim + gerçek FFmpeg ile uçtan uca
  web/               React + TypeScript + Vite arayüz
  assets/fonts       OFL lisanslı yazı tipleri (Türkçe karakter destekli)
  assets/brand       kanal logosu
```
Geliştirme: `cd server && ../.venv/bin/python -m eks` ve ayrı terminalde `cd web && npm run dev` (5173, API'ye proxy).
Test: `cd server && ../.venv/bin/python -m pytest -q`.
Ortam değişkenleri: `EKS_PORT`, `EKS_DATA_DIR`, `EKS_WHISPER_MODEL` (small/medium/large-v3), `EKS_FFMPEG`.
