<?php
$cur = $page['path'] ?? '';
$active = fn(string $u) => $u !== '/' && $cur !== '' && ($cur === $u || str_starts_with($cur, rtrim($u, '/') . '/'));
?>
<header class="nav" id="nav">
  <div class="wrap">
    <a href="/" class="logo" aria-label="<?= e(setting('site_name', '4E Yazılım')) ?> ana sayfa">
      <img class="logo-emb" src="/assets/img/logo-amblem.webp" alt="" width="50" height="50">
      <img class="logo-word" src="/assets/img/logo-yazi.webp" alt="<?= e(setting('site_name', '4E Yazılım')) ?>" width="118" height="22">
    </a>
    <nav class="menu" id="menu" aria-label="Ana menü">
      <?php foreach (menu_tree('main') as $m): $has = !empty($m['children']); ?>
        <div class="mi<?= $has ? ' has-sub' : '' ?>">
          <a href="<?= e(url($m['url'])) ?>"<?= $active($m['url']) ? ' class="active" aria-current="page"' : '' ?>><?= e($m['label']) ?><?php if ($has): ?> <span class="caret" aria-hidden="true">▾</span><?php endif; ?></a>
          <?php if ($has): ?>
          <div class="sub">
            <?php foreach ($m['children'] as $ch): ?><a href="<?= e(url($ch['url'])) ?>"><?= e($ch['label']) ?></a><?php endforeach; ?>
          </div>
          <?php endif; ?>
        </div>
      <?php endforeach; ?>
      <a href="<?= e(url(setting('cta_url', '/teklif-al'))) ?>" class="btn btn-primary btn-sm menu-cta-mobile">Teklif Al</a>
    </nav>
    <a href="<?= e(url(setting('cta_url', '/teklif-al'))) ?>" class="btn btn-primary btn-sm cta-desk"><?= e(setting('cta_label', 'Teklif Al')) ?></a>
    <button class="burger" id="burger" aria-label="Menüyü aç" aria-expanded="false" aria-controls="menu"><span></span><span></span><span></span></button>
  </div>
</header>
