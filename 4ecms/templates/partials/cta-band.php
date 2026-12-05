<section class="cta-sec">
  <div class="wrap">
    <div class="band rv">
      <span class="eyebrow"><?= e($eyebrow ?? 'Hazır mısınız?') ?></span>
      <h2 style="margin-top:14px"><?= $title ?? 'Projenizi <span class="grad-text">birlikte</span> başlatalım.' ?></h2>
      <p><?= e($text ?? 'Ücretsiz ön görüşmede fikrinizi dinliyor, yol haritası ve size özel teklif hazırlıyoruz.') ?></p>
      <div class="band-ctas">
        <a href="/teklif-al" class="btn btn-primary magnetic">Ücretsiz Teklif Al <?= icon('arrow') ?></a>
        <?php if (setting('phone')): ?><a href="<?= e(whatsapp_url('Merhaba, bilgi almak istiyorum.')) ?>" class="btn btn-ghost" target="_blank" rel="noopener"><?= icon('whatsapp') ?> WhatsApp</a><?php endif; ?>
      </div>
    </div>
  </div>
</section>
