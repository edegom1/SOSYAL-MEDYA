<?php
$items = contents('project');
$cats = ['app' => 'Uygulamalar', 'game' => 'Oyunlar', 'saas' => 'Abonelik Platformları', 'web' => 'Web Siteleri', 'media' => 'Müzik & Video'];
$used = array_unique(array_map(fn($p) => $p['data']['category'] ?? '', $items));
partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'Projeler & Ürünler', 'lead' => $page['summary']]);
?>
<section>
  <div class="wrap">
    <div class="filters rv" data-target="#works" role="group" aria-label="Projeleri filtrele">
      <button type="button" class="on" data-f="all" aria-pressed="true">Tümü</button>
      <?php foreach ($cats as $k => $l): if (in_array($k, $used, true) || ($k === 'app' && in_array('saas', $used, true))): ?><button type="button" data-f="<?= $k ?>" aria-pressed="false"><?= e($l) ?></button><?php endif; endforeach; ?>
    </div>
    <div class="works" id="works"><?php foreach ($items as $p) partial('project-card', ['p' => $p]); ?></div>
    <?php if (trim(strip_tags($page['body']))): ?><div class="prose page-body rv"><?= $page['body'] ?></div><?php endif; ?>
  </div>
</section>
<?php
$ld = ['@context' => 'https://schema.org', '@type' => 'ItemList', 'name' => 'Projeler & Ürünler', 'itemListElement' => []];
foreach (array_values($items) as $i => $p) $ld['itemListElement'][] = ['@type' => 'ListItem', 'position' => $i + 1, 'url' => abs_url($p['path']), 'name' => $p['title']];
?>
<script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) ?></script>
<?php partial('cta-band', ['title' => 'Sıradaki proje <span class="grad-text">sizinki</span> olsun.']); ?>
