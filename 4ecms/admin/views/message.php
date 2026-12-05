<?php
$digits = preg_replace('~\D~', '', (string) $msg['phone']);
if (str_starts_with($digits, '0')) $digits = '90' . substr($digits, 1);
elseif (strlen($digits) === 10) $digits = '90' . $digits;
$greet = 'Merhaba ' . $msg['name'] . ', ' . setting('site_name', '4E Yazılım') . ' olarak teklif talebiniz için teşekkür ederiz.';
?>
<div class="page-head"><h1><?= e($msg['name']) ?></h1>
  <div class="actions">
    <a class="btn ghost sm" href="<?= A('mesajlar') ?>">← Tüm talepler</a>
    <form method="post" action="<?= A('mesajlar/' . $msg['id'] . '/okunmadi') ?>"><?= csrf_field() ?><button class="btn ghost sm">Okunmadı yap</button></form>
    <form method="post" action="<?= A('mesajlar/' . $msg['id'] . '/sil') ?>" data-confirm="Bu mesaj kalıcı olarak silinsin mi?"><?= csrf_field() ?><button class="btn danger sm">Sil</button></form>
  </div>
</div>
<div class="grid2 wide-left">
  <section class="card">
    <dl class="meta">
      <dt>Konu</dt><dd><?= e($msg['subject']) ?></dd>
      <?php if ($msg['budget']): ?><dt>Bütçe</dt><dd><?= e($msg['budget']) ?></dd><?php endif; ?>
      <dt>Tarih</dt><dd><?= e(adm_dt($msg['created_at'])) ?></dd>
      <dt>Gönderilen sayfa</dt><dd><a href="<?= e($msg['source']) ?>" target="_blank" rel="noopener"><?= e($msg['source']) ?></a></dd>
    </dl>
    <div class="msg-body"><?= nl2br(e($msg['message'])) ?></div>
  </section>
  <section class="card">
    <h2>Hızlı yanıt</h2>
    <dl class="meta">
      <?php if ($msg['email']): ?><dt>E-posta</dt><dd><?= e($msg['email']) ?></dd><?php endif; ?>
      <?php if ($msg['phone']): ?><dt>Telefon</dt><dd><?= e($msg['phone']) ?></dd><?php endif; ?>
    </dl>
    <div class="quick col">
      <?php if ($msg['email']): ?><a class="btn" href="mailto:<?= e($msg['email']) ?>?subject=<?= rawurlencode('Teklif talebiniz hk. — ' . setting('site_name', '4E Yazılım')) ?>&body=<?= rawurlencode($greet . "\n\n") ?>">E-posta ile yanıtla</a><?php endif; ?>
      <?php if ($digits): ?>
        <a class="btn wa" href="https://wa.me/<?= e($digits) ?>?text=<?= rawurlencode($greet) ?>" target="_blank" rel="noopener">WhatsApp'tan yaz</a>
        <a class="btn ghost" href="tel:+<?= e($digits) ?>">Ara</a>
      <?php endif; ?>
    </div>
  </section>
</div>
