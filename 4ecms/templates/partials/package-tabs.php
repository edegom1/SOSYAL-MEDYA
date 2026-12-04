<?php
$groups = ['web' => 'Web Sitesi', 'mobil' => 'Mobil Uygulama', 'oyun' => 'Oyun', 'bakim' => 'Bakım & Ajans'];
$subj = ['web' => 'Web Sitesi', 'mobil' => 'Mobil Uygulama', 'oyun' => 'Oyun', 'bakim' => 'Bakım & Destek'];
$all = contents('package');
$by = [];
foreach ($all as $p) $by[$p['data']['group'] ?? 'web'][] = $p;
$groups = array_filter($groups, fn($k) => !empty($by[$k]), ARRAY_FILTER_USE_KEY);
$first = array_key_first($groups);
?>
<div class="ptabs rv" data-target="#planWrap" role="tablist" aria-label="Paket grupları">
  <?php foreach ($groups as $k => $l): ?><button type="button" role="tab" data-p="<?= e($k) ?>" class="<?= $k === $first ? 'on' : '' ?>" aria-selected="<?= $k === $first ? 'true' : 'false' ?>"><?= e($l) ?></button><?php endforeach; ?>
</div>
<div id="planWrap">
<?php foreach ($groups as $k => $l): ?>
  <div class="plans" data-panel="<?= e($k) ?>" role="tabpanel"<?= $k === $first ? '' : ' hidden' ?>>
  <?php foreach ($by[$k] as $p): $d = $p['data']; ?>
    <div class="spot plan<?= !empty($d['popular']) ? ' pop' : '' ?>">
      <?php if (!empty($d['popular'])): ?><span class="ribbon">EN ÇOK TERCİH EDİLEN</span><?php endif; ?>
      <h3><?= e($p['title']) ?></h3><p class="desc"><?= e($p['summary']) ?></p>
      <div class="quote-box"><span>Size özel fiyat</span><b><?= e($d['price_text'] ?? '' ?: 'Ücretsiz Teklif') ?></b><?php if (!empty($d['time'])): ?><em>⏱ <?= e($d['time']) ?></em><?php endif; ?></div>
      <ul>
        <?php foreach (list_lines($d['features'] ?? []) as $f): ?><li><?= icon('check') ?><span><?= e($f) ?></span></li><?php endforeach; ?>
        <?php foreach (list_lines($d['excluded'] ?? []) as $f): ?><li class="no"><?= icon('x') ?><span><?= e($f) ?></span></li><?php endforeach; ?>
      </ul>
      <a href="/teklif-al?konu=<?= rawurlencode($subj[$k]) ?>&amp;mesaj=<?= rawurlencode('Merhaba, "' . $p['title'] . '" paketi için teklif almak istiyorum.') ?>#form" class="btn <?= !empty($d['popular']) ? 'btn-primary' : 'btn-ghost' ?>" data-pick="<?= e($p['title']) ?>" data-subject="<?= e($subj[$k]) ?>">Teklif Al</a>
    </div>
  <?php endforeach; ?>
  </div>
<?php endforeach; ?>
</div>
