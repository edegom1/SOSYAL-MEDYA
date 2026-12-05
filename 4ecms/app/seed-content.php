<?php
/**
 * Başlangıç içerikleri. seed_insert_items() biçiminde dizi döndürür.
 * Parçalar app/seed-data/ altında tutulur; sıra önemlidir (üst içerikler önce).
 * extra.php: slug => HTML, ilgili içeriğin gövdesinin sonuna eklenir.
 */
$dir = __DIR__ . '/seed-data/';
$items = array_merge(
    require $dir . 'pages.php',
    require $dir . 'services.php',
    require $dir . 'solutions.php',
    require $dir . 'projects.php',
    require $dir . 'posts.php',
    require $dir . 'packages-faq.php',
);
$extra = require $dir . 'extra.php';
$apply = function (array $list) use (&$apply, $extra): array {
    foreach ($list as &$it) {
        if (isset($it['slug'], $extra[$it['slug']])) $it['body'] = ($it['body'] ?? '') . "\n" . $extra[$it['slug']];
        if (!empty($it['children'])) $it['children'] = $apply($it['children']);
    }
    return $list;
};
return $apply($items);
