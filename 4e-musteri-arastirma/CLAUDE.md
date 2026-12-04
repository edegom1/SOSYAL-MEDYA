# 4E Yazılım – Samsun (17 ilçe × 20 sektör) Müşteri Araştırma Sistemi

## KREDİ GÜVENLİĞİ (ZORUNLU)
- Araştırma YALNIZCA `python3 tavily_guard.py run ...` ile yapılır. MCP `deep_research` aracı kredi sınırı/muhasebe yapmaz (en kötü 110 kredi/istek, ledger yok) → pilot ve sonrasında KULLANILMAZ.
- Guard: yalnızca `mini`; ücretsiz plan (limit≤1000, paygo kapalı) doğrulanmadan istek yok; kullanım+110+50>1000 ise dur; pilot toplamı 400 kredi; otomatik yeniden deneme yok; HTTP 432/433/429 = dur.
- Gerçekleşen kredi = istek sonrası Tavily `/usage` farkı → `credit_ledger` (`leads.py credits`). Tahmin raporlanmaz.
- Kullanıcı "pilotu başlat" demeden hiçbir istek atılmaz. Pay-as-you-go/kart ASLA.
## Kalıcılık
- Konteyner geçicidir. Her partiden sonra `leads.py backup` + `export` çalıştır ve dosyaları kullanıcıya SendUserFile ile ilet. `LEADS_HOME` ile veri klasörü kalıcı bir diske yönlendirilebilir. Müşteri verisi GitHub'a gitmez.
## EK KURALLAR (kullanıcı onaylı, kodla zorlanır)
1. Her ilçe×sektör için bulunan sayı ayrı tutulur (`coverage.bulunan/kapali`, `leads.py coverage-detail`).
2. Bir ilçe×sektör en fazla 20 kayıt; 21. kayıt reddedilir (mükerrer birleştirme sayılmaz).
3. Çok sektörlü işletme tek kayıt: `sektor` = ana faaliyet, diğerleri `diger_faaliyetler`'e eklenir. Mükerrer yalnızca AYNI ilçe içinde aranır (ad, telefon, web, ayrıntılı adres).
4. `faaliyet_durumu`: Faal | Kapalı | Belirsiz. Faal için `faaliyet_kaynagi` şart. Kapalı → puan 0, "aday değil", yalnızca "Kapalı İşletmeler" sayfasında. Faal doğrulanmadıysa puan ≤79, aday sayfalarına girmez (yalnızca Faal girer).
5. `telefon_kaynagi` ayrı sütun; kaynaksız telefon puan getirmez.
6. `dijital_sinif`: "Web/mobil yok" ≠ "Yetersiz altyapı" (eski/çalışmıyor/mobil uyumsuz site, online imkânı olmayan site) ≠ "Yeterli" ≠ "Belirsiz". Ayrı Excel sayfaları.
7. Her Faal işletme için işletmeye özel `hizmet_onerisi` + `satis_firsati` (1–2 cümle, gözlenen eksiğe dayalı) yazılır; eksikse "Doğrulanması Gereken"e düşer.
8. Tek seferde tüm ilçe/sektör YOK: guard yalnızca `izinli_partiler.json`'daki partiyi çalıştırır (varsayılan: Atakum×Güzellik). Pilot sonrası yoğunluk/doğrulama oranı/satış potansiyeline göre sıra önerilir; kullanıcı onaylayınca `tavily_guard.py allow İLÇE SEKTÖR`.
9. Adres başka ilçeyi gösteriyorsa kayıt reddedilir; adreste/`ilce_kaniti`nde ilçe yoksa "Kontrol edilmeli". İlçeler asla birleştirilmez.
10. Her parti sonunda `leads.py batch-close İLÇE SEKTÖR` → takip + gerçekleşen kredi + SQLite yedeği + Excel + rapor + kredi CSV; dosyalar SendUserFile ile iletilir.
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
