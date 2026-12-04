<?php if (!empty($seo['breadcrumbs'])): $n = count($seo['breadcrumbs']); ?>
<nav class="crumbs" aria-label="Sayfa yolu">
  <ol>
  <?php foreach ($seo['breadcrumbs'] as $i => [$label, $href]): ?>
    <li><?php if ($i < $n - 1): ?><a href="<?= e($href) ?>"><?= e($label) ?></a><?php else: ?><span aria-current="page"><?= e($label) ?></span><?php endif; ?></li>
  <?php endforeach; ?>
  </ol>
</nav>
<?php endif; ?>
