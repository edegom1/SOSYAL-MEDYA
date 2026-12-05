<div class="calc rv" id="hesapla">
  <div class="calc-left">
    <h2 class="calc-h">Teklif <span class="grad-text">Sihirbazı</span></h2>
    <p>Projenizi birkaç tıkla tarif edin; size özel teklifi biz hazırlayalım.</p>
    <div class="calc-group"><span class="cg-l" id="lblType">Proje türü</span>
      <div class="opts" id="cType" role="radiogroup" aria-labelledby="lblType">
        <?php foreach (['landing' => 'Tek Sayfa', 'kurumsal' => 'Kurumsal Site', 'eticaret' => 'E-Ticaret', 'mobil' => 'Mobil Uygulama', 'oyun' => '2D Oyun'] as $v => $l): ?>
        <label class="opt"><input type="radio" name="t" value="<?= $v ?>"<?= $v === 'kurumsal' ? ' checked' : '' ?>><span><?= e($l) ?></span></label>
        <?php endforeach; ?>
      </div></div>
    <div class="calc-group"><label class="cg-l" for="cPages">Sayfa / ekran sayısı</label>
      <div class="range-row"><input type="range" id="cPages" min="1" max="30" value="5"><output id="cPagesOut" for="cPages">5</output></div></div>
    <div class="calc-group"><span class="cg-l">Ek özellikler</span>
      <div class="opts" id="cFeat">
        <?php foreach (['Yönetim paneli', 'Üyelik / giriş', 'Online ödeme', 'Randevu sistemi', 'Harita / konum', 'Push bildirim', 'Çoklu dil', 'Yapay zekâ', 'SEO paketi', 'Logo & kurumsal kimlik'] as $f): ?>
        <label class="opt"><input type="checkbox"><span><?= e($f) ?></span></label>
        <?php endforeach; ?>
      </div></div>
    <div class="calc-group"><span class="cg-l">Teslim hızı</span>
      <div class="opts" id="cSpeed">
        <label class="opt"><input type="radio" name="s" value="1" checked><span>Standart</span></label>
        <label class="opt"><input type="radio" name="s" value="1.25"><span>Acil</span></label>
      </div></div>
  </div>
  <div class="calc-right">
    <small>Talebinizin özeti</small>
    <div class="calc-total" id="cTotal">Kurumsal Site</div>
    <ul class="sum-list" id="cSum"></ul>
    <div class="calc-time">⏱ Tahmini süre: <span id="cTime">2–4 hafta</span></div>
    <a href="/teklif-al#form" class="btn btn-primary" id="cCta">Ücretsiz Teklif Al <?= icon('arrow') ?></a>
    <p class="note">Teklifiniz 24 saat içinde e-posta veya WhatsApp ile iletilir. Ücretsizdir, sizi bağlamaz.</p>
  </div>
</div>
