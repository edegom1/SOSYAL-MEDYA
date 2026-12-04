# 4E Yazılım – Potansiyel Müşteri Araştırma Sistemi

Komut gelince çalış; kendiliğinden araştırma BAŞLATMA. Her komutta: kapsamı belirle → `deep_research` MCP aracı
+ WebSearch ile çok kaynaklı araştır → doğrula → `raw/<tarih>_<konu>.json` yaz → `python3 leads.py add <dosya>`
→ `python3 leads.py export` → rapor sun (stats çıktısı + kaynak linkleri + Excel yolu).

## Kayıt kuralları (leads.py bunları zorlar)
- Alanlar: leads.py içindeki COLS (20 sütun). Durum değerleri: Doğrulandı | Bulunamadı | Belirsiz | Kontrol edilmeli.
- Web/mobil "Bulunamadı" yalnızca arama motoru + Maps + sosyal profil + Play/App Store kontrolü sonrası; kaynak notu şart.
- Doğrulanamayanı tahmin etme → "Belirsiz". Mükerrerler otomatik birleşir; eski kayıt ezilmez/silinmez.
- Hizmet önerisi yalnızca gerçek ihtiyaca göre (web, e-ticaret, mobil, randevu/rezervasyon, CRM, yönetim paneli, özel yazılım, AI, otomasyon).
## Etik / KVKK
- Yalnızca kamuya açık ticari iletişim bilgileri; kişisel cep numarası toplama/yayma yok; erişim kontrolü atlatma yok; üçüncü tarafla paylaşma yok.
## Komutlar
`leads.py init|add|export [--only-no-web] [--top N]|stats|list --top N|recheck-list`
