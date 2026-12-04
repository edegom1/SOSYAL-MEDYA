<?php
$items = contents('post');
partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'Blog', 'lead' => $page['summary']]);
$seo['jsonld'][] = ['@type' => 'Blog', 'name' => $page['title'], 'url' => abs_url($page['path']), 'blogPost' => array_map(fn($p) => ['@type' => 'BlogPosting', 'headline' => $p['title'], 'url' => abs_url($p['path']), 'datePublished' => date('c', strtotime($p['published_at'] ?: $p['created_at']))], $items)];
?>
<section>
  <div class="wrap">
    <?php if ($items): ?><div class="posts"><?php foreach ($items as $p) partial('post-card', ['p' => $p]); ?></div>
    <?php else: ?><p class="empty">Yakında burada yazılarımızı bulacaksınız.</p><?php endif; ?>
  </div>
</section>
<?php partial('cta-band'); ?>
