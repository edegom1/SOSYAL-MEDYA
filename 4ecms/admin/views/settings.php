<div class="page-head"><h1>Ayarlar</h1></div>
<div class="tabs links">
  <?php foreach ($fields as $k => [$label]): ?><a href="<?= A("ayarlar?sekme=$k") ?>" class="<?= $tab === $k ? 'on' : '' ?>"><?= e($label) ?></a><?php endforeach; ?>
</div>
<div class="grid2 wide-left">
<form class="card" method="post" action="<?= A('ayarlar') ?>">
  <?= csrf_field() ?><input type="hidden" name="tab" value="<?= e($tab) ?>">
  <?php foreach ($fields[$tab][1] as $k => [$label, $kind]): $val = setting($k, in_array($k, ['cache_enabled', 'indexnow_enabled'], true) ? '1' : ''); ?>
    <?php if ($kind === 'bool'): ?>
      <label class="check"><input type="checkbox" name="<?= e($k) ?>" value="1"<?= $val === '1' ? ' checked' : '' ?>> <?= e($label) ?></label>
    <?php elseif ($kind === 'textarea' || $kind === 'code'): ?>
      <label><?= e($label) ?><textarea name="<?= e($k) ?>" rows="<?= $kind === 'code' ? 6 : 3 ?>"<?= $kind === 'code' ? ' class="mono" spellcheck="false"' : '' ?>><?= e($val) ?></textarea></label>
    <?php elseif ($kind === 'image'): ?>
      <label><?= e($label) ?>
        <div class="row"><input name="<?= e($k) ?>" id="set_<?= e($k) ?>" value="<?= e($val) ?>"><button type="button" class="btn ghost sm" data-pick-media="set_<?= e($k) ?>" data-full="1">Seç</button></div>
        <small class="muted">Önerilen boyut 1200×630 px.</small></label>
    <?php else: ?>
      <label><?= e($label) ?><input name="<?= e($k) ?>" value="<?= e($val) ?>"></label>
    <?php endif; ?>
  <?php endforeach; ?>
  <div class="save-row"><button class="btn">Kaydet</button></div>
</form>

<aside>
<?php if ($tab === 'seo'): ?>
  <section class="card">
    <h2>Hızlı indeksleme</h2>
    <p class="muted small">IndexNow anahtarı: <code><?= e(indexnow_key()) ?></code><br>Doğrulama dosyası: <a href="/<?= e(indexnow_key()) ?>.txt" target="_blank" rel="noopener">/<?= e(indexnow_key()) ?>.txt</a></p>
    <p class="muted small">İçerik her yayınlandığında/güncellendiğinde adresi Bing, Yandex ve diğer IndexNow motorlarına otomatik bildirilir. Son bildirim: <?= e(setting('indexnow_last', 'henüz yok')) ?></p>
    <form method="post" action="<?= A('ayarlar/indexnow') ?>"><?= csrf_field() ?><button class="btn sm">Tüm siteyi şimdi bildir</button></form>
  </section>
  <section class="card">
    <h2>Google Search Console</h2>
    <ol class="steps-list small">
      <li><a href="https://search.google.com/search-console" target="_blank" rel="noopener">search.google.com/search-console</a> adresinde “Mülk ekle → URL ön eki” ile <code><?= e(base_url()) ?></code> ekleyin.</li>
      <li>“HTML etiketi” yöntemini seçin, <code>content="…"</code> içindeki kodu soldaki <b>Google doğrulama kodu</b> alanına yapıştırıp kaydedin, sonra Doğrula'ya basın.</li>
      <li>Sol menüden <b>Site haritaları</b>'na girip <code>sitemap.xml</code> yazın ve gönderin: <a href="/sitemap.xml" target="_blank" rel="noopener"><?= e(base_url()) ?>/sitemap.xml</a></li>
      <li>Önemli sayfalar için üstteki arama çubuğuna adresi yazıp <b>Dizine eklenmesini iste</b>'ye basın.</li>
      <li>Aynı adımları <a href="https://webmaster.yandex.com.tr" target="_blank" rel="noopener">Yandex Webmaster</a> ve <a href="https://www.bing.com/webmasters" target="_blank" rel="noopener">Bing Webmaster</a> için de yapın.</li>
    </ol>
  </section>
<?php elseif ($tab === 'gelismis'): ?>
  <section class="card">
    <h2>Önbellek</h2>
    <p class="muted small">Sayfalar ilk ziyarette hazır HTML olarak saklanır ve sonraki ziyaretlerde anında açılır. İçerik veya ayar kaydettiğinizde otomatik temizlenir.</p>
    <form method="post" action="<?= A('onbellek') ?>"><?= csrf_field() ?><input type="hidden" name="back" value="ayarlar?sekme=gelismis"><button class="btn ghost sm">Önbelleği şimdi temizle</button></form>
  </section>
<?php else: ?>
  <section class="card"><h2>Bilgi</h2><p class="muted small">Buradaki bilgiler sitenin üst menüsünde, alt bilgisinde, iletişim sayfasında ve arama motorlarına gönderilen yapılandırılmış veride (Schema.org) kullanılır.</p></section>
<?php endif; ?>
</aside>
</div>
