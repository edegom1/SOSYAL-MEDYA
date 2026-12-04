<?php $d = $p['data']; $st = ['live' => 'Yayında', 'active' => 'Aktif', 'beta' => 'Beta', 'dev' => 'Geliştiriliyor', 'proto' => 'Prototip'][$d['status'] ?? ''] ?? ''; $isIcon = ($d['image_mode'] ?? '') === 'icon'; $playable = !empty($d['game']) || !empty($d['game_url']);
$coverRel = '/assets/img/projeler/kapak-' . basename((string) $p['path']) . '.svg'; $cover = is_file(dirname(__DIR__, 2) . $coverRel) ? $coverRel : ''; ?>
<article class="spot work rv" data-k="<?= e(($d['category'] ?? '') . (($d['category'] ?? '') === 'saas' ? ' app' : '')) ?>">
  <a class="work-link" href="<?= e($p['path']) ?>" aria-label="<?= e($p['title']) ?> projesini incele"></a>
  <div class="work-visual">
    <?php if ($cover): ?><img class="cover" src="<?= e($cover) ?>" alt="<?= e($p['title']) ?> — proje kapak görseli" width="640" height="400" loading="lazy" decoding="async">
    <?php elseif ($p['image'] && $isIcon): ?><div class="art <?= e($d['art'] ?? 'a-imece') ?>"></div><img class="app-icon" src="<?= e(media_url($p['image'])) ?>" alt="<?= e($p['image_alt'] ?: $p['title'] . ' ikonu') ?>" width="140" height="140" loading="lazy">
    <?php elseif ($p['image']): ?><img src="<?= e(media_url($p['image'])) ?>" alt="<?= e($p['image_alt'] ?: $p['title']) ?>" width="600" height="340" loading="lazy" class="art" style="object-fit:cover;width:100%;height:100%">
    <?php else: ?><div class="art <?= e($d['art'] ?? 'a-imece') ?>"></div><div class="mono" aria-hidden="true"><?= nl2br(e($d['mono'] ?? $p['title'])) ?><small><?= e($d['tag'] ?? '') ?></small></div><?php endif; ?>
  </div>
  <div class="work-body">
    <div class="work-meta"><span class="tag"><?= e($d['tag'] ?? '') ?></span><span class="badges"><?php if ($playable): ?><span class="status st-play">▶ Oynanabilir</span><?php endif; ?><?php if ($st): ?><span class="status st-<?= e($d['status']) ?>"><?= e($st) ?></span><?php endif; ?></span></div>
    <h3><?= e($p['title']) ?></h3>
    <p><?= e($p['summary']) ?></p>
    <span class="more">Projeyi incele <?= icon('arrow') ?></span>
  </div>
</article>
