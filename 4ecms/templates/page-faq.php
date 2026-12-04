<?php
$items = contents('faq');
$groups = [];
foreach ($items as $f) $groups[$f['data']['group'] ?? 'Genel' ?: 'Genel'][] = [$f['title'], $f['body']];
$all = array_merge(...array_values($groups ?: [[]]));
if ($all) $seo['jsonld'][] = faq_jsonld($all);
partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'Sıkça Sorulanlar', 'lead' => $page['summary']]);
?>
<section>
  <div class="wrap">
    <?php foreach ($groups as $g => $pairs): ?>
      <?php if (count($groups) > 1): ?><h2 class="faq-group rv"><?= e($g) ?></h2><?php endif; ?>
      <?php partial('faq-list', ['items' => $pairs, 'open' => false]); ?>
    <?php endforeach; ?>
    <?php if (trim(strip_tags($page['body']))): ?><div class="prose page-body rv"><?= $page['body'] ?></div><?php endif; ?>
  </div>
</section>
<?php partial('cta-band', ['eyebrow' => 'Sorunuz mu var?', 'title' => 'Cevabını bulamadıysanız <span class="grad-text">bize yazın.</span>']); ?>
