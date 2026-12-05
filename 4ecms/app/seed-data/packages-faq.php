<?php
/** Paketler (fiyatsız) ve genel SSS */
$pk = fn(string $title, string $group, string $summary, array $features, array $excluded = [], string $time = '', bool $popular = false) => [
    'type' => 'package', 'title' => $title, 'summary' => $summary,
    'data' => ['group' => $group, 'features' => $features, 'excluded' => $excluded, 'time' => $time, 'popular' => $popular],
];
$fq = fn(string $q, string $a, string $group = 'Genel') => ['type' => 'faq', 'title' => $q, 'body' => '<p>' . $a . '</p>', 'data' => ['group' => $group]];

return [
    // --- Web
    $pk('Dijital Vitrin', 'web', 'Tek sayfalık tanıtım sitesi. Yeni açılan işletmeler için.', ['Tek sayfa tasarım', 'Mobil uyumlu', 'WhatsApp + arama butonu', 'Google Haritalar konumu', 'Temel SEO'], ['Yönetim paneli'], '1–2 hafta'),
    $pk('Esnaf Paketi', 'web', 'Hizmetlerini, fotoğraflarını ve iletişimini öne çıkarmak isteyen esnaf.', ['5 sayfaya kadar', 'Galeri ve hizmet sayfaları', 'Google İşletme Profili kurulumu', 'Alan adı + hosting + SSL ilk yıl', '2 revizyon turu'], [], '2–3 hafta'),
    $pk('Profesyonel Kurumsal', 'web', 'İçeriği kendiniz yönettiğiniz, çok sayfalı kurumsal site.', ['10 sayfaya kadar', 'Yönetim paneli', 'Blog / haber', 'Çok dil seçeneği', 'Hız ve SEO optimizasyonu', 'Analytics + Search Console', '3 revizyon turu'], [], '3–4 hafta', true),
    $pk('Randevu & Menü', 'web', 'Kafe, restoran, klinik, berber ve güzellik salonları için.', ['QR menü veya online randevu', 'Yönetim paneli', 'Hatırlatma bildirimleri', 'Personel ve saat yönetimi', 'Kurumsal site dahil'], [], '3–5 hafta'),
    $pk('E-Ticaret Başlangıç', 'web', 'Online satış yapmak isteyen yerel mağazalar.', ['Sınırsız ürün', 'Sanal POS', 'Kargo entegrasyonu', 'Stok ve sipariş paneli', 'Kupon / kampanya', '30 gün ücretsiz destek'], [], '4–6 hafta'),
    // --- Mobil
    $pk('MVP', 'mobil', 'Fikrinizi test etmek için çekirdek özellikli ilk sürüm.', ['iOS + Android (tek kod)', '8 ekrana kadar', 'Üyelik / giriş', 'Temel yönetim paneli', 'Google Play yayını'], ['App Store yayını'], '4–6 hafta'),
    $pk('Profesyonel', 'mobil', 'Mağazalara çıkmaya hazır, tam özellikli uygulama.', ['iOS + Android', '20 ekrana kadar', 'Push bildirim', 'Online ödeme / abonelik', 'Harita ve konum', 'App Store + Google Play yayını', '60 gün ücretsiz destek'], [], '8–12 hafta', true),
    $pk('Platform', 'mobil', 'Pazaryeri, çok taraflı abonelik sistemi veya kurumsal uygulama.', ['Müşteri + hizmet veren uygulamaları', 'Web yönetim paneli', 'Abonelik ve komisyon altyapısı', 'Mesajlaşma', 'Analitik', 'Ölçeklenebilir sunucu'], [], '12+ hafta'),
    // --- Oyun
    $pk('Hiper-Casual', 'oyun', 'Tek mekanikli, hızlı oynanan 2D mobil oyun.', ['Tek ana mekanik', '20+ bölüm', 'Reklam entegrasyonu', 'Skor ve başarımlar', 'Google Play yayını'], ['Özel karakter animasyonu'], '4–6 hafta'),
    $pk('2D Bulmaca / Eğitim', 'oyun', 'Bölüm ilerlemeli, ekonomili bulmaca ya da çocuk eğitim oyunu.', ['Harita / bölüm ilerlemesi', 'Jeton ve ödül ekonomisi', 'Uygulama içi satın alma', 'Ebeveyn kontrolü (çocuk oyunları)', 'Karakter tasarımı', 'İki mağazada yayın'], [], '8–12 hafta', true),
    $pk('3D / Online', 'oyun', '3B sahneli veya çok oyunculu projeler. Kapsama göre planlanır.', ['Unity 3D', 'Çok oyunculu altyapı', '3B model üretim hattı', 'Sunucu ve eşleştirme', 'Prototip → yayın planı'], [], 'Kapsama göre'),
    // --- Bakım
    $pk('Bakım', 'bakim', 'Siteniz/uygulamanız güvende ve güncel kalsın.', ['Aylık güncelleme', 'Haftalık yedek', 'Güvenlik izleme', 'Ayda 2 saat küçük değişiklik'], ['Sosyal medya yönetimi'], 'Aylık'),
    $pk('Bakım Pro', 'bakim', 'Sürekli gelişen projeler için öncelikli destek.', ['Bakım paketindeki her şey', 'Ayda 6 saat geliştirme', 'Öncelikli (aynı gün) destek', 'Aylık performans ve SEO raporu'], [], 'Aylık', true),
    $pk('4E Yazılım', 'bakim', 'Bakım + sosyal medya: ürününüzü büyütelim.', ['Bakım Pro dahil', 'Aylık Reels / TikTok videoları', 'Gönderi ve hikâye tasarımları', 'İçerik takvimi', 'Aylık büyüme raporu'], [], 'Aylık'),

    // --- SSS
    $fq('Bir web sitesi kaç günde hazır olur?', 'Tek sayfalık tanıtım siteleri genellikle 1–2 haftada, kurumsal siteler 2–4 haftada, e-ticaret siteleri 4–6 haftada yayına alınır. Süre, içeriklerin (metin ve görseller) bize ulaşma hızına da bağlıdır.'),
    $fq('Fiyatlar nasıl belirleniyor?', 'Her projenin kapsamı farklı olduğu için sabit fiyat yerine size özel teklif hazırlıyoruz. Ücretsiz ön görüşmeden sonra 24 saat içinde yazılı teklifimizi iletiyoruz; teklif almak sizi hiçbir şekilde bağlamaz.', 'Ödeme'),
    $fq('Ödeme nasıl yapılıyor?', 'Proje bedeli genellikle başlangıç, tasarım onayı ve teslim aşamalarına bölünerek ödenir. Bakım ve ajans paketleri aylık faturalandırılır. Ödeme planı teklifte yazılı olarak belirtilir.', 'Ödeme'),
    $fq('Kaynak kod ve alan adı kime ait olur?', 'Size. Ödemeler tamamlandığında kaynak kod, alan adı, hosting ve mağaza hesapları sizin adınıza devredilir.'),
    $fq('Siteyi sonradan kendim güncelleyebilir miyim?', 'Yönetim paneli içeren paketlerde metinleri, görselleri, sayfaları, menüyü ve her sayfanın Google\'da görünen başlığını kendiniz güncelleyebilirsiniz.', 'Teknik'),
    $fq('Uygulamayı App Store ve Google Play\'e siz mi yüklüyorsunuz?', 'Evet. Mağaza başvurusu, ekran görüntüleri ve açıklama metinleri dahil yayın sürecini biz yönetiyoruz. Geliştirici hesap ücretleri doğrudan mağazalara ödenir ve hesaplar sizin adınıza açılır.', 'Teknik'),
    $fq('Siteniz Google\'da çıkacak mı?', 'Sitelerimizi arama motorlarına uygun altyapıyla kuruyor, yayından sonra Google Search Console kaydını yapıp site haritasını gönderiyoruz. Belirli bir sıralamayı kimse garanti edemez; ancak doğru altyapı ve içerikle görünürlüğünüz zamanla artar.', 'Teknik'),
    $fq('Sadece Samsun\'a mı hizmet veriyorsunuz?', 'Merkezimiz Samsun\'da; Samsun içindeki işletmelerle yüz yüze görüşebiliyoruz. Uzaktan çalışma düzenimizle Türkiye\'nin her yerine hizmet veriyoruz.'),
    $fq('Sonradan değişiklik yapabilir miyim?', 'Her pakette belirtilen sayıda revizyon turu vardır. Yayından sonraki ilk dönemde hata düzeltmeleri ücretsizdir; yeni özellikler bakım paketleriyle ya da ayrı teklifle yapılır.'),
    $fq('Sosyal medya hizmeti de veriyor musunuz?', '4E Yazılım olarak Reels/TikTok videoları, gönderi tasarımları ve içerik takvimi hazırlıyoruz. Çalışmalarımızı Instagram\'da @4eyazilim hesabımızda görebilirsiniz.'),
];
