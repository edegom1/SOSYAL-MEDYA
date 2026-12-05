<?php /** $items: [[soru, cevap(html)], ...]; $open: ilk açık mı */ ?>
<div class="faq">
<?php foreach ($items as $i => [$q, $a]): $o = ($open ?? true) && $i === 0; ?>
  <div class="qa rv<?= $o ? ' open' : '' ?>"><button type="button" aria-expanded="<?= $o ? 'true' : 'false' ?>"><span><?= e($q) ?></span><span class="pm" aria-hidden="true"></span></button>
  <div class="ans"><div><div class="ans-body"><?= str_contains($a, '<') ? $a : '<p>' . e($a) . '</p>' ?></div></div></div></div>
<?php endforeach; ?>
</div>
