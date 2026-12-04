<?php
/**
 * İçerik türleri ve alan şemaları.
 * Hem yönetim paneli (form üretimi) hem ön yüz (şablon seçimi) bu dosyayı kullanır.
 *
 * Alan tipleri: text, textarea, select, list (satır başına bir öğe), bool, number, image
 *
 * base: içerik türünün URL kökü. Alt içerikler (parent) kendi yolunu üstünün altına ekler:
 *   /hizmetler/web-tasarim/kurumsal-web-sitesi
 * routable=false olan türlerin kendi sayfası yoktur (paket, sss).
 */

const ICONS = [
    'web' => 'Web / Monitör', 'mobile' => 'Mobil', 'game' => 'Oyun', 'cart' => 'E-ticaret',
    'social' => 'Sosyal medya', 'tool' => 'Bakım / Araç', 'star' => 'Tasarım', 'ai' => 'Yapay zekâ',
    'search' => 'SEO', 'menu' => 'QR Menü', 'calendar' => 'Randevu', 'shield' => 'Güvenlik',
];

const PAGE_TEMPLATES = [
    'default'   => 'Standart sayfa',
    'home'      => 'Ana sayfa',
    'services'  => 'Hizmetler listesi',
    'solutions' => 'Çözümler listesi',
    'projects'  => 'Projeler listesi',
    'blog'      => 'Blog listesi',
    'packages'  => 'Paketler',
    'faq'       => 'Sıkça sorulan sorular',
    'contact'   => 'İletişim',
    'quote'     => 'Teklif sihirbazı',
    'process'   => 'Çalışma süreci',
    'legal'     => 'Yasal metin (KVKK, gizlilik…)',
];

