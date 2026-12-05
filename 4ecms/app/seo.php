<?php
/** SEO: meta etiketleri, yapılandırılmış veri (JSON-LD), sitemap.xml, robots.txt */

/**
 * Bir içerik için tüm SEO verisini üretir.
 * Şablonlar ek JSON-LD ekleyebilir: $seo['jsonld'][] = [...]
 */
function seo_for(?array $c, array $over = []): array
{
    $site = setting('site_name', '4E Yazılım');
    $title = $c ? ($c['meta_title'] ?: $c['title']) : ($over['title'] ?? $site);
    $isHome = $c && $c['path'] === '/';
    $fullTitle = $isHome ? ($c['meta_title'] ?: $site . ' | ' . setting('site_tagline')) : $title . ' | ' . $site;
    $desc = $c ? ($c['meta_description'] ?: ($c['summary'] ?: excerpt($c['body'] ?? '', 158))) : '';
    $desc = $desc ?: setting('default_meta_description');
    $canonical = $c ? ($c['canonical'] ?: abs_url($c['path'] ?? '/')) : abs_url(request_path());
    $image = $c && $c['image'] ? abs_url(media_url($c['image'])) : abs_url(setting('og_image', '/assets/img/og-image.jpg'));

    $seo = array_merge([
        'title' => $fullTitle,
        'description' => mb_substr($desc, 0, 300),
        'canonical' => $canonical,
        'robots' => ($c && $c['noindex']) ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1',
        'og_type' => $c && $c['type'] === 'post' ? 'article' : 'website',
        'image' => $image,
        'breadcrumbs' => [],
        'jsonld' => [],
    ], $over);

    // breadcrumb: Ana Sayfa > (liste sayfası) > üstler > bu sayfa
    if ($c && !$isHome) {
        $bc = [['Ana Sayfa', '/']];
        $t = ctype($c['type']);
        if ($t && $t['base'] && ($idx = content_by_path('/' . $t['base']))) $bc[] = [$idx['title'], $idx['path']];
        foreach (ancestors($c) as $a) if ($a['path'] && $a['path'] !== '/') $bc[] = [$a['title'], $a['path']];
        $bc[] = [$c['title'], $c['path']];
        // tekrarları temizle
        $seen = []; $seo['breadcrumbs'] = array_values(array_filter($bc, function ($b) use (&$seen) { if (isset($seen[$b[1]])) return false; return $seen[$b[1]] = true; }));
    }
    return $seo;
}

function org_jsonld(): array
{
    $sameAs = array_values(array_filter([setting('instagram') ? 'https://www.instagram.com/' . ltrim(setting('instagram'), '@') . '/' : '', setting('linkedin'), setting('youtube')]));
    $org = [
        '@type' => ['Organization', 'ProfessionalService'],
        '@id' => base_url() . '/#organization',
        'name' => setting('site_name', '4E Yazılım'),
        'url' => base_url() . '/',
        'logo' => abs_url('/assets/img/logo-amblem.webp'),
        'image' => abs_url(setting('og_image', '/assets/img/og-image.jpg')),
        'description' => setting('default_meta_description'),
        'email' => setting('email'),
        'telephone' => setting('phone') ? phone_href(setting('phone')) : null,
        'address' => ['@type' => 'PostalAddress', 'addressLocality' => setting('city', 'Samsun'), 'addressRegion' => setting('region', 'Samsun'), 'addressCountry' => 'TR', 'streetAddress' => setting('address') ?: null],
        'areaServed' => ['@type' => 'Country', 'name' => 'Türkiye'],
        'founder' => setting('founder') ? ['@type' => 'Person', 'name' => setting('founder')] : null,
        'sameAs' => $sameAs ?: null,
        'priceRange' => '₺₺',
    ];
    return array_filter($org, fn($v) => $v !== null && $v !== '');
}

/** Sayfanın <head> içine basılacak tüm JSON-LD grafiği. */
function jsonld_graph(?array $c, array $seo): string
{
    $graph = [org_jsonld(), [
        '@type' => 'WebSite', '@id' => base_url() . '/#website', 'url' => base_url() . '/',
        'name' => setting('site_name', '4E Yazılım'), 'inLanguage' => 'tr-TR', 'publisher' => ['@id' => base_url() . '/#organization'],
    ]];
    if ($c) {
        $type = ctype($c['type'])['schema'] ?? 'WebPage';
        $node = [
            '@type' => $type, '@id' => $seo['canonical'] . '#main', 'url' => $seo['canonical'],
            'name' => $c['title'], 'description' => $seo['description'], 'inLanguage' => 'tr-TR',
        ];
        if ($type === 'Service') { $node['provider'] = ['@id' => base_url() . '/#organization']; $node['areaServed'] = 'Türkiye'; $node['serviceType'] = $c['title']; }
        if ($type === 'BlogPosting') {
            $node += ['headline' => $c['title'], 'datePublished' => date('c', strtotime($c['published_at'] ?: $c['created_at'])), 'dateModified' => date('c', strtotime($c['updated_at'])),
                'author' => ['@type' => 'Person', 'name' => $c['data']['author'] ?? setting('founder', setting('site_name'))], 'publisher' => ['@id' => base_url() . '/#organization'],
                'image' => $seo['image'], 'mainEntityOfPage' => $seo['canonical']];
        }
        if ($type === 'WebPage' || $type === 'CreativeWork') $node['isPartOf'] = ['@id' => base_url() . '/#website'];
        $graph[] = $node;
    }
    if ($seo['breadcrumbs']) {
        $items = [];
        foreach ($seo['breadcrumbs'] as $i => $b) $items[] = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $b[0], 'item' => abs_url($b[1])];
        $graph[] = ['@type' => 'BreadcrumbList', 'itemListElement' => $items];
    }
    foreach ($seo['jsonld'] as $j) $graph[] = $j;
    return json_encode(['@context' => 'https://schema.org', '@graph' => $graph], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

/** [soru, cevap] çiftlerinden FAQPage şeması */
function faq_jsonld(array $pairs): array
{
    return ['@type' => 'FAQPage', 'mainEntity' => array_map(fn($p) => [
        '@type' => 'Question', 'name' => $p[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => strip_tags($p[1])],
    ], $pairs)];
}

function render_sitemap(): string
{
    $rows = db()->query("SELECT path, updated_at, type, image, noindex FROM contents WHERE status='published' AND path IS NOT NULL AND noindex = 0 AND (canonical = '' OR canonical IS NULL) ORDER BY CASE WHEN path='/' THEN 0 ELSE 1 END, type, sort")->fetchAll();
    $x = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";
    foreach ($rows as $r) {
        $x .= '  <url><loc>' . e(abs_url($r['path'])) . '</loc><lastmod>' . date('Y-m-d', strtotime($r['updated_at'])) . '</lastmod>';
        if ($r['image']) $x .= '<image:image><image:loc>' . e(abs_url(media_url($r['image']))) . '</image:loc></image:image>';
        $x .= "</url>\n";
    }
    return $x . '</urlset>';
}

function render_robots(): string
{
    $admin = cfg('admin_path');
    $extra = trim(setting('robots_extra'));
    return "User-agent: *\nAllow: /\nDisallow: /$admin\nDisallow: /form/\nDisallow: /*?*q=\n" . ($extra ? $extra . "\n" : '') . "\nSitemap: " . base_url() . "/sitemap.xml\nHost: " . parse_url(base_url(), PHP_URL_HOST) . "\n";
}
