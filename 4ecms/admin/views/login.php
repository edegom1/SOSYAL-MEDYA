<form method="post" class="card auth-card">
  <h1>Yönetim girişi</h1>
  <?php if ($error): ?><div class="flash err"><?= e($error) ?></div><?php endif; ?>
  <?= csrf_field() ?>
  <label>E-posta<input name="email" type="email" required value="<?= e($email) ?>" autocomplete="username" autofocus></label>
  <label>Şifre<input name="password" type="password" required autocomplete="current-password"></label>
  <button class="btn" type="submit">Giriş yap</button>
  <a class="muted sm-link" href="/">← Siteye dön</a>
</form>
