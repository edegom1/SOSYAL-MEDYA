<?php /** $s: service/solution içerik, $n: numara */ $kids = children_of((int) $s['id']); ?>
<article class="spot svc rv">
  <?php if (isset($n)): ?><span class="num"><?= sprintf('%02d', $n) ?></span><?php endif; ?>
  <?php $art = $s['image'] ? media_url($s['image']) : service_art($s); if ($art): ?><div class="svc-art"><img src="<?= e($art) ?>" alt="" width="600" height="420" loading="lazy"></div><?php else: ?>
  <div class="ico"><?= icon($s['data']['icon'] ?? 'star') ?></div><?php endif; ?>
  <h3><a class="stretch" href="<?= e($s['path']) ?>"><?= e($s['title']) ?></a></h3>
  <p><?= e($s['summary']) ?></p>
  <?php if ($kids): ?><ul class="sub-links"><?php foreach ($kids as $k): ?><li><a href="<?= e($k['path']) ?>"><?= e($k['title']) ?></a></li><?php endforeach; ?></ul><?php endif; ?>
  <span class="more">Detaylı incele <?= icon('arrow') ?></span>
</article>
