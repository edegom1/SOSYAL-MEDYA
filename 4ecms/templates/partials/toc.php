<?php if (count($toc ?? []) >= 3): ?>
<nav class="toc" aria-label="İçindekiler"><h2>İçindekiler</h2><ol>
<?php foreach ($toc as $t): ?><li class="toc-<?= e($t['level']) ?>"><a href="#<?= e($t['id']) ?>"><?= e($t['text']) ?></a></li><?php endforeach; ?>
</ol></nav>
<?php endif; ?>
