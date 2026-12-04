<article class="spot sector rv">
  <?php partial('sec-mock', ['mock' => $s['data']['mock'] ?? 'menu']); ?>
  <div class="sector-body"><span class="tag"><?= e($s['data']['sector'] ?? '') ?></span>
    <h3><a class="stretch" href="<?= e($s['path']) ?>"><?= e($s['title']) ?></a></h3>
    <p><?= e($s['summary']) ?></p>
    <?php if ($f = array_slice(list_lines($s['data']['features'] ?? []), 0, 3)): ?><ul class="mini"><?php foreach ($f as $x): ?><li><?= e($x) ?></li><?php endforeach; ?></ul><?php endif; ?>
    <span class="more">Çözümü incele <?= icon('arrow') ?></span>
  </div>
</article>
