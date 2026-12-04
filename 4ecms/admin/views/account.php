<div class="page-head"><h1>Hesabım</h1></div>
<form class="card narrow" method="post" action="<?= A('hesap') ?>">
  <?= csrf_field() ?>
  <label>Ad Soyad<input name="name" value="<?= e($u['name']) ?>" required></label>
  <label>E-posta (giriş için)<input name="email" type="email" value="<?= e($u['email']) ?>" required></label>
  <hr>
  <label>Yeni şifre <small class="muted">— değiştirmeyecekseniz boş bırakın</small><input name="password" type="password" minlength="8" autocomplete="new-password"></label>
  <label>Yeni şifre tekrar<input name="password2" type="password" minlength="8" autocomplete="new-password"></label>
  <hr>
  <label>Mevcut şifre (onay için)<input name="current" type="password" required autocomplete="current-password"></label>
  <div class="save-row"><button class="btn">Kaydet</button></div>
</form>
