<?php
partial('page-hero', ['seo' => $seo, 'title' => $page['title'], 'eyebrow' => 'Yasal Bilgilendirme', 'lead' => $page['summary']]);
$toc = []; $body = add_heading_ids($page['body'], $toc);
?>
<section>
  <div class="wrap layout-side">
    <article class="prose">
      <p class="updated">Son güncelleme: <time datetime="<?= e(date('Y-m-d', strtotime($page['updated_at']))) ?>"><?= e(tr_date($page['updated_at'])) ?></time></p>
      <?= $body ?>
    </article>
    <aside class="side-box"><?php partial('toc', ['toc' => $toc]); ?>
      <h2 class="side-h">Diğer metinler</h2><ul><?php foreach (menu_tree('legal') as $m): ?><li><a href="<?= e(url($m['url'])) ?>"<?= $m['url'] === $page['path'] ? ' class="on"' : '' ?>><?= e($m['label']) ?></a></li><?php endforeach; ?></ul>
    </aside>
  </div>
</section>
