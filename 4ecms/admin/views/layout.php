<?php
/** Yönetim paneli ortak yerleşim. $content, $_tpl, $user mevcut. */
$navTypes = [];
foreach (ADMIN_MENU_TYPES as $t) $navTypes[$t] = ctype($t);
$cur = request_path();
$is = fn(string $p) => $p === A() ? ($cur === A() || $cur === A('panel')) : ($cur === $p || str_starts_with($cur, $p . '/') || str_starts_with($cur, $p . '?'));
$unread = unread_count();
?><!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>4E Panel · <?= e(setting('site_name', '4E Yazılım')) ?></title>
<link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="stylesheet" href="<?= asset('css/admin.css') ?>">
</head>
<body class="adm">
<aside class="side" id="side">
  <a class="brand" href="<?= A() ?>"><img src="/assets/img/logo-amblem.webp" alt="" width="36" height="36"><span>4E Panel</span></a>
  <nav>
    <a href="<?= A() ?>" class="<?= $is(A()) ? 'on' : '' ?>"><?= icon('star') ?>Panel</a>
    <div class="grp">İçerik</div>
    <?php foreach ($navTypes as $k => $t): ?>
      <a href="<?= A("icerik/$k") ?>" class="<?= $is(A("icerik/$k")) ? 'on' : '' ?>"><?= icon(['page'=>'web','service'=>'tool','solution'=>'menu','project'=>'game','post'=>'mail','package'=>'cart','faq'=>'search'][$k] ?? 'web') ?><?= e($t['plural']) ?></a>
    <?php endforeach; ?>
    <div class="grp">Site</div>
    <a href="<?= A('menu') ?>" class="<?= $is(A('menu')) ? 'on' : '' ?>"><?= icon('menu') ?>Menüler</a>
    <a href="<?= A('mesajlar') ?>" class="<?= $is(A('mesajlar')) ? 'on' : '' ?>"><?= icon('mail') ?>Teklif Talepleri<?php if ($unread): ?><b class="pill"><?= $unread ?></b><?php endif; ?></a>
    <a href="<?= A('medya') ?>" class="<?= $is(A('medya')) ? 'on' : '' ?>"><?= icon('social') ?>Medya</a>
    <a href="<?= A('yonlendirmeler') ?>" class="<?= $is(A('yonlendirmeler')) ? 'on' : '' ?>"><?= icon('arrow') ?>Yönlendirmeler</a>
    <a href="<?= A('ayarlar') ?>" class="<?= $is(A('ayarlar')) ? 'on' : '' ?>"><?= icon('shield') ?>Ayarlar</a>
    <a href="<?= A('hesap') ?>" class="<?= $is(A('hesap')) ? 'on' : '' ?>"><?= icon('star') ?>Hesabım</a>
  </nav>
</aside>
<div class="main">
  <header class="top">
    <button class="side-toggle" id="sideToggle" aria-label="Menüyü aç">☰</button>
    <div class="top-r">
      <a class="btn ghost sm" href="/" target="_blank" rel="noopener">Siteyi gör ↗</a>
      <span class="who"><?= e($user['name'] ?? '') ?></span>
      <form method="post" action="<?= A('cikis') ?>"><?= csrf_field() ?><button class="btn ghost sm" type="submit">Çıkış</button></form>
    </div>
  </header>
  <div class="content">
    <?php foreach (flash() as [$ft, $fm]): ?><div class="flash <?= e($ft) ?>"><?= e($fm) ?></div><?php endforeach; ?>
    <?= $content ?>
  </div>
</div>
<div class="modal" id="mediaModal" hidden>
  <div class="modal-box">
    <div class="modal-head"><b>Medya kütüphanesi</b>
      <label class="btn sm">Yeni yükle<input type="file" id="mmUpload" accept="image/*" hidden></label>
      <button type="button" class="btn ghost sm" data-close>Kapat</button></div>
    <div class="mgrid" id="mmGrid"><p class="muted">Yükleniyor…</p></div>
  </div>
</div>
<script nonce="<?= csp_nonce() ?>">window.ADMIN = {base: <?= json_encode(A()) ?>, csrf: <?= json_encode(csrf_token()) ?>, site: <?= json_encode(base_url()) ?>, siteName: <?= json_encode(setting('site_name', '4E Yazılım')) ?>};</script>
<script src="<?= asset('js/admin.js') ?>" defer></script>
</body>
</html>
