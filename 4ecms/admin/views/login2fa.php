<form method="post" class="card auth-card">
  <h1>İki adımlı doğrulama</h1>
  <p class="muted">Doğrulayıcı uygulamanızdaki 6 haneli kodu veya bir kurtarma kodunu girin.</p>
  <?php if ($error): ?><div class="flash err"><?= e($error) ?></div><?php endif; ?>
  <?= csrf_field() ?><input type="hidden" name="step" value="2fa">
  <label>Doğrulama kodu<input name="code" required autocomplete="one-time-code" inputmode="text" autofocus maxlength="12" placeholder="123456"></label>
  <button class="btn" type="submit">Doğrula</button>
  <a class="muted sm-link" href="<?= A('giris') ?>">← Baştan başla</a>
</form>
