<?php
/** İlk kurulum verisi: ayarlar, menüler ve başlangıç içerikleri. */

function seed_database(PDO $pdo): void
{
    $pdo->beginTransaction();
    $settings = [
        'site_name' => '4E Yazılım',
        'site_tagline' => 'Web Tasarım, Mobil Uygulama ve Yazılım Ajansı — Samsun',
        'default_meta_description' => 'Samsun merkezli yazılım ajansı 4E Yazılım: kurumsal web sitesi, e-ticaret, mobil uygulama, oyun geliştirme ve SEO. Ücretsiz teklif alın.',
        'footer_text' => 'Web sitesi, mobil uygulama, oyun ve dijital ajans hizmetleri. Fikrini koda, kodu kazanca dönüştürüyoruz.',
        'email' => '4eyazilim@gmail.com',
        'phone' => '0552 077 75 65',
        'whatsapp' => '0552 077 75 65',
        'founder' => 'Emre Özdemir',
        'instagram' => '4eyazilim',
        'city' => 'Samsun', 'region' => 'Samsun', 'address' => '', 'address_display' => 'Samsun · Türkiye geneline uzaktan hizmet',
        'cta_label' => 'Teklif Al', 'cta_url' => '/teklif-al',
        'cache_enabled' => '1', 'indexnow_enabled' => '1',
        'og_image' => '/assets/img/og-image.jpg',
        'data_version' => '2',
    ];
    $st = $pdo->prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    foreach ($settings as $k => $v) $st->execute([$k, $v]);

    $menus = [
        'main' => [
            ['Hizmetler', '/hizmetler', [
                ['Web Sitesi Tasarımı', '/hizmetler/web-sitesi-tasarimi'],
                ['Mobil Uygulama Geliştirme', '/hizmetler/mobil-uygulama-gelistirme'],
                ['E-Ticaret Sitesi', '/hizmetler/e-ticaret-sitesi'],
                ['Oyun Geliştirme', '/hizmetler/oyun-gelistirme'],
                ['SEO Hizmeti', '/hizmetler/seo-hizmeti'],
                ['Sosyal Medya Yönetimi', '/hizmetler/sosyal-medya-yonetimi'],
            ]],
            ['Çözümler', '/cozumler', [
                ['QR Menü Sistemi', '/cozumler/qr-menu-sistemi'],
                ['Online Randevu Sistemi', '/cozumler/online-randevu-sistemi'],
                ['Yerel Mağaza E-Ticaret', '/cozumler/yerel-magaza-e-ticaret'],
            ]],
            ['Projeler', '/projeler', []],
            ['Paketler', '/paketler', []],
            ['Blog', '/blog', []],
            ['Kurumsal', '/hakkimizda', [
                ['Hakkımızda', '/hakkimizda'],
                ['Çalışma Sürecimiz', '/calisma-sureci'],
                ['Sıkça Sorulan Sorular', '/sss'],
            ]],
            ['İletişim', '/iletisim', []],
        ],
        'footer' => [
            ['Hakkımızda', '/hakkimizda', []], ['Projeler', '/projeler', []], ['Paketler', '/paketler', []],
            ['Blog', '/blog', []], ['Sıkça Sorulan Sorular', '/sss', []], ['Teklif Al', '/teklif-al', []],
        ],
        'legal' => [
            ['KVKK Aydınlatma Metni', '/kvkk-aydinlatma-metni', []], ['Gizlilik Politikası', '/gizlilik-politikasi', []],
            ['Çerez Politikası', '/cerez-politikasi', []],
        ],
    ];
    $mi = $pdo->prepare('INSERT INTO menu_items (menu, parent_id, label, url, sort) VALUES (?,?,?,?,?)');
    foreach ($menus as $menu => $items) {
        foreach ($items as $i => [$label, $u, $kids]) {
            $mi->execute([$menu, null, $label, $u, $i]);
            $pid = (int) $pdo->lastInsertId();
            foreach ($kids as $j => [$l2, $u2]) $mi->execute([$menu, $pid, $l2, $u2, $j]);
        }
    }

    $file = __DIR__ . '/seed-content.php';
    $items = is_file($file) ? require $file : [];
    if (!$items) $items = [['type' => 'page', 'title' => 'Ana Sayfa', 'slug' => '', 'data' => ['template' => 'home']]];
    seed_insert_items($pdo, $items, null);
    $pdo->commit();
}

/**
 * Öğe biçimi: ['type','title','slug'?,'summary'?,'body'?,'data'?,'meta_title'?,'meta_description'?,'focus_keyword'?,'children'=>[...]]
 * slug verilmezse başlıktan üretilir. Yol (path) üstlere göre otomatik hesaplanır.
 */
function seed_insert_items(PDO $pdo, array $items, ?int $parent): void
{
    $ins = $pdo->prepare('INSERT INTO contents (type, parent_id, title, slug, path, summary, body, data, meta_title, meta_description, focus_keyword, sort, status, published_at, noindex)
        VALUES (:type, :parent, :title, :slug, NULL, :summary, :body, :data, :mt, :md, :fk, :sort, :status, :pub, :noindex)');
    foreach ($items as $i => $it) {
        $slug = array_key_exists('slug', $it) ? $it['slug'] : slugify($it['title']);
        $ins->execute([
            ':type' => $it['type'], ':parent' => $parent, ':title' => $it['title'], ':slug' => $slug,
            ':summary' => $it['summary'] ?? '', ':body' => $it['body'] ?? '',
            ':data' => json_encode($it['data'] ?? [], JSON_UNESCAPED_UNICODE),
            ':mt' => $it['meta_title'] ?? '', ':md' => $it['meta_description'] ?? '', ':fk' => $it['focus_keyword'] ?? '',
            ':sort' => $it['sort'] ?? $i, ':status' => $it['status'] ?? 'published',
            ':pub' => $it['published_at'] ?? date('Y-m-d H:i:s'), ':noindex' => (int) ($it['noindex'] ?? 0),
        ]);
        $id = (int) $pdo->lastInsertId();
        $row = $pdo->query('SELECT * FROM contents WHERE id = ' . $id)->fetch();
        $path = compute_path($row);
        if ($path !== null) $pdo->prepare('UPDATE contents SET path = ? WHERE id = ?')->execute([$path, $id]);
        if (!empty($it['children'])) seed_insert_items($pdo, $it['children'], $id);
    }
}
