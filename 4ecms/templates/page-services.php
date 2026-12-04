<?php
$items = contents('service', 0);
partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'Hizmetler', 'lead' => $page['summary']]);
$seo['jsonld'][] = ['@type' => 'ItemList', 'itemListElement' => array_map(fn($s, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'url' => abs_url($s['path']), 'name' => $s['title']], $items, array_keys($items))];
?>
<section>
  <div class="wrap">
    <div class="services"><?php foreach ($items as $i => $s) partial('service-card', ['s' => $s, 'n' => $i + 1]); ?></div>
    <?php if (trim(strip_tags($page['body']))): ?><div class="prose page-body rv"><?= $page['body'] ?></div><?php endif; ?>
  </div>
</section>
<?php partial('cta-band'); ?>
