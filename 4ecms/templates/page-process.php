<?php
$steps = [];
if (!$steps) $steps = [['Keşif', 'İhtiyacı, hedef kitleyi ve kapsamı birlikte netleştiriyoruz.'], ['Tasarım', 'Tıklanabilir prototip; onayınız olmadan kodlama yok.'], ['Geliştirme', 'Haftalık demo bağlantısıyla canlı takip.'], ['Test & Yayın', 'Cihaz testleri, sunucu ve mağaza süreçleri.'], ['Büyüme', 'Bakım, SEO ve sosyal medya ile büyüme.']];
partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'Çalışma Süreci', 'lead' => $page['summary']]);
$toc = []; $body = add_heading_ids($page['body'], $toc);
?>
<section>
  <div class="wrap">
    <?php partial('steps', ['steps' => $steps]); ?>
    <div class="layout-side page-body">
      <div class="prose rv"><?= $body ?></div>
      <aside class="side-box rv"><?php partial('toc', ['toc' => $toc]); ?><a href="/teklif-al" class="btn btn-primary">Ücretsiz Teklif Al</a></aside>
    </div>
  </div>
</section>
<?php partial('cta-band'); ?>
