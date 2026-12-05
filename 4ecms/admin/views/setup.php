<form method="post" class="card auth-card">
  <h1>Kurulum</h1>
  <p class="muted">Yönetim paneli için ilk yönetici hesabını oluşturun.</p>
  <?php if ($error): ?><div class="flash err"><?= e($error) ?></div><?php endif; ?>
  <?= csrf_field() ?>
  <label>Ad Soyad<input name="name" required value="<?= e($old['name'] ?? '') ?>" autocomplete="name"></label>
  <label>E-posta<input name="email" type="email" required value="<?= e($old['email'] ?? '') ?>" autocomplete="email"></label>
  <label>Kurulum kodu <small class="muted">— FTP/dosya yöneticisinden <code>storage/kurulum-kodu.txt</code> dosyasını açıp kodu yazın</small><input name="code" required autocomplete="off" autocapitalize="characters"></label>
  <label>Şifre (en az 12 karakter, büyük harf veya rakam içersin)<input name="password" type="password" minlength="12" required autocomplete="new-password"></label>
  <label>Şifre tekrar<input name="password2" type="password" minlength="12" required autocomplete="new-password"></label>
  <button class="btn" type="submit">Hesabı oluştur</button>
</form>
