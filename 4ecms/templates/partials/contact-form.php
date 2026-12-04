<?php
/** Teklif / iletişim formu. $title (ops.), $subject (ops. varsayılan konu) */
$err = null; $old = [];
if ((!empty($_COOKIE['4esid']) || !empty($_COOKIE['__Host-4esid']))) {
    start_session();
    $err = $_SESSION['form_error'] ?? null; $old = $_SESSION['form_old'] ?? [];
    unset($_SESSION['form_error'], $_SESSION['form_old']);
}
$sent = isset($_GET['gonderildi']);
$back = $page['path'] ?? request_path();
$o = fn($k, $d = '') => e($old[$k] ?? $d);
$subjects = ['Web Sitesi', 'Mobil Uygulama', 'E-Ticaret', 'Oyun', 'SEO', 'Sosyal Medya / Ajans', 'Bakım & Destek', 'Diğer'];
$curSub = $old['subject'] ?? ($subject ?? 'Web Sitesi');
$kvkk = content_by_path('/kvkk-aydinlatma-metni');
?>
<form class="cform" id="cform" action="/form/gonder" method="post" novalidate>
  <span id="form" class="anchor" aria-hidden="true"></span>
  <?php if (!empty($title)): ?><h2 class="form-title"><?= e($title) ?></h2><?php endif; ?>
  <?php if ($sent): ?>
    <div class="form-msg show ok" role="status"><b>Talebiniz bize ulaştı ✓</b><br>En geç 24 saat içinde size dönüş yapacağız. Acil durumlar için WhatsApp'tan da yazabilirsiniz.
      <div class="row"><a class="btn btn-ghost btn-sm" href="<?= e(whatsapp_url('Merhaba, web sitenizden teklif talebi gönderdim.')) ?>" target="_blank" rel="noopener">WhatsApp ile yazın</a></div></div>
  <?php endif; ?>
  <?php if ($err): ?><div class="form-msg show err" role="alert"><?= e($err) ?></div><?php endif; ?>
  <input type="hidden" name="_back" value="<?= e($back) ?>">
  <input type="hidden" name="_t" value="<?= e(form_token()) ?>">
  <div class="hp" aria-hidden="true"><label>Web siteniz<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  <div class="field"><input id="fName" name="name" placeholder=" " required autocomplete="name" value="<?= $o('name') ?>"><label for="fName">Ad Soyad *</label></div>
  <div class="field"><input id="fPhone" name="phone" type="tel" placeholder=" " autocomplete="tel" value="<?= $o('phone') ?>"><label for="fPhone">Telefon</label></div>
  <div class="field full"><input id="fMail" name="email" type="email" placeholder=" " required autocomplete="email" value="<?= $o('email') ?>"><label for="fMail">E-posta *</label></div>
  <div class="field"><select id="fType" name="subject"><?php foreach ($subjects as $s): ?><option<?= $s === $curSub ? ' selected' : '' ?>><?= e($s) ?></option><?php endforeach; ?></select><label for="fType">Konu</label></div>
  <div class="field"><select id="fBudget" name="budget"><?php foreach (['Henüz bilmiyorum', 'Küçük ölçekli', 'Orta ölçekli', 'Kapsamlı proje'] as $b): ?><option<?= ($old['budget'] ?? '') === $b ? ' selected' : '' ?>><?= e($b) ?></option><?php endforeach; ?></select><label for="fBudget">Proje ölçeği (opsiyonel)</label></div>
  <div class="field full"><textarea id="fMsg" name="message" placeholder=" " required><?= $o('message') ?></textarea><label for="fMsg">Projenizden bahsedin *</label></div>
  <label class="kvkk"><input type="checkbox" name="kvkk" value="1" required> <span><?php if ($kvkk): ?><a href="<?= e($kvkk['path']) ?>" target="_blank">KVKK Aydınlatma Metni</a>'ni<?php else: ?>KVKK Aydınlatma Metni'ni<?php endif; ?> okudum; kişisel verilerimin teklif hazırlanması amacıyla işlenmesini kabul ediyorum.</span></label>
  <button type="submit" class="btn btn-primary">Teklif Talebi Gönder <?= icon('arrow') ?></button>
</form>
