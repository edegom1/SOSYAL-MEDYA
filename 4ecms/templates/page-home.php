<?php
$d = $page['data'];
$title = $d['hero_title'] ?: $page['title'];
$hl = $d['hero_highlight'] ?? '';
$words = list_lines($d['typed_words'] ?? []);
$titleHtml = e($title);
if ($hl && ($pos = mb_stripos($title, $hl)) !== false) {
    $titleHtml = e(mb_substr($title, 0, $pos)) . '<span class="grad-text">' . e(mb_substr($title, $pos, mb_strlen($hl))) . '</span>' . e(mb_substr($title, $pos + mb_strlen($hl)));
}
$titleHtml = preg_replace('~,\s~', ',<br>', $titleHtml, 1);
$services = contents('service', 0, 0, ['featured' => true]) ?: contents('service', 0, 6);
$solutions = contents('solution', 0, 3);
$projects = contents('project', null, 6, ['featured' => true]) ?: contents('project', null, 6);
$posts = contents('post', null, 3);
$faqs = contents('faq', null, 5);
$faqPairs = array_map(fn($f) => [$f['title'], $f['body']], $faqs);
if ($faqPairs) $seo['jsonld'][] = faq_jsonld($faqPairs);
$steps = [['Keşif', 'İhtiyacı, hedef kitleyi ve kapsamı birlikte netleştiriyoruz. Ön görüşme ücretsiz.'], ['Tasarım', 'Tıklanabilir prototip hazırlıyoruz. Siz onaylamadan kodlamaya geçmiyoruz.'], ['Geliştirme', 'Haftalık demo bağlantısıyla ilerlemeyi canlı takip ediyorsunuz.'], ['Test & Yayın', 'Cihaz testleri, alan adı ve sunucu kurulumu, mağaza başvuruları.'], ['Büyüme', 'Bakım, SEO ve sosyal medya ile ürününüzü büyütüyoruz.']];
?>
<section class="hero">
  <canvas id="net" aria-hidden="true"></canvas>
  <div class="grid-bg"></div><div class="orb o1"></div><div class="orb o2"></div>
  <div class="wrap">
    <div>
      <?php if (!empty($d['hero_eyebrow'])): ?><span class="eyebrow rv"><?= e($d['hero_eyebrow']) ?></span><?php endif; ?>
      <h1 class="rv d1"><?= $titleHtml ?></h1>
      <p class="lead rv d2"><?= e(setting('site_name')) ?>; <b class="typed-wrap"><span class="typed" id="typed" data-words="<?= e(json_encode($words, JSON_UNESCAPED_UNICODE)) ?>"><?= e($words[0] ?? 'web siteleri') ?></span></b> tasarlayan ve geliştiren, uygulamalarını mağazaya kadar götüren bir yazılım stüdyosu. <?= e($page['summary']) ?></p>
      <div class="hero-ctas rv d3">
        <a href="<?= e(url($d['cta_url'] ?: '/teklif-al')) ?>" class="btn btn-primary magnetic"><?= e($d['cta_label'] ?: 'Teklif Al') ?> <?= icon('arrow') ?></a>
        <a href="/projeler" class="btn btn-ghost magnetic">Projelerimiz</a>
      </div>
    </div>
    <div class="device-stage rv d2" id="stage" aria-hidden="true">
      <div class="monitor"><div class="mon-screen">
        <div class="mon-nav"><i></i><span></span><span></span><span></span><b></b></div>
        <div class="mon-hero"><div><div class="ml t"></div><div class="ml o"></div><div class="ml w"></div><div class="ml s"></div><div class="ml s2"></div><div class="mbtns"><em></em><u></u></div></div><div class="mtiles"><span></span><span></span><span></span><span></span></div></div>
      </div><div class="mon-stand"></div></div>
      <div class="phone p1" id="phone"><div class="notch"></div><div class="screen">
        <div class="scr-head"><div><div style="font-size:11px;color:var(--muted)">Hoş geldin</div><div class="scr-title">Panelim</div></div><i></i></div>
        <div class="scr-card hl"><div style="font-size:11px;opacity:.8">Bu hafta randevu</div><div style="font-family:var(--fh);font-size:26px;font-weight:700">128</div>
          <div class="chart"><span style="height:40%"></span><span style="height:65%;animation-delay:-.6s"></span><span style="height:50%;animation-delay:-1s"></span><span style="height:85%;animation-delay:-1.4s"></span><span style="height:70%;animation-delay:-.4s"></span><span style="height:100%;animation-delay:-.9s"></span></div></div>
        <div class="scr-card"><div class="scr-line w60"></div><div class="scr-line w80"></div><div class="scr-line w40"></div></div>
        <div class="scr-row"><div>Randevu</div><div>Mesaj</div><div>Profil</div></div>
      </div></div>
    </div>
  </div>
</section>

<div class="marquee" aria-hidden="true"><div class="track" id="track">
  <?php foreach (['React', 'React Native', 'Expo', 'Next.js', 'PHP', 'Unity', 'Node.js', 'Firebase', 'Supabase', 'TypeScript', 'Figma', 'Tailwind'] as $t): ?><span><?= e($t) ?></span><?php endforeach; ?>
</div></div>

<section id="hizmetler">
  <div class="wrap">
    <div class="sec-head rv">
      <span class="eyebrow">Hizmetler</span>
      <h2>Bir fikirden <span class="grad-text">yayındaki ürüne</span> kadar her şey.</h2>
      <p>Tek seferlik bir site de olsa, aylık abonelikle satılacak bir platform da olsa; tasarım, geliştirme, yayın ve tanıtımı tek çatı altında yapıyoruz.</p>
    </div>
    <div class="services">
      <?php foreach ($services as $i => $s) partial('service-card', ['s' => $s, 'n' => $i + 1]); ?>
    </div>
    <div class="sec-more rv"><a href="/hizmetler" class="btn btn-ghost">Tüm hizmetler <?= icon('arrow') ?></a></div>
  </div>
