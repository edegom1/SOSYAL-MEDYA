<?php
$items = contents('solution', 0);
partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'Sektörel Çözümler', 'lead' => $page['summary']]);
?>
<section>
  <div class="wrap">
    <div class="sectors"><?php foreach ($items as $s) partial('solution-card', ['s' => $s]); ?></div>
    <?php partial('digital-block'); ?>
    <?php if (trim(strip_tags($page['body']))): ?><div class="prose page-body rv"><?= $page['body'] ?></div><?php endif; ?>
  </div>
</section>
<?php partial('cta-band'); ?>
