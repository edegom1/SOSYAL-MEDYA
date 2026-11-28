# Geliştirme takibi (GitHub Issues'a aktarılır: `scripts/bootstrap_github.sh`)

## [Doğrulama] Meta (Instagram+Facebook) canlı API testi
Mevcut kod Meta Graph API akışını (resumable REELS upload, Reels API, insights) uygular ve sahte HTTP ile test edilir; **canlı hesapla henüz denenmedi**. Yapılacak: test Sayfa + IG Professional hesabıyla bir kuru olmayan yayın, metrik alanlarının (views/saved/ig_reels_avg_watch_time) güncel API sürümünde doğrulanması.

## [Doğrulama] YouTube canlı API testi + API denetimi
Resumable upload, thumbnails.set, Analytics raporu canlı kanalda doğrulanacak. Doğrulanmamış API projeleri videoyu özel kilitler: denetim başvurusu gerekli.

## [Doğrulama] TikTok Content Posting API denetimi
Denetimden geçene dek yalnızca SELF_ONLY paylaşım mümkün. Denetim sonrası PUBLIC_TO_EVERYONE akışı ve video.query ölçümleri doğrulanacak.

## [Özellik] Konuşma tanıma + kelime vurgulu altyazı doğrulaması
`pip install faster-whisper` ile altyazı hattı (ASS karaoke) devreye girer; Türkçe doğruluğu ve model boyutu (small/medium) denemesi yapılacak.

## [Özellik] Lisanslı müzik/ses efekti kütüphanesi
`assets/music/licenses.json` bildirimi ile yalnızca lisansı açık parçalar kullanılır. ElevenLabs Music/SFX veya CC0 kütüphanesinden özgün parça üretimi/entegrasyonu eklenecek (ücretli olabilir; onay gerekir).

## [Özellik] Gelişmiş akıllı kadraj (yüz/özne takibi)
Şimdi kenar-enerjisi saliency'si kullanılıyor. OpenCV/MediaPipe ile yüz takibi eklenebilir.

## [Özellik] Instagram/Facebook hashtag trend verisi (Graph API)
`ig_hashtag_search` izni (uygulama incelemesi) ile resmi hashtag verisi. Şimdilik TikTok/IG/FB trendleri yalnızca elle not.

## [Altyapı] Windows servis/otomatik başlatma
Görev Zamanlayıcı veya NSSM ile açılışta başlatma talimatı ve test.

## [Altyapı] Token şifreli saklama
Tokenlar 0600 izinli JSON'da; isteğe bağlı OS keyring/şifreleme eklenecek.
