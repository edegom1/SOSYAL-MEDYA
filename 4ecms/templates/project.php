<?php
$d = $page['data'];
$stl = ['live' => 'Yayında', 'active' => 'Aktif', 'beta' => 'Beta', 'dev' => 'Geliştiriliyor', 'proto' => 'Prototip'];
$isIcon = ($d['image_mode'] ?? '') === 'icon';
$game = !empty($d['game']) ? $d['game'] : (preg_match('~^https?://~', $d['game_url'] ?? '') ? $d['game_url'] : '');
if (!$game && is_file(dirname(__DIR__) . '/oyunlar/' . basename((string) $page['path']) . '/index.html')) $game = '/oyunlar/' . basename((string) $page['path']) . '/index.html'; // klasöre yüklenen oyun otomatik bağlanır
$ratio = in_array($d['game_ratio'] ?? '', ['16/9', '9/16', '4/3', '1/1'], true) ? $d['game_ratio'] : '16/9';
$apkRel = '/indir/' . basename((string) $page['path']) . '.apk'; $apkFile = dirname(__DIR__) . $apkRel;
$apk = is_file($apkFile) ? ['url' => $apkRel, 'size' => number_format(filesize($apkFile) / 1048576, 1, ',', '.') . ' MB'] : null;
$pwa = $game && str_starts_with((string) $game, '/oyunlar/') && is_file(dirname(__DIR__) . dirname((string) $game) . '/manifest.webmanifest');
$ytUrl = trim((string) ($d['youtube'] ?? '')); $ytVideos = $ytUrl ? youtube_latest($ytUrl, 6) : [];
$features = list_lines($d['features'] ?? []); $tech = list_lines($d['tech'] ?? []);
$others = array_values(array_filter(contents('project'), fn($p) => $p['id'] != $page['id']));
$toc = []; $body = add_heading_ids($page['body'], $toc);
partial('page-hero', ['seo' => $seo, 'title' => $page['title'], 'eyebrow' => $d['tag'] ?? 'Proje', 'lead' => $page['summary'],
  'actions' => ($pwa ? '<a href="#ios" class="btn btn-ghost">🍎 iOS için indir</a>' : '') . ($apk ? '<a href="' . e($apk['url']) . '" class="btn btn-primary" download rel="nofollow">⬇ Android için indir (APK)</a>' : '') . (!empty($d['link']) ? '<a href="' . e($d['link']) . '" class="btn btn-primary" target="_blank" rel="noopener">Projeyi görüntüle ' . icon('arrow') . '</a>' : '')
    . '<a href="/teklif-al?mesaj=' . rawurlencode('Merhaba, "' . $page['title'] . '" benzeri bir proje için teklif almak istiyorum.') . '#form" class="btn ' . (empty($d['link']) && !$apk ? 'btn-primary' : 'btn-ghost') . '">Benzer bir proje istiyorum</a>']);
