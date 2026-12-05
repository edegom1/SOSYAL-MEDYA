<div class="page-head"><h1>Hesabım</h1></div>
<form class="card narrow" method="post" action="<?= A('hesap') ?>">
  <?= csrf_field() ?><input type="hidden" name="act" value="profil">
  <label>Ad Soyad<input name="name" value="<?= e($u['name']) ?>" required></label>
  <label>E-posta (giriş için)<input name="email" type="email" value="<?= e($u['email']) ?>" required></label>
  <hr>
  <label>Yeni şifre <small class="muted">— en az 12 karakter; değiştirmeyecekseniz boş bırakın</small><input name="password" type="password" minlength="12" autocomplete="new-password"></label>
  <label>Yeni şifre tekrar<input name="password2" type="password" minlength="12" autocomplete="new-password"></label>
  <hr>
  <label>Mevcut şifre (onay için)<input name="current" type="password" required autocomplete="current-password"></label>
  <div class="save-row"><button class="btn">Kaydet</button></div>
</form>

<div class="card narrow" id="iki-adim">
  <h2>İki adımlı doğrulama (2FA)</h2>
  <?php if (!empty($recovery)): ?>
    <div class="flash ok"><b>Kurtarma kodlarınız — bir daha gösterilmeyecek.</b> Telefonunuzu kaybederseniz her biri bir kez kullanılabilir. Güvenli bir yere kaydedin.</div>
    <pre style="font-size:1.1rem;line-height:1.8;user-select:all"><?= e(implode("\n", $recovery)) ?></pre>
  <?php endif; ?>
  <?php if (!empty($u['totp_secret'])): ?>
    <p>Durum: <b style="color:#16a34a">Açık</b>. Girişte şifreye ek olarak doğrulayıcı uygulamadaki kod istenir.</p>
    <form method="post" action="<?= A('hesap') ?>" data-confirm="İki adımlı doğrulama kapatılsın mı?">
      <?= csrf_field() ?><input type="hidden" name="act" value="totp_disable">
      <label>Mevcut şifre<input name="current" type="password" required autocomplete="current-password"></label>
      <button class="btn danger sm">2FA'yı kapat</button>
    </form>
  <?php elseif (!empty($totp_pending)): ?>
    <p>1) Google Authenticator, Microsoft Authenticator veya Authy'de <b>anahtar ile ekle</b> deyip aşağıdaki anahtarı girin (tür: zaman tabanlı):</p>
    <pre style="font-size:1.15rem;user-select:all"><?= e(trim(chunk_split($totp_pending, 4, ' '))) ?></pre>
    <p class="muted"><a href="<?= e(totp_uri($totp_pending, $u['email'])) ?>">Telefonunuzda açıyorsanız bu bağlantıya dokunun</a></p>
    <p>2) Uygulamanın gösterdiği 6 haneli kodu yazıp etkinleştirin:</p>
    <form method="post" action="<?= A('hesap') ?>"><?= csrf_field() ?><input type="hidden" name="act" value="totp_enable">
      <label>Doğrulama kodu<input name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456"></label>
      <button class="btn sm">Etkinleştir</button>
    </form>
  <?php else: ?>
    <p>Durum: <b>Kapalı</b>. Şifreniz ele geçirilse bile hesabınızı korur; açmanız şiddetle önerilir.</p>
    <form method="post" action="<?= A('hesap') ?>"><?= csrf_field() ?><input type="hidden" name="act" value="totp_start"><button class="btn sm">2FA'yı kur</button></form>
  <?php endif; ?>
</div>
