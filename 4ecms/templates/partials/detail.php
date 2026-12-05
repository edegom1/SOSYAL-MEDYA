<?php
/** Hizmet / çözüm detay sayfası (ortak). $page, $seo, $kind ('service'|'solution') */
$d = $page['data'];
$isSol = $kind === 'solution';
$root = content_by_path('/' . ($isSol ? 'cozumler' : 'hizmetler'));
$anc = ancestors($page);
$top = $anc[0] ?? $page;                       // dalın kökü
$kids = children_of((int) $page['id']);
$branch = children_of((int) $top['id']);       // kök altındaki tüm dallar
$features = list_lines($d['features'] ?? []);
$steps = pairs($d['process'] ?? []);
$faq = pairs($d['faq'] ?? []);
if ($faq) $seo['jsonld'][] = faq_jsonld($faq);
$toc = []; $body = add_heading_ids($page['body'], $toc);
$subject = $isSol ? 'Web Sitesi' : match (true) {
    str_contains($top['path'], 'mobil') => 'Mobil Uygulama', str_contains($top['path'], 'e-ticaret') => 'E-Ticaret',
    str_contains($top['path'], 'oyun') => 'Oyun', str_contains($top['path'], 'seo') => 'SEO',
    str_contains($top['path'], 'sosyal') => 'Sosyal Medya / Ajans', default => 'Web Sitesi' };
$quote = '/teklif-al?konu=' . rawurlencode($subject) . '&mesaj=' . rawurlencode('Merhaba, "' . $page['title'] . '" hakkında teklif almak istiyorum.') . '#form';
$eyebrow = $isSol ? ($d['sector'] ?? '' ?: 'Sektörel Çözüm') : ($anc ? end($anc)['title'] : 'Hizmetlerimiz');
$visual = $page['image'] ? media_url($page['image']) : service_art($page);
partial('page-hero', ['seo' => $seo, 'title' => $page['title'], 'eyebrow' => $eyebrow, 'lead' => $page['summary'], 'visual' => $visual, 'visual_alt' => $page['image'] ? ($page['image_alt'] ?: $page['title']) : $page['title'] . ' illüstrasyonu',
    'actions' => '<a href="' . e($quote) . '" class="btn btn-primary magnetic">Ücretsiz Teklif Al ' . icon('arrow') . '</a>'
        . (setting('phone') ? '<a href="' . e(whatsapp_url('Merhaba, "' . $page['title'] . '" hakkında bilgi almak istiyorum.')) . '" class="btn btn-ghost" target="_blank" rel="noopener">' . icon('whatsapp') . ' WhatsApp\'tan sorun</a>' : '')]);
?>
<section class="detail">
  <div class="wrap layout-side">
    <div class="detail-main">
      <?php if (false): ?><img class="detail-img" src="<?= e(media_url($page['image'])) ?>" alt="<?= e($page['image_alt'] ?: $page['title']) ?>" width="1200" height="630"><?php elseif ($isSol): ?><div class="detail-mock rv"><?php partial('sec-mock', ['mock' => $d['mock'] ?? 'menu']); ?></div><?php endif; ?>
      <?php if ($features): ?>
      <div class="feat-box rv"><h2>Neler sunuyoruz?</h2><ul class="feat-grid"><?php foreach ($features as $f): ?><li><?= icon('check') ?><span><?= e($f) ?></span></li><?php endforeach; ?></ul></div>
      <?php endif; ?>
      <article class="prose rv"><?= $body ?></article>

      <?php if ($kids): ?>
      <div class="sub-sec rv"><h2><?= e($page['title']) ?> kapsamındaki hizmetler</h2>
        <div class="sub-cards"><?php foreach ($kids as $k): ?>
          <a class="spot sub-card" href="<?= e($k['path']) ?>"><h3><?= e($k['title']) ?></h3><p><?= e($k['summary']) ?></p><span class="more">İncele <?= icon('arrow') ?></span></a>
        <?php endforeach; ?></div></div>
      <?php endif; ?>

      <?php if ($steps): ?>
      <div class="sub-sec rv"><h2>Nasıl çalışıyoruz?</h2>
        <ol class="proc-list"><?php foreach ($steps as $i => [$t, $x]): ?><li><span class="pn"><?= sprintf('%02d', $i + 1) ?></span><div><h3><?= e($t) ?></h3><p><?= e($x) ?></p></div></li><?php endforeach; ?></ol></div>
      <?php endif; ?>

      <?php if ($faq): ?>
      <div class="sub-sec"><h2 class="rv"><?= e($page['title']) ?> hakkında sık sorulanlar</h2><?php partial('faq-list', ['items' => $faq]); ?></div>
      <?php endif; ?>
    </div>

    <aside class="side-box">
      <?php partial('toc', ['toc' => $toc]); ?>
      <?php if ($branch): ?>
      <h2 class="side-h"><?= e($top['title']) ?></h2>
      <ul>
        <li><a href="<?= e($top['path']) ?>"<?= $top['id'] == $page['id'] ? ' class="on" aria-current="page"' : '' ?>>Genel bakış</a></li>
        <?php foreach ($branch as $b): ?><li><a href="<?= e($b['path']) ?>"<?= $b['id'] == $page['id'] ? ' class="on" aria-current="page"' : '' ?>><?= e($b['title']) ?></a></li>
          <?php foreach (children_of((int) $b['id']) as $bb): ?><li class="lvl2"><a href="<?= e($bb['path']) ?>"<?= $bb['id'] == $page['id'] ? ' class="on"' : '' ?>><?= e($bb['title']) ?></a></li><?php endforeach; ?>
        <?php endforeach; ?>
      </ul>
      <?php endif; ?>
      <div class="side-cta">
        <b>Projenizi konuşalım</b>
        <p>Ücretsiz ön görüşme, 24 saat içinde yazılı teklif.</p>
        <a href="<?= e($quote) ?>" class="btn btn-primary">Teklif Al</a>
        <?php if (setting('phone')): ?><a href="tel:<?= e(phone_href(setting('phone'))) ?>" class="btn btn-ghost"><?= icon('phone') ?> <?= e(setting('phone')) ?></a><?php endif; ?>
      </div>
    </aside>
  </div>
</section>

<?php
$others = array_values(array_filter(contents($isSol ? 'solution' : 'service', 0), fn($s) => $s['id'] != $top['id']));
if ($others): ?>
<section class="alt related">
  <div class="wrap">
    <div class="sec-head rv"><span class="eyebrow">Diğer <?= $isSol ? 'çözümler' : 'hizmetler' ?></span><h2>Bunlar da <span class="grad-text">ilginizi çekebilir.</span></h2></div>
    <?php if ($isSol): ?><div class="sectors"><?php foreach (array_slice($others, 0, 3) as $s) partial('solution-card', ['s' => $s]); ?></div>
    <?php else: ?><div class="services"><?php foreach (array_slice($others, 0, 3) as $s) partial('service-card', ['s' => $s]); ?></div><?php endif; ?>
  </div>
</section>
<?php endif; ?>
<?php partial('cta-band'); ?>
