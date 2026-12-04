<form method="post" class="card auth-card">
  <h1>Kurulum</h1>
  <p class="muted">Yönetim paneli için ilk yönetici hesabını oluşturun.</p>
  <?php if ($error): ?><div class="flash err"><?= e($error) ?></div><?php endif; ?>
  <?= csrf_field() ?>
  <label>Ad Soyad<input name="name" required value="<?= e($old['name'] ?? '') ?>" autocomplete="name"></label>
  <label>E-posta<input name="email" type="email" required value="<?= e($old['email'] ?? '') ?>" autocomplete="email"></label>
  <label>Şifre (en az 8 karakter)<input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
  <label>Şifre tekrar<input name="password2" type="password" minlength="8" required autocomplete="new-password"></label>
  <button class="btn" type="submit">Hesabı oluştur</button>
</form>