</section>

<?php if ($solutions): ?>
<section id="cozumler" class="alt">
  <div class="wrap">
    <div class="sec-head rv">
      <span class="eyebrow">Sektörel Çözümler</span>
      <h2>İşletmenize hazır <span class="grad-text">dijital vitrinler.</span></h2>
      <p>Kafe, klinik ve mağazalar için kanıtlanmış yapıların üzerine markanızı giydiriyoruz; bu yüzden hem hızlı hem uygun maliyetli.</p>
    </div>
    <div class="sectors"><?php foreach ($solutions as $s) partial('solution-card', ['s' => $s]); ?></div>
    <?php partial('digital-block'); ?>
  </div>
</section>
<?php endif; ?>

<section id="tanitim" class="promo-sec">
  <div class="wrap promo">
    <figure class="promo-video rv">
      <video controls playsinline preload="none" poster="/assets/video/tanitim-poster.jpg" width="478" height="850" aria-label="4E Yazılım tanıtım videosu">
        <source src="/assets/video/tanitim.mp4" type="video/mp4">
      </video>
    </figure>
    <div class="promo-text rv">
      <span class="eyebrow">Tanıtım</span>
      <h2>Gördünüz mü? <span class="grad-text">4E Yazılım</span> 20 saniyede.</h2>
      <p>Web sitesinden e-ticarete, mobil uygulamadan özel yazılıma kadar neler yaptığımızı kısa videoda izleyin; ardından ürettiğimiz projelere göz atın.</p>
      <div class="promo-actions"><a href="/projeler" class="btn btn-primary">Projelerimizi inceleyin <?= icon('arrow') ?></a><a href="/teklif-al" class="btn btn-ghost">Teklif Al</a></div>
    </div>
  </div>
</section>

<?php if ($projects): ?>
<section id="projeler">
  <div class="wrap">
    <div class="sec-head rv">
      <span class="eyebrow">Projelerimiz</span>
      <h2>Fikirleri çalışan <span class="grad-text">dijital ürünlere</span> dönüştürüyoruz.</h2>
      <p>Müşteri projelerinin yanında abonelikle satılan platformlar ve mağazalara çıkacak oyunlar geliştiriyoruz.</p>
    </div>
    <?php
    $pcats = ['app' => 'Uygulamalar', 'game' => 'Oyunlar', 'media' => 'Müzik & Video', 'web' => 'Web Siteleri'];
    $pused = array_unique(array_map(fn($p) => $p['data']['category'] ?? '', $projects));
    ?>
    <div class="filters rv" data-target="#works" role="group" aria-label="Projeleri filtrele">
      <button type="button" class="on" data-f="all" aria-pressed="true">Tümü</button>
      <?php foreach ($pcats as $k => $l): if (in_array($k, $pused, true) || ($k === 'app' && in_array('saas', $pused, true))): ?><button type="button" data-f="<?= $k ?>" aria-pressed="false"><?= e($l) ?></button><?php endif; endforeach; ?>
    </div>
    <div class="works" id="works"><?php foreach ($projects as $p) partial('project-card', ['p' => $p]); ?></div>
    <div class="sec-more rv"><a href="/projeler" class="btn btn-ghost">Tüm projeler <?= icon('arrow') ?></a></div>
  </div>
</section>
<?php endif; ?>

<section id="surec" class="alt">
  <div class="wrap">
    <div class="sec-head center rv">
      <span class="eyebrow">Çalışma Süreci</span>
      <h2>Beş adımda <span class="grad-text">yayına.</span></h2>
      <p>Her adımın sonunda onayınızı alıyoruz. Sürpriz fatura, belirsiz teslim tarihi yok.</p>
    </div>
    <?php partial('steps', ['steps' => $steps]); ?>
    <div class="sec-more center rv"><a href="/calisma-sureci" class="btn btn-ghost">Sürecin detayları <?= icon('arrow') ?></a></div>
  </div>
</section>

<?php if (contents('package', null, 1)): ?>
<section id="paketler">
  <div class="wrap">
    <div class="sec-head center rv">
      <span class="eyebrow">Paketler</span>
      <h2>İhtiyacınıza göre <span class="grad-text">size özel teklif.</span></h2>
      <p>Paketinizi seçin; ücretsiz ön görüşmenin ardından 24 saat içinde yazılı teklifimizi iletelim.</p>
    </div>
    <?php partial('package-tabs'); ?>
  </div>
</section>
<?php endif; ?>

<?php if ($posts): ?>
<section id="blog" class="alt">
  <div class="wrap">
    <div class="sec-head rv"><span class="eyebrow">Blog</span><h2>İşletmenizi dijitalde <span class="grad-text">büyütecek rehberler.</span></h2></div>
    <div class="posts"><?php foreach ($posts as $p) partial('post-card', ['p' => $p]); ?></div>
    <div class="sec-more rv"><a href="/blog" class="btn btn-ghost">Tüm yazılar <?= icon('arrow') ?></a></div>
  </div>
</section>
<?php endif; ?>

<?php if ($faqPairs): ?>
<section id="sss">
  <div class="wrap">
    <div class="sec-head center rv"><span class="eyebrow">Sıkça Sorulanlar</span><h2>Aklınızdaki <span class="grad-text">sorular.</span></h2></div>
    <?php partial('faq-list', ['items' => $faqPairs]); ?>
    <div class="sec-more center rv"><a href="/sss" class="btn btn-ghost">Tüm sorular <?= icon('arrow') ?></a></div>
  </div>
</section>
<?php endif; ?>

<?php partial('cta-band'); ?>
