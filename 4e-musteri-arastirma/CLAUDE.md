# 4E Yazılım – Samsun (17 ilçe × 20 sektör) Müşteri Araştırma Sistemi

## KREDİ GÜVENLİĞİ (ZORUNLU)
- Araştırma YALNIZCA `python3 tavily_guard.py run ...` ile yapılır. MCP `deep_research` aracı kredi sınırı/muhasebe yapmaz (en kötü 110 kredi/istek, ledger yok) → pilot ve sonrasında KULLANILMAZ.
- Guard: yalnızca `mini`; ücretsiz plan (limit≤1000, paygo kapalı) doğrulanmadan istek yok; kullanım+110+50>1000 ise dur; pilot toplamı 400 kredi; otomatik yeniden deneme yok; HTTP 432/433/429 = dur.
- Gerçekleşen kredi = istek sonrası Tavily `/usage` farkı → `credit_ledger` (`leads.py credits`). Tahmin raporlanmaz.
- Kullanıcı "pilotu başlat" demeden hiçbir istek atılmaz. Pay-as-you-go/kart ASLA.
## Kalıcılık
- Konteyner geçicidir. Her partiden sonra `leads.py backup` + `export` çalıştır ve dosyaları kullanıcıya SendUserFile ile ilet. `LEADS_HOME` ile veri klasörü kalıcı bir diske yönlendirilebilir. Müşteri verisi GitHub'a gitmez.
## Çalışma ilkeleri
- Yalnızca kullanıcı komutuyla araştır. **Ücretli API çağrısından önce tahmini maliyeti bildir ve onay al.** İlk pilot onaysız başlamaz.
- Parti: ilçe × sektör. Partide ≥20 işletme hedefle; yoksa bulunanların tamamını al, uydurma. Doğrulanmış bilgiyi tekrar araştırma (`recheck-list`, `son_kontrol`).
- Akış: kapsam → mevcut kayıtlar (`leads.py list/stats`) → araştır (`deep_research` + WebSearch/WebFetch) → `raw/<tarih>_<ilçe>_<sektör>.json` →
  `leads.py add` → `coverage-set` → `batch-log` (maliyet/süre) → `export` → rapor.
- `coverage-set ... Tamamlandı` yalnızca partideki işletmelerin tamamı kontrol edilince; <20 kayıt varsa `--note` ile nedenini yaz.
## Kayıt şeması (JSON listesi; leads.py bunu zorlar)
Zorunlu: firma_adi, ilce (17'den biri), sektor (20'den biri; ayrıntı için alt_sektor). Diğerleri `leads.py` içindeki COLS.
- Durumlar: Doğrulandı | Bulunamadı | Belirsiz | Kontrol edilmeli.
- `web_durumu: Bulunamadı` → `kaynak_linkleri` içinde ≥2 farklı kaynak şart (yoksa otomatik "Kontrol edilmeli").
- `mobil_durumu: Bulunamadı` → `mobil_kontrol_tarihi` + `mobil_kontrol_notu` (Play ve App Store arandı mı) şart. Erişilemediyse "Kontrol edilmeli".
- `telefon_turu`: işletme | kişisel | belirsiz. Kişisel numara kaydedilmez. Telefon işletmenin kendi yayınından doğrulanmalı.
- `ihtiyac_etiketleri` (virgüllü): web, eticaret, mobil, pwa, randevu, siparis, crm, stok_personel, ozel_yazilim, panel, yapay_zeka, otomasyon — yalnızca gerçek ihtiyaç.
- `buyukluk`: mikro|küçük|orta|büyük. `online_imkan`: yok|kısmi|var. `web_yeterlilik`: güncel|eski|yetersiz|çalışmıyor|mobil uyumsuz.
- Puan (100) otomatik: web25 + mobil20 + online20 + ölçek15 + iletişim10 + uyum10; bilinmeyen alan puan getirmez; gerekçe `puan_gerekce`'de. ≥80 yüksek, 50–79 orta, <50 düşük.
- Mükerrer: ad+ilçe, telefon, web alan adı, adres, benzer ad. Birleşir; çakışmalar `history` tablosunda; hiçbir şey silinmez.
## Komutlar
`leads.py init|add F|export|stats|list --top N|recheck-list|rescore|coverage-init|coverage|coverage-set İLÇE SEKTÖR DURUM [--note]|batch-log|batches`
## Güvenlik / KVKK
- `data/ exports/ raw/ *.db *.xlsx .deep_research*` Git'te YASAK (`.gitignore`). Depo PUBLIC; müşteri verisi asla commit'lenmez, `git add -A` yerine yalnızca kod dosyalarını ekle.
- API anahtarı koda/dosyaya yazılmaz; yalnızca ortam değişkeni (gizli env). Yalnızca kamuya açık ticari bilgi; erişim kontrolü aşma yok.
