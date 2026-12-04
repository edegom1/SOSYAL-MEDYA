<div class="page-head"><h1>Medya</h1></div>
<form class="card upload" method="post" enctype="multipart/form-data" action="<?= A('medya') ?>" id="uploadForm">
  <?= csrf_field() ?>
  <label class="drop" id="drop">
    <input type="file" name="files[]" accept="image/*" multiple id="upFiles">
    <b>Görselleri buraya sürükleyin veya tıklayıp seçin</b>
    <span class="muted small">JPG, PNG, WebP, GIF, SVG · en fazla <?= (int) cfg('max_upload_mb') ?> MB. Görseller otomatik olarak WebP'ye çevrilir ve 1920 px genişliğe küçültülür.</span>
  </label>
  <div class="row"><input name="alt" placeholder="Alt metin (isteğe bağlı, tüm dosyalara uygulanır)"><button class="btn">Yükle</button></div>
</form>
<?php if (!$rows): ?><p class="empty">Kütüphane boş.</p><?php else: ?>
<div class="mgrid big">
  <?php foreach ($rows as $m): $u = media_url($m['file']); ?>
  <div class="mcard">
    <a href="<?= e($u) ?>" target="_blank" rel="noopener" class="thumb"><img src="<?= e($u) ?>" alt="<?= e($m['alt']) ?>" loading="lazy"></a>
    <div class="minfo">
      <span class="muted small"><?= $m['width'] ? (int) $m['width'] . '×' . (int) $m['height'] . ' · ' : '' ?><?= $m['size'] ? round($m['size'] / 1024) . ' KB' : '' ?></span>
      <form method="post" action="<?= A('medya/' . $m['id']) ?>" class="row"><?= csrf_field() ?><input name="alt" value="<?= e($m['alt']) ?>" placeholder="Alt metin"><button class="btn ghost xs">Kaydet</button></form>
      <div class="row">
        <button type="button" class="btn ghost xs" data-copy="<?= e($u) ?>">URL kopyala</button>
        <form method="post" action="<?= A('medya/' . $m['id'] . '/sil') ?>" class="inline" data-confirm="Bu görsel kalıcı olarak silinsin mi? Kullanıldığı sayfalarda görünmez olur."><?= csrf_field() ?><button class="btn danger xs">Sil</button></form>
      </div>
    </div>
  </div>
  <?php endforeach; ?>
</div>
<?php endif; ?>
