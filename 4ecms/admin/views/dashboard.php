<div class="page-head"><h1>Panel</h1>
  <div class="actions">
    <a class="btn ghost sm" href="/" target="_blank" rel="noopener">Siteyi görüntüle</a>
    <a class="btn ghost sm" href="/sitemap.xml" target="_blank" rel="noopener">sitemap.xml</a>
    <form method="post" action="<?= A('onbellek') ?>"><?= csrf_field() ?><button class="btn ghost sm">Önbelleği temizle</button></form>
  </div>
</div>

<div class="stats">
  <a class="stat hl" href="<?= A('mesajlar') ?>"><b><?= $unread ?></b><span>Okunmamış teklif talebi</span></a>
  <?php foreach ($counts as $t => $n): ?>
    <a class="stat" href="<?= A("icerik/$t") ?>"><b><?= $n ?></b><span><?= e(ctype($t)['plural']) ?></span></a>
  <?php endforeach; ?>
</div>

<div class="grid2">
  <section class="card">
    <h2>SEO sağlığı</h2>
    <p class="muted">Yayındaki sayfaların ortalama SEO puanı: <?= score_badge($avg) ?></p>
    <ul class="health">
      <li><span>Meta açıklaması boş</span><b class="<?= $health['nodesc'] ? 'warn' : 'okc' ?>"><?= $health['nodesc'] ?></b><?php if ($health['nodesc']): ?> <a href="#" data-seo="nodesc">Göster</a><?php endif; ?></li>
      <li><span>Meta başlığı 60 karakteri aşıyor</span><b class="<?= $health['longtitle'] ? 'warn' : 'okc' ?>"><?= $health['longtitle'] ?></b><?php if ($health['longtitle']): ?> <a href="#" data-seo="longtitle">Göster</a><?php endif; ?></li>
      <li><span>Öne çıkan görseli yok</span><b class="<?= $health['noimage'] ? 'warn' : 'okc' ?>"><?= $health['noimage'] ?></b><?php if ($health['noimage']): ?> <a href="#" data-seo="noimage">Göster</a><?php endif; ?></li>
    </ul>
    <div class="seo-links" id="seoLinks" hidden>
      <?php foreach (['page','service','solution','project','post'] as $t): ?>
        <a class="chip" data-type="<?= $t ?>" href="#"><?= e(ctype($t)['plural']) ?></a>
      <?php endforeach; ?>
    </div>
    <p class="muted small">Son IndexNow bildirimi: <?= e(setting('indexnow_last', 'henüz yok')) ?></p>
  </section>

  <section class="card">
    <div class="card-head"><h2>Son teklif talepleri</h2><a href="<?= A('mesajlar') ?>">Tümü →</a></div>
    <?php if (!$latest): ?><p class="muted">Henüz mesaj yok.</p><?php else: ?>
    <table class="tbl"><tbody>
      <?php foreach ($latest as $m): ?>
      <tr class="<?= $m['is_read'] ? '' : 'unread' ?>"><td><a href="<?= A('mesajlar/' . $m['id']) ?>"><?= e($m['name']) ?></a><div class="muted small"><?= e(excerpt((string) $m['message'], 70)) ?></div></td><td class="nowrap muted small"><?= e($m['subject']) ?><br><?= e(adm_dt($m['created_at'])) ?></td></tr>
      <?php endforeach; ?>
    </tbody></table>
    <?php endif; ?>
  </section>
</div>

<section class="card">
  <h2>Hızlı başlangıç</h2>
  <div class="quick">
    <a class="btn sm" href="<?= A('icerik/post/yeni') ?>">+ Blog yazısı</a>
    <a class="btn sm" href="<?= A('icerik/service/yeni') ?>">+ Hizmet</a>
    <a class="btn sm" href="<?= A('icerik/project/yeni') ?>">+ Proje</a>
    <a class="btn sm" href="<?= A('icerik/page/yeni') ?>">+ Sayfa</a>
    <a class="btn ghost sm" href="<?= A('ayarlar?sekme=seo') ?>">Arama motoru ayarları</a>
  </div>
</section>
