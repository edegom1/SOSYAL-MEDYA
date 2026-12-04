<div class="page-head"><h1>Yönlendirmeler</h1></div>
<div class="note">Bir içeriğin adresi (slug veya üst öğesi) değiştiğinde ya da içerik silindiğinde eski adres <b>otomatik olarak 301 ile</b> yeni adrese yönlendirilir; böylece Google'daki sıralama ve gelen bağlantılar kaybolmaz. Eski sitenizden kalan adresler için buradan elle de ekleyebilirsiniz.</div>
<form class="card row-form" method="post" action="<?= A('yonlendirmeler') ?>">
  <?= csrf_field() ?>
  <label>Eski adres<input name="from_path" placeholder="/eski-sayfa" required></label>
  <label>Yeni adres<input name="to_path" placeholder="/hizmetler/web-sitesi-tasarimi" required></label>
  <label>Tür<select name="code"><option value="301">301 — Kalıcı</option><option value="302">302 — Geçici</option></select></label>
  <button class="btn">Ekle</button>
</form>
<div class="card flush">
<?php if (!$rows): ?><p class="empty">Henüz yönlendirme yok.</p><?php else: ?>
<table class="tbl">
  <thead><tr><th>Eski adres</th><th>Yeni adres</th><th class="c">Kod</th><th class="c">İsabet</th><th>Eklenme</th><th class="r"></th></tr></thead>
  <tbody>
  <?php foreach ($rows as $r): ?>
    <tr><td class="path"><?= e($r['from_path']) ?></td><td class="path"><a href="<?= e($r['to_path']) ?>" target="_blank" rel="noopener"><?= e($r['to_path']) ?></a></td>
      <td class="c"><?= (int) $r['code'] ?></td><td class="c"><?= (int) $r['hits'] ?></td><td class="muted small nowrap"><?= e(adm_dt($r['created_at'], false)) ?></td>
      <td class="r"><form method="post" action="<?= A('yonlendirmeler/' . $r['id'] . '/sil') ?>" class="inline" data-confirm="Yönlendirme silinsin mi?"><?= csrf_field() ?><button class="btn danger xs">Sil</button></form></td></tr>
  <?php endforeach; ?>
  </tbody>
</table>
<?php endif; ?>
</div>
