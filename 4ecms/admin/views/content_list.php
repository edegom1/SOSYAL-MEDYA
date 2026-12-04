<?php $routable = $T['routable']; ?>
<div class="page-head">
  <h1><?= e($T['plural']) ?></h1>
  <div class="actions">
    <?php if ($routable && ($ip = type_index_path($type))): ?><a class="btn ghost sm" href="<?= e($ip) ?>" target="_blank" rel="noopener">Liste sayfasını gör ↗</a><?php endif; ?>
    <a class="btn" href="<?= A("icerik/$type/yeni") ?>">+ Yeni <?= e(mb_strtolower($T['label'])) ?></a>
  </div>
</div>

<form class="filterbar" method="get">
  <input type="search" name="q" value="<?= e($q) ?>" placeholder="Başlık veya adreste ara…">
  <select name="durum"><option value="">Tüm durumlar</option><option value="published"<?= $status === 'published' ? ' selected' : '' ?>>Yayında</option><option value="draft"<?= $status === 'draft' ? ' selected' : '' ?>>Taslak</option></select>
  <?php if ($routable): ?>
  <select name="seo"><option value="">SEO filtresi yok</option>
    <option value="nodesc"<?= $seo === 'nodesc' ? ' selected' : '' ?>>Meta açıklaması boş</option>
    <option value="longtitle"<?= $seo === 'longtitle' ? ' selected' : '' ?>>Meta başlığı uzun</option>
    <option value="noimage"<?= $seo === 'noimage' ? ' selected' : '' ?>>Görseli yok</option></select>
  <?php endif; ?>
  <button class="btn ghost sm">Filtrele</button>
  <?php if ($q !== '' || $status !== '' || $seo !== ''): ?><a class="sm-link" href="<?= A("icerik/$type") ?>">Temizle</a><?php endif; ?>
</form>

<div class="card flush">
<?php if (!$rows): ?>
  <p class="empty">Henüz kayıt yok. <a href="<?= A("icerik/$type/yeni") ?>">İlkini ekleyin</a>.</p>
<?php else: ?>
<table class="tbl list">
  <thead><tr><th>Başlık</th><?php if ($routable): ?><th>Adres</th><th class="c">SEO</th><?php else: ?><th>Grup</th><?php endif; ?><th class="c">Durum</th><th class="c">Sıra</th><th class="r">İşlemler</th></tr></thead>
  <tbody>
  <?php foreach ($rows as $r): ?>
    <tr>
      <td class="t" style="--d:<?= (int) $r['_depth'] ?>">
        <?php if ($r['_depth']): ?><span class="tree">└</span><?php endif; ?>
        <a href="<?= A("icerik/$type/{$r['id']}") ?>"><?= e($r['title']) ?></a>
        <?php if ($r['path'] === '/'): ?><span class="tag">Ana sayfa</span><?php endif; ?>
        <?php if (!empty($r['data']['template']) && $r['data']['template'] !== 'default'): ?><span class="tag"><?= e(PAGE_TEMPLATES[$r['data']['template']] ?? $r['data']['template']) ?></span><?php endif; ?>
      </td>
      <?php if ($routable): ?>
        <td class="path"><?php if ($r['path']): ?><a href="<?= e($r['path']) ?><?= $r['status'] === 'draft' ? '?onizle=1' : '' ?>" target="_blank" rel="noopener"><?= e($r['path']) ?></a><?php endif; ?></td>
        <td class="c"><?= score_badge($r['_seo']) ?></td>
      <?php else: ?>
        <td class="muted"><?= e($T['fields']['group']['options'][$r['data']['group'] ?? ''] ?? ($r['data']['group'] ?? '')) ?></td>
      <?php endif; ?>
      <td class="c"><span class="st <?= e($r['status']) ?>"><?= $r['status'] === 'published' ? 'Yayında' : 'Taslak' ?></span><?php if ($r['noindex']): ?> <span class="tag warn">noindex</span><?php endif; ?></td>
      <td class="c nowrap">
        <form method="post" action="<?= A("icerik/$type/{$r['id']}/tasi") ?>" class="inline"><?= csrf_field() ?><input type="hidden" name="dir" value="up"><button class="ico" title="Yukarı taşı" aria-label="Yukarı taşı">↑</button></form>
        <form method="post" action="<?= A("icerik/$type/{$r['id']}/tasi") ?>" class="inline"><?= csrf_field() ?><input type="hidden" name="dir" value="down"><button class="ico" title="Aşağı taşı" aria-label="Aşağı taşı">↓</button></form>
      </td>
      <td class="r nowrap">
        <a class="btn ghost xs" href="<?= A("icerik/$type/{$r['id']}") ?>">Düzenle</a>
        <form method="post" action="<?= A("icerik/$type/{$r['id']}/kopyala") ?>" class="inline"><?= csrf_field() ?><button class="btn ghost xs">Kopyala</button></form>
        <?php if ($r['path'] !== '/'): ?>
        <form method="post" action="<?= A("icerik/$type/{$r['id']}/sil") ?>" class="inline" data-confirm="&quot;<?= e($r['title']) ?>&quot; silinsin mi? Alt öğeleri bir üst seviyeye taşınır<?= $r['path'] ? ' ve eski adres 301 ile yönlendirilir' : '' ?>."><?= csrf_field() ?><button class="btn danger xs">Sil</button></form>
        <?php endif; ?>
      </td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
<?php endif; ?>
</div>
<?php if ($T['nestable']): ?><p class="muted small">İpucu: Bir öğeyi başka bir öğenin altına almak için düzenleme ekranında “Üst öğe” seçin. Adres otomatik olarak <code>/<?= e($T['base'] ? $T['base'] . '/' : '') ?>üst-sayfa/alt-sayfa</code> şeklinde dallanır.</p><?php endif; ?>