function content_types(): array
{
    static $t = null;
    if ($t) return $t;
    $t = [
        'page' => [
            'label' => 'Sayfa', 'plural' => 'Sayfalar', 'base' => '', 'routable' => true,
            'nestable' => true, 'schema' => 'WebPage',
            'fields' => [
                'template'      => ['type' => 'select', 'label' => 'Şablon', 'options' => PAGE_TEMPLATES],
                'hero_eyebrow'  => ['type' => 'text', 'label' => 'Üst etiket (küçük başlık)'],
                'hero_title'    => ['type' => 'text', 'label' => 'Büyük başlık (H1). Boşsa sayfa başlığı kullanılır'],
                'hero_highlight'=> ['type' => 'text', 'label' => 'Başlıkta renkli vurgulanacak kelime(ler)'],
                'typed_words'   => ['type' => 'list', 'label' => 'Ana sayfa: değişen kelimeler (satır başına bir)'],
                'cta_label'     => ['type' => 'text', 'label' => 'Ana buton yazısı'],
                'cta_url'       => ['type' => 'text', 'label' => 'Ana buton bağlantısı'],
            ],
        ],
        'service' => [
            'label' => 'Hizmet', 'plural' => 'Hizmetler', 'base' => 'hizmetler', 'routable' => true,
            'nestable' => true, 'schema' => 'Service',
            'fields' => [
                'icon'     => ['type' => 'select', 'label' => 'İkon', 'options' => ICONS],
                'features' => ['type' => 'list', 'label' => 'Öne çıkan özellikler (satır başına bir)'],
                'process'  => ['type' => 'list', 'label' => 'Süreç adımları — "Başlık | açıklama"'],
                'faq'      => ['type' => 'list', 'label' => 'Bu hizmete özel SSS — "Soru | Cevap"'],
                'featured' => ['type' => 'bool', 'label' => 'Ana sayfada göster'],
            ],
        ],
        'solution' => [
            'label' => 'Çözüm', 'plural' => 'Sektörel Çözümler', 'base' => 'cozumler', 'routable' => true,
            'nestable' => true, 'schema' => 'Service',
            'fields' => [
                'sector'   => ['type' => 'text', 'label' => 'Sektör etiketi (ör. Kafe & Restoran)'],
                'mock'     => ['type' => 'select', 'label' => 'Önizleme görseli', 'options' => ['menu' => 'QR menü', 'cal' => 'Randevu takvimi', 'shop' => 'Mağaza']],
                'features' => ['type' => 'list', 'label' => 'Özellikler (satır başına bir)'],
                'faq'      => ['type' => 'list', 'label' => 'SSS — "Soru | Cevap"'],
                'featured' => ['type' => 'bool', 'label' => 'Ana sayfada göster'],
            ],
        ],
        'project' => [
            'label' => 'Proje', 'plural' => 'Projeler', 'base' => 'projeler', 'routable' => true,
            'nestable' => false, 'schema' => 'CreativeWork',
            'fields' => [
                'category' => ['type' => 'select', 'label' => 'Kategori', 'options' => ['app' => 'Uygulama', 'game' => 'Oyun', 'saas' => 'Abonelik platformu', 'web' => 'Web sitesi', 'media' => 'Müzik & Video']],
                'tag'      => ['type' => 'text', 'label' => 'Kısa etiket (ör. Pazaryeri Uygulaması)'],
                'status'   => ['type' => 'select', 'label' => 'Durum (boş bırakılırsa rozet gösterilmez)', 'options' => ['live' => 'Yayında', 'active' => 'Aktif', 'beta' => 'Beta', 'dev' => 'Geliştiriliyor', 'proto' => 'Prototip']],
                'mono'     => ['type' => 'text', 'label' => 'Kapak yazısı (boşsa proje adı)'],
                'art'      => ['type' => 'select', 'label' => 'Kapak deseni (görsel yoksa)', 'options' => ['a-imece' => 'Yeşil', 'a-gelsin' => 'Turuncu', 'a-huma' => 'Mavi gökyüzü', 'a-kurt' => 'Kırmızı arena', 'a-tanidik' => 'Lacivert', 'a-edegom' => 'Renkli', 'a-music' => 'Müzik (mor-turuncu dalga)', 'a-kurgum' => 'Film / animasyon', 'a-crm' => 'Panel / CRM']],
                'image_mode' => ['type' => 'select', 'label' => 'Öne çıkan görsel nasıl gösterilsin?', 'options' => ['cover' => 'Kapak (alanı doldurur)', 'icon' => 'Uygulama / oyun ikonu (ortada, köşeleri yuvarlak)']],
                'features' => ['type' => 'list', 'label' => 'Özellikler'],
                'tech'     => ['type' => 'list', 'label' => 'Teknolojiler'],
                'link'     => ['type' => 'text', 'label' => 'Canlı bağlantı / mağaza linki'],
                'youtube'  => ['type' => 'text', 'label' => 'YouTube kanal adresi (ör. https://www.youtube.com/@KurgumTV) — son videolar otomatik gösterilir'],
                'game'     => ['type' => 'game', 'label' => 'Oynanabilir oyun (HTML5 / WebGL .zip veya tek .html dosyası)'],
                'game_url' => ['type' => 'text', 'label' => 'veya oyunun harici adresi (itch.io, kendi sunucunuz…) — yukarıdaki yüklenen oyun önceliklidir'],
                'game_ratio' => ['type' => 'select', 'label' => 'Oyun ekranı oranı', 'options' => ['16/9' => 'Yatay 16:9', '9/16' => 'Dikey 9:16 (telefon)', '4/3' => '4:3', '1/1' => 'Kare']],
                'featured' => ['type' => 'bool', 'label' => 'Ana sayfada göster'],
            ],
        ],
        'post' => [
            'label' => 'Blog yazısı', 'plural' => 'Blog', 'base' => 'blog', 'routable' => true,
            'nestable' => false, 'schema' => 'BlogPosting',
            'fields' => [
                'category'  => ['type' => 'text', 'label' => 'Kategori'],
                'read_time' => ['type' => 'number', 'label' => 'Okuma süresi (dk)'],
                'author'    => ['type' => 'text', 'label' => 'Yazar'],
            ],
        ],
        'package' => [
            'label' => 'Paket', 'plural' => 'Paketler', 'base' => null, 'routable' => false,
            'nestable' => false,
            'fields' => [
                'group'    => ['type' => 'select', 'label' => 'Grup', 'options' => ['web' => 'Web Sitesi', 'mobil' => 'Mobil Uygulama', 'oyun' => 'Oyun', 'bakim' => 'Bakım & Ajans']],
                'features' => ['type' => 'list', 'label' => 'Dahil olanlar'],
                'excluded' => ['type' => 'list', 'label' => 'Dahil olmayanlar'],
                'time'     => ['type' => 'text', 'label' => 'Tahmini süre'],
                'popular'  => ['type' => 'bool', 'label' => '"En çok tercih edilen" rozeti'],
                'price_text' => ['type' => 'text', 'label' => 'Fiyat yazısı (boşsa "Ücretsiz Teklif")'],
            ],
        ],
        'faq' => [
            'label' => 'SSS', 'plural' => 'Sıkça Sorulanlar', 'base' => null, 'routable' => false,
            'nestable' => false,
            'fields' => [
                'group' => ['type' => 'text', 'label' => 'Grup (ör. Genel, Ödeme)'],
            ],
        ],
    ];
    return $t;
}

function ctype(string $type): ?array
{
    return content_types()[$type] ?? null;
}
