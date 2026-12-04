<?php
$isNew = !$c || empty($c['id']);
$v = fn(string $k, $d = '') => $c[$k] ?? $d;
$data = $c['data'] ?? [];
$isHome = !$isNew && ($c['path'] ?? '') === '/';
$base = $T['base'] ? '/' . $T['base'] : '';
$routable = $T['routable'];
?>
<div class="page-head">
  <h1><?= $isNew ? 'Yeni ' . e(mb_strtolower($T['label'])) : e($v('title')) ?></h1>
  <div class="actions">
    <a class="btn ghost sm" href="<?= A("icerik/$type") ?>">← <?= e($T['plural']) ?></a>
    <?php if (!$isNew && $routable && $v('path')): ?><a class="btn ghost sm" href="<?= e($v('path')) ?><?= $v('status') === 'draft' ? '?onizle=1' : '' ?>" target="_blank" rel="noopener">Görüntüle ↗</a><?php endif; ?>
  </div>
</div>
<?php foreach ($errors as $er): ?><div class="flash err"><?= e($er) ?></div><?php endforeach; ?>

<form method="post" enctype="multipart/form-data" class="edit" id="editForm" data-base="<?= e($base) ?>" data-routable="<?= $routable ? 1 : 0 ?>" data-home="<?= $isHome ? 1 : 0 ?>">
  <?= csrf_field() ?>
  <div class="edit-main">
    <div class="tabs" role="tablist">
      <button type="button" class="on" data-tab="t-content">İçerik</button>
      <?php if ($T['fields']): ?><button type="button" data-tab="t-fields">Ek alanlar</button><?php endif; ?>
      <?php if ($routable): ?><button type="button" data-tab="t-seo">SEO <?= score_badge($score['score']) ?></button><?php endif; ?>
    </div>

    <section class="card tab-panel" id="t-content">
      <label>Başlık<input name="title" id="fTitle" required value="<?= e($v('title')) ?>" maxlength="200"></label>
      <?php if ($routable && !$isHome): ?>
      <label>Adres (slug)
        <div class="slugrow"><span class="prefix" id="slugPrefix"><?= e(rtrim(base_url(), '/')) ?><span id="slugBase"><?= e($base) ?></span>/</span><input name="slug" id="fSlug" value="<?= e($v('slug')) ?>" data-auto="<?= $isNew || $v('slug') === '' ? 1 : 0 ?>" pattern="[a-z0-9\-]*" placeholder="otomatik"></div>
        <small class="muted">Sadece küçük harf, rakam ve tire. Değiştirirseniz eski adres otomatik olarak 301 ile yeni adrese yönlendirilir.</small>
      </label>
      <?php elseif ($isHome): ?><p class="muted small">Bu ana sayfadır; adresi her zaman <code>/</code> olarak kalır.</p><?php endif; ?>
      <label><?= $type === 'faq' ? 'Kısa cevap (isteğe bağlı)' : 'Özet' ?> <small class="muted">— liste kartlarında ve meta açıklama boşsa arama sonuçlarında görünür</small>
        <textarea name="summary" id="fSummary" rows="3" maxlength="400"><?= e($v('summary')) ?></textarea></label>
      <div class="label"><?= $type === 'faq' ? 'Cevap' : 'İçerik' ?></div>
      <div class="editor" data-editor>
        <div class="ed-bar">
          <button type="button" data-cmd="bold" title="Kalın"><b>B</b></button>
          <button type="button" data-cmd="italic" title="İtalik"><i>I</i></button>
          <button type="button" data-block="h2" title="Başlık 2">H2</button>
          <button type="button" data-block="h3" title="Başlık 3">H3</button>
          <button type="button" data-block="p" title="Paragraf">¶</button>
          <button type="button" data-cmd="insertUnorderedList" title="Madde listesi">• Liste</button>
          <button type="button" data-cmd="insertOrderedList" title="Numaralı liste">1. Liste</button>
          <button type="button" data-block="blockquote" title="Alıntı">❝</button>
          <button type="button" data-link title="Bağlantı">🔗</button>
          <button type="button" data-cmd="unlink" title="Bağlantıyı kaldır">⛓</button>
          <button type="button" data-img title="Görsel ekle">🖼</button>
          <button type="button" data-cmd="removeFormat" title="Biçimi temizle">✕</button>
          <span class="sp"></span>
          <button type="button" data-html title="HTML görünümü">&lt;/&gt;</button>
        </div>
        <div class="ed-area prose-admin" contenteditable="true" spellcheck="true"></div>
        <textarea name="body" class="ed-src" id="fBody" hidden><?= e($v('body')) ?></textarea>
      </div>
      <p class="muted small" id="wordCount"></p>
    </section>

    <?php if ($T['fields']): ?>
    <section class="card tab-panel" id="t-fields" hidden>
      <?php foreach ($T['fields'] as $k => $f): $val = $data[$k] ?? ''; $nm = "data[$k]"; ?>
        <?php if ($f['type'] === 'bool'): ?>
          <label class="check"><input type="checkbox" name="<?= e($nm) ?>" value="1"<?= $val ? ' checked' : '' ?>> <?= e($f['label']) ?></label>
        <?php elseif ($f['type'] === 'select'): ?>
          <label><?= e($f['label']) ?><select name="<?= e($nm) ?>"><option value="">—</option><?php foreach ($f['options'] as $ok => $ol): ?><option value="<?= e($ok) ?>"<?= (string) $val === (string) $ok ? ' selected' : '' ?>><?= e($ol) ?></option><?php endforeach; ?></select></label>
        <?php elseif ($f['type'] === 'list'): ?>
          <label><?= e($f['label']) ?><textarea name="<?= e($nm) ?>" rows="5"><?= e(is_array($val) ? implode("\n", $val) : $val) ?></textarea></label>
        <?php elseif ($f['type'] === 'textarea'): ?>
          <label><?= e($f['label']) ?><textarea name="<?= e($nm) ?>" rows="4"><?= e($val) ?></textarea></label>
        <?php elseif ($f['type'] === 'game'): ?>
          <div class="game-field">
            <label><?= e($f['label']) ?>
              <input type="file" name="game_file[<?= e($k) ?>]" accept=".zip,.html,.htm"></label>
            <?php if ($val): ?>
              <p class="small">Yüklü oyun: <a href="<?= e($val) ?>" target="_blank" rel="noopener"><?= e($val) ?> ↗</a> — yeni dosya seçerseniz eskisinin yerine geçer.</p>
              <label class="check"><input type="checkbox" name="game_remove[<?= e($k) ?>]" value="1"> Yüklü oyunu kaldır</label>
            <?php endif; ?>
            <p class="muted small">Unity (WebGL), Godot, Construct, Phaser vb. ile "Web / HTML5" olarak dışa aktarılan klasörü zip'leyip yükleyin; içinde <code>index.html</code> olmalı. Sunucunuzun yükleme sınırı: <?= e(ini_get('upload_max_filesize')) ?>.</p>
          </div>
        <?php elseif ($f['type'] === 'number'): ?>
          <label><?= e($f['label']) ?><input type="number" name="<?= e($nm) ?>" value="<?= e($val) ?>"></label>
        <?php else: ?>
          <label><?= e($f['label']) ?><input name="<?= e($nm) ?>" value="<?= e($val) ?>"></label>
        <?php endif; ?>
      <?php endforeach; ?>
    </section>
    <?php endif; ?>

    <?php if ($routable): ?>
    <section class="card tab-panel" id="t-seo" hidden>
      <div class="serp" aria-label="Google önizlemesi">
        <div class="serp-url"><span class="serp-site"><?= e(setting('site_name', '4E Yazılım')) ?></span><span id="serpUrl"><?= e(abs_url($v('path') ?: '/')) ?></span></div>
        <div class="serp-title" id="serpTitle"></div>
        <div class="serp-desc" id="serpDesc"></div>
      </div>
      <label>Meta başlık <span class="counter" data-for="fMetaTitle" data-min="30" data-max="60"></span>
        <input name="meta_title" id="fMetaTitle" value="<?= e($v('meta_title')) ?>" placeholder="Boşsa sayfa başlığı kullanılır" maxlength="120"></label>
      <label>Meta açıklama <span class="counter" data-for="fMetaDesc" data-min="120" data-max="158"></span>
        <textarea name="meta_description" id="fMetaDesc" rows="3" maxlength="320" placeholder="Boşsa özet kullanılır"><?= e($v('meta_description')) ?></textarea></label>
      <label>Odak anahtar kelime<input name="focus_keyword" id="fKw" value="<?= e($v('focus_keyword')) ?>" placeholder="ör. samsun web tasarım"></label>
      <label>Kanonik URL <small class="muted">— yalnızca içerik başka bir adreste kopyaysa doldurun</small><input name="canonical" value="<?= e($v('canonical')) ?>" placeholder="https://…"></label>
      <label class="check"><input type="checkbox" name="noindex" value="1"<?= $v('noindex') ? ' checked' : '' ?>> Arama motorlarında gösterme (noindex) — site haritasından da çıkarılır</label>
      <h3>SEO kontrol listesi <span id="liveScore"><?= score_badge($score['score']) ?></span></h3>
      <ul class="checks" id="seoChecks">
        <?php foreach ($score['checks'] as [$l, $ok, $hint]): ?><li class="<?= $ok ? 'ok' : 'no' ?>"><?= e($l) ?><?php if ($hint): ?> <small class="muted">(<?= e($hint) ?>)</small><?php endif; ?></li><?php endforeach; ?>
      </ul>
    </section>
    <?php endif; ?>
  </div>

  <aside class="edit-side">
    <section class="card">
      <h3>Yayın</h3>
      <?php if (!$isHome): ?>
      <label>Durum<select name="status"><option value="published"<?= $v('status', 'published') === 'published' ? ' selected' : '' ?>>Yayında</option><option value="draft"<?= $v('status') === 'draft' ? ' selected' : '' ?>>Taslak</option></select></label>
      <?php endif; ?>
      <?php if ($type === 'post'): ?>
      <label>Yayın tarihi<input type="datetime-local" name="published_at" value="<?= e($v('published_at') ? date('Y-m-d\TH:i', strtotime($v('published_at'))) : date('Y-m-d\TH:i')) ?>"></label>
      <?php endif; ?>
      <?php if ($T['nestable'] && !$isHome): ?>
      <label>Üst öğe<select name="parent_id" id="fParent"><option value="" data-path="<?= e($base) ?>">— Yok (en üst seviye) —</option>
        <?php foreach ($parents as $p): ?><option value="<?= (int) $p['id'] ?>" data-path="<?= e($p['path'] === '/' ? '' : $p['path']) ?>"<?= (int) $v('parent_id') === (int) $p['id'] ? ' selected' : '' ?>><?= str_repeat('— ', (int) $p['_depth']) . e($p['title']) ?></option><?php endforeach; ?>
      </select></label>
      <?php endif; ?>
      <label>Sıra<input type="number" name="sort" value="<?= (int) $v('sort', 0) ?>"></label>
      <div class="save-row">
        <button class="btn" type="submit">Kaydet</button>
        <?php if ($routable): ?><button class="btn ghost" type="submit" name="_view" value="1">Kaydet ve görüntüle</button><?php endif; ?>
      </div>
      <?php if (!$isNew): ?><p class="muted small">Son güncelleme: <?= e(adm_dt($v('updated_at'))) ?></p><?php endif; ?>
    </section>

    <section class="card">
      <h3>Öne çıkan görsel</h3>
      <div class="img-pick" id="imgPick">
        <img id="imgPrev" src="<?= e(media_url($v('image'))) ?>" alt=""<?= $v('image') ? '' : ' hidden' ?>>
        <input type="hidden" name="image" id="fImage" value="<?= e($v('image')) ?>">
        <div class="row">
          <button type="button" class="btn ghost sm" data-pick-media="fImage">Kütüphaneden seç</button>
          <label class="btn ghost sm">Yükle<input type="file" name="image_file" id="fImageFile" accept="image/*" hidden></label>
          <button type="button" class="btn ghost sm" id="imgClear"<?= $v('image') ? '' : ' hidden' ?>>Kaldır</button>
        </div>
      </div>
      <label>Alt metin (erişilebilirlik ve SEO)<input name="image_alt" id="fImgAlt" value="<?= e($v('image_alt')) ?>"></label>
    </section>
  </aside>
</form>
