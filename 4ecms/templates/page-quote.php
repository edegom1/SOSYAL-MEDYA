<?php partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'Ücretsiz Teklif', 'lead' => $page['summary']]); ?>
<section>
  <div class="wrap">
    <?php partial('wizard'); ?>
    <div class="quote-form">
      <div class="quote-aside rv">
        <h2>Son adım: <span class="grad-text">iletişim bilgileriniz</span></h2>
        <?php if (trim(strip_tags($page['body']))): ?><div class="prose"><?= $page['body'] ?></div><?php endif; ?>
        <ul class="ticks"><li><?= icon('check') ?> 24 saat içinde dönüş</li><li><?= icon('check') ?> Ücretsiz ön görüşme</li><li><?= icon('check') ?> Yazılı ve net teklif</li><li><?= icon('check') ?> Sizi bağlayan bir taahhüt yok</li></ul>
      </div>
      <div class="rv d1"><?php partial('contact-form', ['page' => $page]); ?></div>
    </div>
  </div>
</section>
