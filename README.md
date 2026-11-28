# Otonom Sosyal Medya Ajansı (`autonomous-social-media-manager`)

Bir klasöre video bırakırsınız; sistem **analiz eder → internet/trend araştırması yapar → kanca üretip seçer → 4 platform için ayrı metin yazar → video/kapak üretir → yayın saatini seçer → resmi API ile yayınlar → API'den doğrular → performansı izler → öğrenir**. Tüm durum kalıcı SQLite veritabanındadır; kapanıp açılınca kaldığı yerden devam eder.

> **Dürüstlük notu (lütfen okuyun)** — Bu bir demo değil, gerçek bir sistemdir; ama aşağıdaki tablo neyin **gerçekten test edildiğini** ve neyin hesabınızla ilk kez doğrulanacağını açıkça ayırır.

## Durum tablosu

| Bileşen | Durum |
|---|---|
| Klasör izleme, tekilleştirme (SHA-256), orijinal koruma | ✅ Gerçek ffmpeg/dosyalarla test edildi |
| Video analizi (ffprobe, sahne, sessizlik, ses, ilk 1/3/5 sn, kare) | ✅ Test edildi |
| Kalıcı görev kuyruğu, yeniden deneme, çökme kurtarma, zamanlayıcı | ✅ Test edildi |
| Düzenleme: 9:16 / 16:9, akıllı kadraj, sessizlik kesme, kanca teaser, ses temizleme+normalizasyon, kanca yazısı, kapak | ✅ Test edildi (görsel kontrol yapıldı) |
| Kelime vurgulu otomatik altyazı | ✅ faster-whisper artık `requirements.txt`'te; model ilk kullanımda indirilir (indirme erişimi test edildi). Altyazı render hattı sentetik kelime zamanlarıyla doğrulandı; **gerçek konuşmayla Türkçe doğruluğu henüz denenmedi**. Kurulu değilse atlanır |
| İnternet araştırması (Google Trends RSS, Google/YouTube öneri, YouTube Data API, Claude web_search) | ⚠️ Kod var; geliştirme ortamının ağı kapalıydı → **canlı ağda sizin makinenizde ilk kez çalışacak**. Erişilemeyen kaynak `unavailable` diye işaretlenir |
| TikTok Creative Center / Instagram / Facebook trend verisi | ❌ Resmi/genel API yok; **scraping yapılmaz**. Panelden elle not girilir |
| Kanca motoru, platforma özel metinler, güvenlik/telif kontrolü | ✅ Test edildi. LLM anahtarı yoksa **sezgisel mod** (güven "düşük", yayın öncesi onay) |
| Yayın saati seçimi (genel varsayım → kendi verinize geçiş, keşif) | ✅ Test edildi. Başlangıç değerleri **doğrulanmamış genel varsayımdır** |
| YouTube / Instagram / Facebook / TikTok yayıncıları (resmi API) | ⚠️ İstek akışı sahte sunucuyla test edildi; **canlı hesapla henüz denenmedi** (Issue'larda) |
| Çift paylaşım koruması, belirsiz durumda durma, başarısızı başarılı göstermeme | ✅ Test edildi |
| Metrik toplama + öğrenme + haftalık/aylık rapor | ✅ Mantık test edildi; gerçek veri hesabınız yayın yaptıkça gelir. Veri yetersizse "kesin sonuç" iddia etmez |
| Yönetim paneli (13 sayfa) | ✅ |

## Platform kısıtları (sistemin kontrol edemediği gerçekler)
- **YouTube:** Doğrulanmamış Google Cloud API projeleriyle yüklenen videolar **özel** kilitlenir; denetim başvurusu gerekir. Sistem görünürlüğü API'den okuyup raporlar.
- **TikTok:** Denetimden geçmemiş uygulamalar yalnızca **"Sadece ben"** (SELF_ONLY) paylaşabilir. Sistem bunu "herkese açık yayınlandı" diye göstermez. Trend ses API'si yoktur → yalnızca özgün/lisanslı ses kullanılır.
- **Instagram:** Professional hesap + bağlı Facebook Sayfası gerekir. Özel kapak görseli yüklemek için herkese açık URL gerekir; bu yüzden kapak yerine `thumb_offset` (video içinden kare) gönderilir.
- **Meta/TikTok OAuth** geri dönüş adresi HTTPS isteyebilir; yerel geliştirmede bir tünel (ör. cloudflared) kullanın ve `ASM_PUBLIC_BASE_URL`'i ayarlayın.
- Yayın izni olmayan/bağlı olmayan platformda sistem **manuel yayın paketi** (video + kapak + metin + talimat) hazırlar: `data/manual_publish/`.

## Kurulum (yeni bilgisayarda da aynısı)
Önkoşullar: Python 3.11+, **FFmpeg** (libass + drawtext'li, standart build yeterli), Git.

```bash
git clone https://github.com/<kullanıcı>/autonomous-social-media-manager.git
cd autonomous-social-media-manager
./run.sh            # Windows: run.bat
```
`run.sh/run.bat` sanal ortamı kurar, `.env` oluşturur, `asm doctor` ile eksikleri listeler ve sistemi başlatır. Panel: <http://127.0.0.1:8765>.

1. `.env` içinde `ASM_WATCH_DIR` (ör. `D:/SosyalMedya/Videolar`) ayarlayın.
2. Panel → **Sistem Ayarları**: kanal nişi/tonu/CTA girin.
3. **Başlangıçta `ASM_DRY_RUN=true`** kalır: her şey çalışır ama gerçek yayın yapılmaz. Hesapları bağlayıp sonuçlardan memnunsanız `false` yapın.

### Hesap bağlama (bir kez)
| Platform | Gerekenler (`.env`) | Not |
|---|---|---|
| YouTube | `GOOGLE_CLIENT_ID/SECRET` (Cloud Console → YouTube Data API v3 + Analytics API, OAuth "Web") | Geri dönüş: `<PUBLIC_BASE_URL>/auth/youtube/callback` |
| Instagram + Facebook | `META_APP_ID/SECRET` (developers.facebook.com, Business tipi uygulama) | Tek OAuth ikisini bağlar: `/auth/meta/callback`. İzinler kodda listelenir (`asm/publishers/meta.py`) |
| TikTok | `TIKTOK_CLIENT_KEY/SECRET` (Content Posting API ürünü) | `/auth/tiktok/callback` |

Sonra panelde **Sistem Ayarları → Yetkilendir**. Token'lar `data/secrets/tokens.json` (0600) içinde tutulur, otomatik yenilenir, **asla Git'e girmez**.

## Kullanım
Videoyu `ASM_WATCH_DIR` klasörüne bırakın (ya da panelden yükleyin). İsteğe bağlı ipucu: aynı adla `video.json` → `{"topic": "...", "keywords": ["..."]}` veya `video.txt`. Panelde her videonun aşaması canlı izlenir. Risk (telif/platform/güvenlik) saptanırsa yayın **"onay bekliyor"** olur; panelden onaylar/reddedersiniz.

CLI: `python -m asm run | doctor | ingest <dosya> | process | backup`

## Maliyet ve gizlilik
- Her şey ücretsiz/açık kaynak çalışır (FFmpeg, SQLite, FastAPI). **İsteğe bağlı ücretli:** `ANTHROPIC_API_KEY` (görsel video anlama, kanca/metin kalitesi, web araştırması). Aylık tahmini tavan `ASM_LLM_MONTHLY_BUDGET_USD` (varsayılan $10) aşılınca çağrılar durur. Anahtar vermezseniz sistem sezgisel modda çalışır ve bunu açıkça belirtir.
- Hiçbir ücretli servis sizin onayınız olmadan etkinleştirilmez.

## Güvenlik
Orijinaller `data/originals/` altında salt-okunur kopyadır; düzenlemeler `data/outputs/`. `.env`, `data/`, token dosyaları `.gitignore`'dadır. Panel varsayılan olarak yalnızca `127.0.0.1`'dedir; dışarı açacaksanız `ASM_PANEL_PASSWORD` ayarlayın. Günlük otomatik veritabanı yedeği: `data/backups/` (son 14).

## Mimari
`watcher → jobqueue (SQLite) → analyze → research → strategize → render → plan → publish → verify → metrics → learning`; yan görevler: trend yenileme, token yenileme, yedek, rapor, içerik direktörü. Modüller: `asm/{analysis,research,strategy,safety,timing,editor,pipeline,learning,director,publishers/*,web/*}`.

## Test
```bash
.venv/bin/python -m pytest -q   # 19 test; gerçek ffmpeg ile uçtan uca dahil
```

## GitHub
`scripts/bootstrap_github.sh` (gh yetkiliyken): özel depoyu oluşturur, `main` + etiketleri iter, `docs/ISSUES.md`'den Issue açar. Yeni özellikler ayrı dalda geliştirilir; çalışan sürümler etiketlenir (`v0.1.0`…).
