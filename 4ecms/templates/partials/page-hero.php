<?php
/** İç sayfa üst alanı: breadcrumb + H1 + açıklama. Değişkenler: $seo, $title, $lead, $eyebrow, $highlight */
$title = $title ?? '';
$h = $highlight ?? '';
$titleHtml = e($title);
if ($h && mb_stripos($title, $h) !== false) {
    $pos = mb_stripos($title, $h);
    $titleHtml = e(mb_substr($title, 0, $pos)) . '<span class="grad-text">' . e(mb_substr($title, $pos, mb_strlen($h))) . '</span>' . e(mb_substr($title, $pos + mb_strlen($h)));
}
?>
<section class="page-hero<?= !empty($visual) ? ' has-visual' : '' ?>">
  <div class="grid-bg"></div><div class="orb o1"></div><div class="orb o2"></div>
  <div class="wrap">
    <div class="ph-text">
    <?php partial('breadcrumbs', ['seo' => $seo]); ?>
    <?php if (!empty($eyebrow)): ?><span class="eyebrow"><?= e($eyebrow) ?></span><?php endif; ?>
    <h1><?= $titleHtml ?></h1>
    <?php if (!empty($lead)): ?><p class="lead"><?= e($lead) ?></p><?php endif; ?>
    <?php if (!empty($actions)): ?><div class="hero-ctas"><?= $actions ?></div><?php endif; ?>
    </div>
    <?php if (!empty($visual)): ?><figure class="ph-visual"><img src="<?= e($visual) ?>" alt="<?= e($visual_alt ?? $title) ?>" width="600" height="420" fetchpriority="high"></figure><?php endif; ?>
  </div>
</section>
