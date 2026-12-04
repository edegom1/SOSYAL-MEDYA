<?php /** $steps: [[başlık, açıklama], ...] */ ?>
<div class="steps" style="--cols:<?= min(5, max(1, count($steps))) ?>">
  <div class="steps-line"><i></i></div>
  <?php foreach ($steps as $i => [$t, $d]): ?>
  <div class="step"><div class="n"><?= sprintf('%02d', $i + 1) ?></div><div><h3><?= e($t) ?></h3><p><?= e($d) ?></p></div></div>
  <?php endforeach; ?>
</div>
