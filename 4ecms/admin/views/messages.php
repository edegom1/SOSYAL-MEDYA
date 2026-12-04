<div class="page-head"><h1>Teklif Talepleri</h1>
  <div class="actions">
    <form method="post" action="<?= A('mesajlar') ?>"><?= csrf_field() ?><input type="hidden" name="act" value="tumunu_okundu"><button class="btn ghost sm">Tümünü okundu yap</button></form>
    <a class="btn ghost sm" href="<?= A('mesajlar/csv') ?>">CSV indir</a>
  </div>
</div>
<div class="card flush">
<?php if (!$rows): ?><p class="empty">Henüz teklif talebi gelmedi. Sitedeki iletişim ve teklif formlarından gelen mesajlar burada listelenir.</p><?php else: ?>
<table class="tbl">
  <thead><tr><th>Gönderen</th><th>Konu</th><th>Mesaj</th><th>Tarih</th><th class="r"></th></tr></thead>
  <tbody>
  <?php foreach ($rows as $m): ?>
    <tr class="<?= $m['is_read'] ? '' : 'unread' ?>">
      <td><a href="<?= A('mesajlar/' . $m['id']) ?>"><?= e($m['name']) ?></a><div class="muted small"><?= e($m['email'] ?: $m['phone']) ?></div></td>
      <td><?= e($m['subject']) ?><?php if ($m['budget']): ?><div class="muted small"><?= e($m['budget']) ?></div><?php endif; ?></td>
      <td class="muted"><?= e(excerpt((string) $m['message'], 90)) ?></td>
      <td class="nowrap muted small"><?= e(adm_dt($m['created_at'])) ?></td>
      <td class="r"><a class="btn ghost xs" href="<?= A('mesajlar/' . $m['id']) ?>">Aç</a></td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
<?php endif; ?>
</div>
