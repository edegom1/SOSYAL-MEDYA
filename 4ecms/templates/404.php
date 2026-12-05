<section class="page-hero nf">
  <div class="grid-bg"></div><div class="orb o1"></div><div class="orb o2"></div>
  <div class="wrap">
    <span class="eyebrow">Hata 404</span>
    <h1>Aradığınız sayfa <span class="grad-text">bulunamadı.</span></h1>
    <p class="lead">Sayfa taşınmış ya da adresi değişmiş olabilir. Aşağıdaki bağlantılardan devam edebilirsiniz.</p>
    <div class="hero-ctas"><a href="/" class="btn btn-primary">Ana sayfaya dön <?= icon('arrow') ?></a><a href="/iletisim" class="btn btn-ghost">Bize ulaşın</a></div>
    <ul class="nf-links">
      <?php foreach (array_merge(contents('service', 0, 6), contents('solution', 0, 3)) as $s): ?><li><a href="<?= e($s['path']) ?>"><?= e($s['title']) ?></a></li><?php endforeach; ?>
      <li><a href="/projeler">Projeler</a></li><li><a href="/paketler">Paketler</a></li><li><a href="/blog">Blog</a></li>
    </ul>
  </div>
</section>