?>
<section class="detail">
  <div class="wrap layout-side">
    <div class="detail-main">
      <div class="proj-cover rv<?= $page['image'] && !$isIcon ? ' has-img' : '' ?>">
        <?php if ($page['image'] && $isIcon): ?><div class="art <?= e($d['art'] ?? 'a-imece') ?>"></div><img class="app-icon big" src="<?= e(media_url($page['image'])) ?>" alt="<?= e($page['image_alt'] ?: $page['title'] . ' ikonu') ?>" width="200" height="200">
        <?php elseif ($page['image']): ?><img src="<?= e(media_url($page['image'])) ?>" alt="<?= e($page['image_alt'] ?: $page['title']) ?>" width="1200" height="630">
        <?php else: ?><div class="art <?= e($d['art'] ?? 'a-imece') ?>"></div><div class="mono" aria-hidden="true"><?= nl2br(e($d['mono'] ?? $page['title'])) ?></div><?php endif; ?>
      </div>
      <?php if ($game): ?>
      <div class="game-box rv" id="oyna">
        <div class="game-head"><h2><?= e($page['title']) ?>'ı hemen oyna</h2><button type="button" class="btn btn-ghost btn-sm" data-game-fs>⛶ Tam ekran</button></div>
        <div class="game-frame" style="aspect-ratio:<?= e($ratio) ?>" data-src="<?= e($game) ?>">
          <button type="button" class="game-start" data-game-start>
            <?php if ($page['image']): ?><img src="<?= e(media_url($page['image'])) ?>" alt="" width="120" height="120" class="<?= $isIcon ? 'app-icon' : '' ?>"><?php endif; ?>
            <span class="play-btn" aria-hidden="true">▶</span><span>Oyunu başlat</span>
          </button>
        </div>
        <p class="muted-small">Oyun tarayıcınızda çalışır; kurulum gerekmez. Telefonda en iyi deneyim için tam ekranı kullanın.</p>
      </div>
      <?php endif; ?>
      <?php if ($pwa): ?>
      <div class="ios-box rv" id="ios">
        <h2>iPhone / iPad: tarayıcıdan indir</h2>
        <p>App Store gerekmez. Oyunu Safari ile açıp ana ekranınıza uygulama gibi ekleyebilirsiniz.</p>
        <ol><li>Aşağıdaki düğmeyle oyunu <strong>Safari</strong>'de açın.</li><li>Alttaki <strong>Paylaş</strong> (□↑) simgesine dokunun.</li><li><strong>Ana Ekrana Ekle</strong> seçeneğini seçin ve <strong>Ekle</strong>'ye basın.</li></ol>
        <a href="<?= e($game) ?>" class="btn btn-primary" rel="nofollow">🍎 iOS için tarayıcıda aç</a>
      </div>
      <?php endif; ?>
      <?php if ($ytUrl): ?>
      <div class="yt-box rv" id="videolar">
        <div class="yt-head"><h2><?= e($page['title']) ?> — YouTube'dan son paylaşımlar</h2><a href="<?= e($ytUrl) ?>" class="btn btn-ghost btn-sm" target="_blank" rel="noopener">Kanala git <?= icon('arrow') ?></a></div>
        <?php if ($ytVideos): ?>
        <div class="yt-grid">
          <?php foreach ($ytVideos as $v): ?>
          <button type="button" class="yt-card" data-yt="<?= e($v['id']) ?>" aria-label="<?= e($v['title']) ?> videosunu oynat">
            <img src="https://i.ytimg.com/vi/<?= e($v['id']) ?>/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async">
            <span class="yt-play" aria-hidden="true">▶</span>
            <span class="yt-title"><?= e($v['title']) ?></span>
          </button>
          <?php endforeach; ?>
        </div>
        <?php else: ?>
        <p class="muted-small">Videolar şu anda yüklenemedi. <a href="<?= e($ytUrl) ?>" target="_blank" rel="noopener" class="more">YouTube kanalını aç</a></p>
        <?php endif; ?>
      </div>
      <?php endif; ?>
      <article class="prose rv"><?= $body ?></article>
      <?php if ($features): ?><div class="feat-box rv"><h2>Öne çıkan özellikler</h2><ul class="feat-grid"><?php foreach ($features as $f): ?><li><?= icon('check') ?><span><?= e($f) ?></span></li><?php endforeach; ?></ul></div><?php endif; ?>
    </div>
    <aside class="side-box">
      <dl class="proj-facts">
        <?php if (!empty($stl[$d['status'] ?? ''])): ?><dt>Durum</dt><dd><span class="status st-<?= e($d['status']) ?>"><?= e($stl[$d['status']]) ?></span></dd><?php endif; ?>
        <?php if (!empty($d['tag'])): ?><dt>Tür</dt><dd><?= e($d['tag']) ?></dd><?php endif; ?>
        <?php if ($tech): ?><dt>Teknoloji</dt><dd class="chips"><?php foreach ($tech as $t): ?><span><?= e($t) ?></span><?php endforeach; ?></dd><?php endif; ?>
      </dl>
      <?php if ($apk): ?><a href="<?= e($apk['url']) ?>" class="btn btn-primary" download rel="nofollow">⬇ Android için indir</a>
      <p class="muted-small">APK · <?= e($apk['size']) ?> · Kurulum için telefonda "bilinmeyen kaynaklardan yükleme" izni gerekir. Test sürümüdür.</p><?php endif; ?>
      <?php if ($game): ?><a href="#oyna" class="btn btn-primary">▶ Oyunu oyna</a><?php endif; ?>
      <?php if ($pwa): ?><a href="#ios" class="btn btn-ghost">🍎 iOS için indir</a><?php endif; ?>
      <a href="/teklif-al#form" class="btn <?= $game ? 'btn-ghost' : 'btn-primary' ?>">Teklif Al</a>
    </aside>
  </div>
</section>
<?php if ($others): ?>
<section class="alt related"><div class="wrap">
  <div class="sec-head rv"><span class="eyebrow">Diğer projeler</span><h2>Portföyümüzden <span class="grad-text">diğer işler.</span></h2></div>
  <div class="works"><?php foreach (array_slice($others, 0, 3) as $p) partial('project-card', ['p' => $p]); ?></div>
</div></section>
<?php endif; ?>
<?php partial('cta-band'); ?>
