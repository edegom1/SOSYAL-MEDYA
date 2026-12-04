<article class="spot post-card rv">
  <a href="<?= e($p['path']) ?>" class="post-link">
    <div class="post-thumb"><?php if ($p['image']): ?><img src="<?= e(media_url($p['image'])) ?>" alt="<?= e($p['image_alt'] ?: $p['title']) ?>" width="600" height="320" loading="lazy"><?php else: ?><div class="post-art" aria-hidden="true"><span><?= e($p['data']['category'] ?? 'Blog') ?></span></div><?php endif; ?></div>
    <div class="post-body">
      <div class="post-meta"><?php if (!empty($p['data']['category'])): ?><span class="tag"><?= e($p['data']['category']) ?></span><?php endif; ?><time datetime="<?= e(date('Y-m-d', strtotime($p['published_at'] ?: $p['created_at']))) ?>"><?= e(tr_date($p['published_at'] ?: $p['created_at'])) ?></time><?php if (!empty($p['data']['read_time'])): ?><span>· <?= (int) $p['data']['read_time'] ?> dk okuma</span><?php endif; ?></div>
      <h3><?= e($p['title']) ?></h3>
      <p><?= e($p['summary'] ?: excerpt($p['body'], 140)) ?></p>
      <span class="more">Devamını oku <?= icon('arrow') ?></span>
    </div>
  </a>
</article>
