<?php
partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?? '' ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?? '', 'lead' => $page['summary']]);
$toc = []; $body = add_heading_ids($page['body'], $toc);
$kids = children_of((int) $page['id']);
$siblings = $page['parent_id'] ? children_of((int) $page['parent_id']) : [];
?>
<section>
  <div class="wrap layout-side">
    <article class="prose rv"><?= $body ?></article>
    <aside class="side-box rv">
      <?php partial('toc', ['toc' => $toc]); ?>
      <?php if ($kids || $siblings): ?><h2 class="side-h">Bu bölümde</h2><ul><?php foreach ($kids ?: $siblings as $k): ?><li><a href="<?= e($k['path']) ?>"<?= $k['id'] == $page['id'] ? ' class="on"' : '' ?>><?= e($k['title']) ?></a></li><?php endforeach; ?></ul><?php endif; ?>
      <a href="/teklif-al" class="btn btn-primary">Ücretsiz Teklif Al</a>
    </aside>
  </div>
</section>
<?php partial('cta-band'); ?>
