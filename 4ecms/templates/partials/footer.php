<?php
$phone = setting('phone'); $email = setting('email'); $ig = ltrim(setting('instagram'), '@');
$services = contents('service', 0, 8);
?>
<footer class="site-footer">
  <div class="wrap">
    <div class="foot">
      <div>
        <a href="/" class="foot-brand" aria-label="Ana sayfa"><img class="foot-logo" src="/assets/img/logo-tam.webp" alt="<?= e(setting('site_name')) ?> logosu" width="300" height="225" loading="lazy"></a>
        <p><?= e(setting('footer_text', setting('default_meta_description'))) ?></p>
        <div class="socials">
          <?php if ($ig): ?><a href="https://www.instagram.com/<?= e($ig) ?>/" target="_blank" rel="noopener" aria-label="Instagram"><?= icon('instagram') ?></a><?php endif; ?>
          <?php if ($phone): ?><a href="<?= e(whatsapp_url('Merhaba, bilgi almak istiyorum.')) ?>" target="_blank" rel="noopener" aria-label="WhatsApp"><?= icon('whatsapp') ?></a><?php endif; ?>
          <?php if ($email): ?><a href="mailto:<?= e($email) ?>" aria-label="E-posta"><?= icon('mail') ?></a><?php endif; ?>
        </div>
      </div>
      <div><h2 class="fh">Hizmetler</h2><ul>
        <?php foreach ($services as $s): ?><li><a href="<?= e($s['path']) ?>"><?= e($s['title']) ?></a></li><?php endforeach; ?>
      </ul></div>
      <div><h2 class="fh">Kurumsal</h2><ul>
        <?php foreach (menu_tree('footer') as $m): ?><li><a href="<?= e(url($m['url'])) ?>"><?= e($m['label']) ?></a></li><?php endforeach; ?>
      </ul></div>
      <div><h2 class="fh">İletişim</h2><ul class="foot-contact">
        <?php if ($phone): ?><li><a href="tel:<?= e(phone_href($phone)) ?>"><?= icon('phone') ?> <?= e($phone) ?></a></li><?php endif; ?>
        <?php if ($email): ?><li><a href="mailto:<?= e($email) ?>"><?= icon('mail') ?> <?= e($email) ?></a></li><?php endif; ?>
        <?php if ($ig): ?><li><a href="https://www.instagram.com/<?= e($ig) ?>/" target="_blank" rel="noopener"><?= icon('instagram') ?> @<?= e($ig) ?></a></li><?php endif; ?>
        <li><span><?= icon('pin') ?> <?= e(setting('address_display', 'Samsun, Türkiye')) ?></span></li>
      </ul></div>
    </div>
    <div class="copy">
      <span>© <?= date('Y') ?> <?= e(setting('site_name', '4E Yazılım')) ?>. Tüm hakları saklıdır.</span>
      <span class="legal-links"><?php foreach (menu_tree('legal') as $m): ?><a href="<?= e(url($m['url'])) ?>"><?= e($m['label']) ?></a><?php endforeach; ?></span>
    </div>
  </div>
</footer>
<?php if ($phone): ?>
<a class="wa-float" href="<?= e(whatsapp_url('Merhaba, ' . setting('site_name') . ' hakkında bilgi almak istiyorum.')) ?>" target="_blank" rel="noopener" aria-label="WhatsApp ile yazın"><?= icon('whatsapp') ?></a>
<?php endif; ?>
<button class="to-top" id="toTop" aria-label="Yukarı çık"><?= icon('up') ?></button>
