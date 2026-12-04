<?php
$d = $page['data'];
$toc = []; $body = add_heading_ids($page['body'], $toc);
$date = $page['published_at'] ?: $page['created_at'];
$author = $d['author'] ?? '' ?: setting('founder', setting('site_name'));
$url = abs_url($page['path']); $t = rawurlencode($page['title']);
$related = array_values(array_filter(contents('post', null, 4), fn($p) => $p['id'] != $page['id']));
?>
<article class="post">
  <header class="page-hero post-hero">
    <div class="grid-bg"></div><div class="orb o1"></div>
    <div class="wrap">
      <?php partial('breadcrumbs', ['seo' => $seo]); ?>
      <?php if (!empty($d['category'])): ?><span class="eyebrow"><?= e($d['category']) ?></span><?php endif; ?>
      <h1><?= e($page['title']) ?></h1>
      <?php if ($page['summary']): ?><p class="lead"><?= e($page['summary']) ?></p><?php endif; ?>
      <p class="post-meta big"><span><?= e($author) ?></span> · <time datetime="<?= e(date('c', strtotime($date))) ?>"><?= e(tr_date($date)) ?></time><?php if (!empty($d['read_time'])): ?> · <?= (int) $d['read_time'] ?> dk okuma<?php endif; ?><?php if (substr($page['updated_at'], 0, 10) > substr($date, 0, 10)): ?> · Güncellendi: <time datetime="<?= e(date('c', strtotime($page['updated_at']))) ?>"><?= e(tr_date($page['updated_at'])) ?></time><?php endif; ?></p>
    </div>
  </header>
  <div class="wrap layout-side post-wrap">
    <div>
      <?php if ($page['image']): ?><img class="detail-img" src="<?= e(media_url($page['image'])) ?>" alt="<?= e($page['image_alt'] ?: $page['title']) ?>" width="1200" height="630"><?php endif; ?>
      <div class="prose"><?= $body ?></div>
      <div class="share"><span>Paylaş:</span>
        <a href="https://wa.me/?text=<?= $t ?>%20<?= rawurlencode($url) ?>" target="_blank" rel="noopener nofollow">WhatsApp</a>
        <a href="https://www.linkedin.com/sharing/share-offsite/?url=<?= rawurlencode($url) ?>" target="_blank" rel="noopener nofollow">LinkedIn</a>
        <a href="https://x.com/intent/post?text=<?= $t ?>&amp;url=<?= rawurlencode($url) ?>" target="_blank" rel="noopener nofollow">X</a>
      </div>
    </div>
    <aside class="side-box">
      <?php partial('toc', ['toc' => $toc]); ?>
      <div class="side-cta"><b>Bu konuda yardım mı lazım?</b><p>Ücretsiz ön görüşmede işletmenize özel yol haritası çıkaralım.</p><a href="/teklif-al#form" class="btn btn-primary">Teklif Al</a></div>
    </aside>
  </div>
</article>
<?php if ($related): ?>
<section class="alt related"><div class="wrap">
  <div class="sec-head rv"><span class="eyebrow">Okumaya devam</span><h2>İlgili <span class="grad-text">yazılar</span></h2></div>
  <div class="posts"><?php foreach (array_slice($related, 0, 3) as $p) partial('post-card', ['p' => $p]); ?></div>
</div></section>
<?php endif; ?>
<?php partial('cta-band'); ?>
