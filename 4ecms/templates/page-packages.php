<?php partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'Paketler', 'lead' => $page['summary']]); ?>
<section>
  <div class="wrap">
    <?php partial('package-tabs'); ?>
    <p class="price-foot">Teklif almak ücretsizdir ve sizi hiçbir şekilde bağlamaz. Paket içerikleri ihtiyacınıza göre esnetilebilir.</p>
    <?php if (trim(strip_tags($page['body']))): ?><div class="prose page-body rv"><?= $page['body'] ?></div><?php endif; ?>
    <?php partial('wizard'); ?>
  </div>
</section>
<?php partial('cta-band'); ?>
