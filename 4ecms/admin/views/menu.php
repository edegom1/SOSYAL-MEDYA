<div class="page-head"><h1>Menüler</h1></div>
<div class="tabs links">
  <?php foreach ($menus as $k => $l): ?><a href="<?= A("menu?m=$k") ?>" class="<?= $menu === $k ? 'on' : '' ?>"><?= e($l) ?></a><?php endforeach; ?>
</div>
<div class="grid2 wide-left">
  <section class="card flush">
    <?php if (!$tree): ?><p class="empty">Bu menüde öğe yok.</p><?php else: ?>
    <table class="tbl">
      <thead><tr><th>Etiket</th><th>Bağlantı</th><th class="c">Sıra</th><th class="r">İşlemler</th></tr></thead>
      <tbody>
      <?php $row = function ($m, $d) use ($menu) { ?>
        <tr>
          <td class="t" style="--d:<?= $d ?>"><?php if ($d): ?><span class="tree">└</span><?php endif; ?><?= e($m['label']) ?></td>
          <td class="path"><a href="<?= e($m['url']) ?>" target="_blank" rel="noopener"><?= e($m['url']) ?></a></td>
          <td class="c nowrap">
            <?php foreach (['up' => '↑', 'down' => '↓'] as $dir => $ar): ?>
            <form method="post" action="<?= A('menu') ?>" class="inline"><?= csrf_field() ?><input type="hidden" name="menu" value="<?= e($menu) ?>"><input type="hidden" name="act" value="move"><input type="hidden" name="id" value="<?= (int) $m['id'] ?>"><input type="hidden" name="dir" value="<?= $dir ?>"><button class="ico" aria-label="Taşı"><?= $ar ?></button></form>
            <?php endforeach; ?>
          </td>
          <td class="r nowrap">
            <a class="btn ghost xs" href="<?= A('menu?m=' . $menu . '&duzenle=' . $m['id']) ?>#menuForm">Düzenle</a>
            <form method="post" action="<?= A('menu') ?>" class="inline" data-confirm="&quot;<?= e($m['label']) ?>&quot; menüden silinsin mi?<?= $d ? '' : ' Alt öğeleri de silinir.' ?>"><?= csrf_field() ?><input type="hidden" name="menu" value="<?= e($menu) ?>"><input type="hidden" name="act" value="delete"><input type="hidden" name="id" value="<?= (int) $m['id'] ?>"><button class="btn danger xs">Sil</button></form>
          </td>
        </tr>
      <?php }; foreach ($tree as $m) { $row($m, 0); foreach ($m['children'] as $ch) $row($ch, 1); } ?>
      </tbody>
    </table>
    <?php endif; ?>
  </section>

  <form class="card" method="post" action="<?= A('menu') ?>" id="menuForm">
    <h2><?= $edit ? 'Öğeyi düzenle' : 'Öğe ekle' ?></h2>
    <?= csrf_field() ?>
    <input type="hidden" name="menu" value="<?= e($menu) ?>">
    <input type="hidden" name="act" value="<?= $edit ? 'update' : 'add' ?>">
    <?php if ($edit): ?><input type="hidden" name="id" value="<?= (int) $edit['id'] ?>"><?php endif; ?>
    <label>İçerikten seç<select name="url_pick" id="urlPick"><option value="">— Bir sayfa seçin —</option>
      <?php foreach ($options as $o): ?><option value="<?= e($o['path']) ?>" data-title="<?= e($o['title']) ?>"><?= e(ctype($o['type'])['label'] . ': ' . $o['title'] . '  (' . $o['path'] . ')') ?></option><?php endforeach; ?>
    </select></label>
    <label>veya bağlantı (URL)<input name="url" id="menuUrl" value="<?= e($edit['url'] ?? '') ?>" placeholder="/hizmetler veya https://…"></label>
    <label>Etiket<input name="label" id="menuLabel" required value="<?= e($edit['label'] ?? '') ?>"></label>
    <label>Üst öğe<select name="parent_id"><option value="">— Yok (ana seviye) —</option>
      <?php foreach ($tree as $m): if ($edit && (int) $m['id'] === (int) $edit['id']) continue; ?><option value="<?= (int) $m['id'] ?>"<?= $edit && (int) $edit['parent_id'] === (int) $m['id'] ? ' selected' : '' ?>><?= e($m['label']) ?></option><?php endforeach; ?>
    </select></label>
    <?php if ($edit): ?><label>Sıra<input type="number" name="sort" value="<?= (int) $edit['sort'] ?>"></label><?php endif; ?>
    <div class="save-row"><button class="btn"><?= $edit ? 'Güncelle' : 'Ekle' ?></button><?php if ($edit): ?><a class="btn ghost" href="<?= A("menu?m=$menu") ?>">Vazgeç</a><?php endif; ?></div>
    <p class="muted small">Ana menüde alt öğeler açılır menü olarak görünür (tek seviye).</p>
  </form>
</div>
