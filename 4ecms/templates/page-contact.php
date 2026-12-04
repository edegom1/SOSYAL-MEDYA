<?php
$phone = setting('phone'); $email = setting('email'); $ig = ltrim(setting('instagram'), '@');
partial('page-hero', ['seo' => $seo, 'title' => $page['data']['hero_title'] ?: $page['title'], 'highlight' => $page['data']['hero_highlight'] ?? '', 'eyebrow' => $page['data']['hero_eyebrow'] ?: 'İletişim', 'lead' => $page['summary']]);
?>
<section>
  <div class="wrap contact">
    <div class="c-info rv">
      <?php if (trim(strip_tags($page['body']))): ?><div class="prose"><?= $page['body'] ?></div><?php endif; ?>
      <div class="c-items">
        <?php if ($phone): ?><a class="c-item" href="tel:<?= e(phone_href($phone)) ?>"><i><?= icon('phone') ?></i><div><small>Telefon<?= setting('founder') ? ' · ' . e(setting('founder')) : '' ?></small><b><?= e($phone) ?></b></div></a>
        <a class="c-item" href="<?= e(whatsapp_url('Merhaba, bilgi almak istiyorum.')) ?>" target="_blank" rel="noopener"><i class="wa-i"><?= icon('whatsapp') ?></i><div><small>WhatsApp</small><b>Hemen yazın</b></div></a><?php endif; ?>
        <?php if ($email): ?><a class="c-item" href="mailto:<?= e($email) ?>"><i><?= icon('mail') ?></i><div><small>E-posta</small><b><?= e($email) ?></b></div></a><?php endif; ?>
        <?php if ($ig): ?><a class="c-item" href="https://www.instagram.com/<?= e($ig) ?>/" target="_blank" rel="noopener"><i><?= icon('instagram') ?></i><div><small>Instagram</small><b>@<?= e($ig) ?></b></div></a><?php endif; ?>
        <div class="c-item"><i><?= icon('pin') ?></i><div><small>Konum</small><b><?= e(setting('address') ?: setting('address_display', 'Samsun, Türkiye')) ?></b></div></div>
      </div>
    </div>
    <div class="rv d1"><?php partial('contact-form', ['page' => $page, 'title' => 'Bize yazın']); ?></div>
  </div>
</section>
