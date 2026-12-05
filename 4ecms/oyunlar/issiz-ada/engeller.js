/*
 * Engeller, doğal geçitler ve yenilenmiş ada düzeni.
 * index.html'deki ana koddan sonra, grafik.js'ten ÖNCE yüklenir.
 *
 * Kalıcı kayalıklar/çalı duvarları (fixed) geçişi kapatır; aradaki gediklerde
 * kırılabilen engeller durur. Temizlenen engel kayıttan silinir ve geri gelmez.
 */
(function () {
'use strict';

// =====================================================
// 1. KIRILABİLEN ENGELLER
// hand: el yeterli mi, tools: kullanılabilen aletler (iyiden kötüye)
// =====================================================
const PICKS = ['iron_pick', 'stone_pick'];
const AXES = ['iron_axe', 'stone_axe'];
const OBSTACLES = {
  pebble_pile: { name: 'Küçük taşlar', hand: true, tools: PICKS, hp: 2, radius: 14, drops: { stone: 2 }, xp: 6, shout: 'TAK!', verb: 'Taşları Temizle' },
  big_rock: { name: 'Büyük kaya', hand: false, tools: PICKS, hp: 5, radius: 22, drops: { stone: 3 }, xp: 16, shout: 'KRAK!', verb: 'Büyük Kayayı Kır', tag: 'KAZMA', need: '⛏️ Bu kaya için Kazma gerekli!' },
  branches: { name: 'Dal yığını', hand: true, tools: [], hp: 2, radius: 16, drops: { stick: 2 }, xp: 6, shout: 'ÇIT!', verb: 'Dalları Temizle' },
  bush_block: { name: 'Sık çalı', hand: true, tools: AXES, hp: 3, radius: 18, drops: { stick: 1, vine: 1 }, xp: 8, shout: 'HIŞ!', verb: 'Çalıyı Temizle' },
  fallen_log: { name: 'Devrik kütük', hand: false, tools: AXES, hp: 4, radius: 21, drops: { wood: 2 }, xp: 14, shout: 'ÇAT!', verb: 'Kütüğü Kes', tag: 'BALTA', need: '🪓 Kütük için Balta gerekli!' },
  big_trunk: { name: 'Dev ağaç gövdesi', hand: false, tools: ['iron_axe'], hp: 6, radius: 26, drops: { wood: 5 }, xp: 30, shout: 'GÜM!', verb: 'Dev Gövdeyi Kes', tag: 'DEMİR BALTA', need: '🪓 Dev gövde için Demir Balta gerekli!' },
  rich_iron: { name: 'Zengin demir damarı', hand: false, tools: ['iron_pick'], hp: 6, radius: 19, drops: { iron_ore: 4 }, xp: 30, shout: 'ÇIN!', verb: 'Zengin Damarı Kaz', tag: 'DEMİR KAZMA', need: '⛏️ Bu damar için Demir Kazma gerekli!' },
  rockfall: { name: 'Kaya göçüğü', hand: false, tools: ['iron_pick'], hp: 8, radius: 24, drops: { stone: 4 }, xp: 35, shout: 'GÜRR!', verb: 'Göçüğü Aç (Doğu Geçidi)', tag: 'DEMİR KAZMA', need: '⛏️ Kaya göçüğünü açmak için Demir Kazma gerekli!' },
  ford_rock: { name: 'Dere geçidi kayası', hand: false, tools: ['sledge'], hp: 8, radius: 24, drops: { stone: 5 }, xp: 45, shout: 'GÜÜM!', verb: 'Dere Geçidini Aç', tag: 'BALYOZ', need: '🔨 Bu dev kaya için Yol Açma Balyozu gerekli (Seviye 4)!' },
  tree_root: { name: 'Büyük ağaç kökü', hand: false, tools: AXES, hp: 4, radius: 20, drops: { wood: 1, stick: 2 }, xp: 14, shout: 'ÇAT!', verb: 'Kökü Kes', tag: 'BALTA', need: '🪓 Bu kök için Balta gerekli!' },
  rock_heap: { name: 'Kaya yığını', hand: false, tools: PICKS, hp: 4, radius: 19, drops: { stone: 3 }, xp: 12, shout: 'KRAK!', verb: 'Kaya Yığınını Kır', tag: 'KAZMA', need: '⛏️ Bu yığın için Kazma gerekli!' }
};
// Geçilemeyen kalıcı doğal duvarlar
const WALLS = { cliff: 24, hedge: 22, cliff_big: 26, water_block: 30 };

Object.entries(OBSTACLES).forEach(([kind, def]) => { SOLID_RADIUS[kind] = def.radius; });
Object.assign(SOLID_RADIUS, WALLS);
window.OBSTACLES = OBSTACLES;

const toolFor = def => def.tools.find(k => ownsPermanent(k)) || null;

// =====================================================
// 2. PİKSEL SPRITE'LAR (tamamı kodla çizilir)
// =====================================================
function rnd(a, b, s) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const dot = (g, c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

// Köşeli, katmanlı kaya kütlesi. tones: [gölge, orta, ışık, kontur]
function rock(g, cx, cy, rx, ry, tones, seed, moss) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 2) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x += 2) {
      const nx = (x + 1 - cx) / rx, ny = (y + 1 - cy) / ry;
      const edge = 1 + (rnd(x >> 2, y >> 2, seed) - 0.5) * 0.42;
      const r = Math.sqrt(nx * nx + ny * ny);
      if (r > edge) continue;
      const lit = -nx * 0.4 - ny * 0.85 + (rnd(x >> 2, y >> 2, seed + 5) - 0.5) * 0.9;
      let color = tones[lit > 0.4 ? 2 : lit > -0.2 ? 1 : 0];
      if (r > edge - 0.18) color = tones[3];
      if (moss && ny < -0.2 && rnd(x >> 2, y >> 2, seed + 9) > 0.5) color = rnd(x, y, seed) > 0.5 ? '#7FA648' : '#52752F';
      dot(g, color, x, y);
    }
  }
}
function leaves(g, cx, cy, rx, ry, seed, tones) {
  for (let i = 0; i < rx * ry / 3; i++) {
    const a = rnd(i, 1, seed) * Math.PI * 2, r = Math.sqrt(rnd(i, 2, seed));
    const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
    dot(g, tones[y < cy - ry * 0.3 ? 2 : y < cy + ry * 0.25 ? 1 : 0], x - 2, y - 2, 4, 3);
  }
}
function trunk(g, x, y, w, h) {
  dot(g, '#2E1B10', x, y, w, h);
  dot(g, '#6D4526', x + 1, y + 1, w - 2, h - 3);
  dot(g, '#8C5F36', x + 2, y + 2, w - 4, 3);
  for (let i = 5; i < w - 6; i += 7) dot(g, '#4A2D18', x + i, y + 4 + (i % 3), 4, 1);
  dot(g, '#D2A971', x + w - 6, y + 2, 5, h - 5); dot(g, '#8C5F36', x + w - 5, y + h / 2 - 2, 3, 3);
}
const GREY = ['#4A515B', '#68707A', '#949DA7', '#23272E'];
const BROWN = ['#5C4636', '#7C614C', '#A68A70', '#2C2017'];
const BLUE = ['#3E5566', '#58768A', '#84A5B8', '#1D2B36'];

function buildObstacleSprites() {
  const s = (name, w, h, draw) => { Sprites[name] = makePx(w, h, draw); };
  s('cliff', 52, 50, g => { rock(g, 26, 31, 25, 18, GREY, 3, false); rock(g, 22, 18, 17, 15, GREY, 8, true); rock(g, 37, 24, 12, 11, GREY, 12, true); });
  s('cliff_big', 62, 68, g => { rock(g, 31, 48, 30, 19, GREY, 21, false); rock(g, 28, 28, 23, 24, GREY, 25, true); rock(g, 40, 16, 14, 14, GREY, 29, true); });
  s('hedge', 46, 44, g => {
    leaves(g, 23, 26, 21, 15, 41, ['#14331A', '#1F4A25', '#316B33']);
    leaves(g, 21, 15, 15, 12, 43, ['#1F4A25', '#316B33', '#4C8C40']);
    for (let i = 0; i < 6; i++) dot(g, '#6E9E48', 6 + i * 6, 12 + (i % 3) * 7, 2, 2);
  });
  s('pebble_pile', 34, 22, g => { rock(g, 10, 14, 9, 7, GREY, 51); rock(g, 24, 15, 8, 6, BROWN, 53); rock(g, 17, 9, 7, 6, GREY, 55); });
  s('big_rock', 46, 42, g => {
    rock(g, 23, 24, 22, 17, BROWN, 61, true);
    [[22, 12], [24, 16], [22, 20], [26, 24], [24, 28], [29, 30]].forEach(([x, y]) => dot(g, '#1B130D', x, y, 2, 4));
  });
  s('branches', 40, 24, g => {
    for (let i = 0; i < 9; i++) {
      const x = 2 + (i * 11) % 24, y = 5 + (i * 7) % 15;
      for (let k = 0; k < 14; k += 2) dot(g, i % 2 ? '#5A3B20' : '#7E5732', x + k, y + (i % 2 ? k / 4 : -k / 5) + 3, 3, 2);
    }
    leaves(g, 29, 8, 7, 5, 71, ['#3D6B2C', '#548A38', '#7BAA4A']);
  });
  s('bush_block', 42, 32, g => {
    leaves(g, 21, 20, 19, 11, 81, ['#1D4A22', '#2F6B2E', '#4F923C']);
    leaves(g, 19, 12, 12, 9, 83, ['#2F6B2E', '#4F923C', '#7DB94E']);
    [[10, 18], [27, 12], [30, 22]].forEach(([x, y]) => dot(g, '#C2410C', x, y, 3, 3));
  });
  s('fallen_log', 50, 24, g => { trunk(g, 1, 7, 48, 15); dot(g, '#5E8A3A', 10, 5, 9, 3); dot(g, '#7FA648', 27, 6, 6, 2); });
  s('big_trunk', 64, 38, g => { trunk(g, 1, 12, 62, 24); trunk(g, 14, 3, 28, 12); leaves(g, 8, 10, 8, 7, 91, ['#2F5D2B', '#477B34', '#679C41']); });
  s('rich_iron', 34, 30, g => {
    rock(g, 17, 18, 16, 12, ['#262E3E', '#3B465C', '#5C6A85', '#10141D'], 101);
    [[8, 13], [19, 9], [23, 19], [12, 22], [16, 16]].forEach(([x, y]) => { dot(g, '#CBD5E1', x, y, 5, 3); dot(g, '#FFFFFF', x + 1, y, 2, 2); });
  });
  s('rockfall', 52, 44, g => { rock(g, 13, 31, 12, 11, BROWN, 111); rock(g, 38, 31, 13, 12, BROWN, 113); rock(g, 25, 33, 12, 10, GREY, 115); rock(g, 25, 17, 15, 13, BROWN, 117); });
  s('ford_rock', 52, 46, g => {
    rock(g, 26, 26, 25, 19, BLUE, 121, true);
    for (let i = 0; i < 8; i++) dot(g, '#0E1820', 25 + (i % 2) * 3, 10 + i * 4, 2, 5);
  });

  s('tree_root', 46, 30, g => {
    trunk(g, 15, 6, 16, 17);
    [[2, 22, 16], [26, 23, 18], [8, 16, 10], [29, 15, 12]].forEach(([x, y, w]) => {
      dot(g, '#2E1B10', x, y, w, 6); dot(g, '#6D4526', x + 1, y + 1, w - 2, 3);
    });
    dot(g, '#5E8A3A', 18, 4, 10, 4);
  });
  s('rock_heap', 40, 32, g => {
    rock(g, 10, 23, 9, 8, GREY, 131); rock(g, 29, 23, 10, 8, GREY, 133); rock(g, 19, 15, 11, 9, BROWN, 135, true); rock(g, 21, 7, 6, 5, GREY, 137);
  });
  // Biçim çeşitleri (grafik.js konuma göre seçer)
  s('cliff@1', 48, 60, g => { rock(g, 24, 42, 23, 17, GREY, 141); rock(g, 20, 24, 13, 20, ['#53504C', '#75706A', '#A49C92', '#28241F'], 143, true); rock(g, 34, 33, 11, 13, GREY, 145, true); });
  s('cliff@2', 56, 42, g => { rock(g, 28, 27, 27, 14, ['#465058', '#616E78', '#8C9AA4', '#222A30'], 151, true); rock(g, 18, 17, 14, 11, GREY, 153, true); rock(g, 41, 19, 12, 10, GREY, 155); });
  s('hedge@1', 44, 52, g => {
    leaves(g, 22, 35, 20, 14, 161, ['#112B17', '#1B4021', '#2B5E2C']);
    leaves(g, 22, 20, 13, 17, 163, ['#1B4021', '#2B5E2C', '#468238']);
    [[14, 24], [28, 16], [24, 36]].forEach(([x, y]) => dot(g, '#E9D5FF', x, y, 3, 3));
  });
  s('hedge@2', 50, 36, g => {
    leaves(g, 25, 22, 23, 12, 171, ['#1A3A1C', '#2C5528', '#477A33']);
    leaves(g, 33, 13, 12, 9, 173, ['#2C5528', '#477A33', '#6C9C45']);
    [[9, 20], [22, 14], [38, 24]].forEach(([x, y]) => dot(g, '#B91C1C', x, y, 3, 3));
  });
  s('big_rock@1', 44, 40, g => { rock(g, 22, 25, 21, 14, GREY, 181, true); rock(g, 17, 15, 13, 11, GREY, 183, true); dot(g, '#1B1F25', 24, 20, 2, 12); });
  s('big_rock@2', 50, 38, g => { rock(g, 25, 23, 24, 15, BLUE, 191); rock(g, 36, 16, 10, 9, BROWN, 193, true); });
  s('pebble_pile@1', 34, 24, g => { rock(g, 9, 16, 8, 7, BROWN, 201); rock(g, 22, 11, 9, 8, GREY, 203, true); rock(g, 25, 19, 7, 5, BROWN, 205); });
  s('bush_block@1', 38, 36, g => { leaves(g, 19, 23, 17, 12, 211, ['#24441C', '#3C6628', '#639038']); leaves(g, 22, 12, 10, 10, 213, ['#3C6628', '#639038', '#93BC52']); });
  s('branches@1', 42, 24, g => {
    for (let i = 0; i < 7; i++) for (let k = 0; k < 18; k += 2) dot(g, i % 2 ? '#6B4526' : '#9A7044', 4 + (i * 5) % 20 + k, 6 + (i * 5) % 13 + (i % 3 - 1) * k / 3, 3, 2);
  });
  s('fallen_log@1', 52, 28, g => { trunk(g, 2, 11, 46, 14); trunk(g, 28, 3, 20, 10); leaves(g, 10, 9, 8, 6, 221, ['#2F5D2B', '#477B34', '#679C41']); });

  // Yeni eşya simgeleri
  s('icon_iron_axe', 16, 16, g => {
    for (let i = 0; i < 9; i++) dot(g, '#5D4037', 3 + i, 12 - i);
    dot(g, '#CBD5E1', 7, 1, 6, 6); dot(g, '#FFFFFF', 12, 1, 2, 6); dot(g, '#38BDF8', 9, 3, 2, 2);
  });
  s('icon_sledge', 16, 16, g => {
    for (let i = 0; i < 9; i++) dot(g, '#8D6E63', 2 + i, 13 - i);
    dot(g, '#334155', 7, 1, 8, 7); dot(g, '#94A3B8', 8, 2, 5, 2); dot(g, '#F59E0B', 10, 5, 2, 2);
  });
  s('icon_bandage', 16, 16, g => {
    dot(g, '#E7D3B0', 2, 5, 12, 7); dot(g, '#FFF7E6', 3, 6, 10, 2); dot(g, '#DC2626', 7, 6, 2, 5); dot(g, '#DC2626', 5, 8, 6, 2);
  });
  s('icon_torch_fuel', 16, 16, g => {
    dot(g, '#7C5A2E', 4, 6, 8, 8); dot(g, '#A67C3D', 5, 7, 3, 6); dot(g, '#334155', 6, 3, 4, 3); dot(g, '#FACC15', 8, 9, 3, 3);
  });
}

// =====================================================
// 3. HARİTA DÜZENİ
// =====================================================
const northY = x => 788 + Math.sin(x / 90) * 5;
const wallAY = x => 640 + Math.sin(x / 130) * 12;
const wallBY = x => 465 + Math.sin(x / 110) * 10;
const hedgeX = y => 950 + Math.sin(y / 70) * 5;

const wall = (kind, x, y) => ({ kind, x: Math.round(x), y: Math.round(y), fixed: true });
// Konuma bağlı sabit sapma: duvarlar cetvelle çizilmiş görünmez, her yüklemede aynı kalır.
// Sapma ve ölçek sınırları, komşu iki kayanın çarpışma dairelerinin üst üste binmesini korur.
const jittered = (kind, x, y, dx, dy, grow) => {
  const e = wall(kind, x + (rnd(x, y, 301) - 0.5) * 2 * dx, y + (rnd(x, y, 303) - 0.5) * 2 * dy);
  if (grow) e.scale = Math.round((1 + rnd(x, y, 307) * grow) * 100) / 100;
  return e;
};
const obstacle = (kind, x, y) => ({ kind, x: Math.round(x), y: Math.round(y), hp: OBSTACLES[kind].hp });
const nearLand = (x, y, dx, dy) => {
  const shape = ISLAND_SHAPES[0];
  return pointInPolygon(x, y, shape) || pointInPolygon(x - dx, y - dy, shape) || pointInPolygon(x + dx, y + dy, shape);
};

// Kıyıdan kıyıya duvar; her gedikte iki yan kaya ve (varsa) ortada bir engel
function horizontalWall(list, yAt, gaps) {
  for (let x = 200; x <= 2995; x += 30) {
    if (gaps.some(g => Math.abs(x - g.x) < g.flank)) continue;
    if (!nearLand(x, yAt(x), 28, 0)) continue;
    // Geçitlerin yanındaki kayalar yerinde kalır, genişlik değişmez
    const byGap = gaps.some(g => Math.abs(x - g.x) < g.flank + 40);
    list.push(byGap ? wall('cliff', x, yAt(x)) : jittered('cliff', x, yAt(x), 5, 6, 0.14));
  }
  gaps.forEach(g => {
    [-g.flank, g.flank].forEach(dx => list.push(wall('cliff', g.x + dx, yAt(g.x + dx))));
    if (g.kind) list.push(g.kind === 'water_block' ? wall(g.kind, g.x, yAt(g.x)) : obstacle(g.kind, g.x, yAt(g.x)));
  });
}

function mainIslandLayout() {
  const list = [];
  // Kuzey sınırı: granit gediği (mağara yolu), şelale ve doğudaki kaya göçüğü
  horizontalWall(list, northY, [
    { x: 640, flank: 38 },                       // mevcut Granit Kaya bu gedikte durur
    { x: 1788, flank: 44, kind: 'water_block' }, // derenin kaynağı geçilemez
    { x: 2250, flank: 42, kind: 'rockfall' }     // alternatif doğu geçidi
  ]);
  // Şelalenin iki yanı ve arkasındaki dik yamaç
  list.push(wall('cliff_big', 1730, 752), wall('cliff_big', 1848, 752), wall('cliff_big', 1788, 726));
  // Mağara yolundaki iki kaya sekisi
  horizontalWall(list, wallAY, [{ x: 628, flank: 40, kind: 'big_rock' }]);
  horizontalWall(list, wallBY, [{ x: 652, flank: 36, kind: 'fallen_log' }]);

  // Kamp ile orman arasında sık bitki duvarı
  const hedgeGaps = [{ y: 1218, flank: 36 }, { y: 1560, flank: 38, kind: 'fallen_log' }];
  for (let y = 806; y <= 2010; y += 27) {
    if (hedgeGaps.some(g => Math.abs(y - g.y) < g.flank)) continue;
    if (!nearLand(hedgeX(y), y, 0, 26)) continue;
    const byGap = hedgeGaps.some(g => Math.abs(y - g.y) < g.flank + 40);
    list.push(byGap ? wall('hedge', hedgeX(y), y) : jittered('hedge', hedgeX(y), y, 7, 4, 0.14));
  }
  hedgeGaps.forEach(g => {
    list.push(wall('hedge', hedgeX(g.y - g.flank), g.y - g.flank), wall('hedge', hedgeX(g.y + g.flank), g.y + g.flank));
    if (g.kind) list.push(obstacle(g.kind, hedgeX(g.y), g.y));
  });

  // Güney dere geçidi
  list.push(obstacle('ford_rock', riverCenterX(1650) - 40, 1650));

  const scattered = {
    pebble_pile: [[720, 1290], [870, 880], [590, 718], [705, 700], [600, 592], [690, 556], [570, 420], [716, 414], [1500, 1232], [2300, 1300]],
    branches: [[800, 902], [400, 1420], [668, 742], [622, 506], [694, 438], [1230, 1450], [1660, 1222], [2650, 1150]],
    bush_block: [[860, 1280], [360, 1012], [1002, 716], [902, 586], [1052, 1090], [1300, 1180], [1600, 950], [2200, 1200]],
    big_rock: [[782, 734], [520, 692], [560, 536], [742, 598], [1100, 1560], [1960, 1190]],
    fallen_log: [[1300, 722], [1250, 900], [1550, 1500], [2050, 950]],
    big_trunk: [[1500, 724], [1400, 1640]],
    rich_iron: [[980, 546], [1380, 558]]
  };
  Object.entries(scattered).forEach(([kind, spots]) => spots.forEach(([x, y]) => list.push(obstacle(kind, x, y))));
  return list;
}

const OTHER_LAYOUT = [
  null,
  [['big_rock', 800, 1100], ['big_rock', 1320, 1000], ['pebble_pile', 700, 1000], ['pebble_pile', 1100, 1230]],
  [['fallen_log', 700, 1150], ['fallen_log', 1420, 1100], ['bush_block', 950, 1000], ['branches', 1150, 1300]],
  [['big_rock', 700, 1150], ['big_rock', 1300, 950], ['pebble_pile', 1000, 1000], ['branches', 1180, 1200]]
];

function addLayout() {
  const main = worldEntities[0];
  if (main.some(e => e.fixed)) return; // düzen zaten kurulmuş
  const thorn = main.find(e => e.kind === 'thorn_barrier');
  if (thorn) { thorn.x = Math.round(hedgeX(1218)); thorn.y = 1218; } // dikenli geçit artık patikanın üstünde
  main.push(...mainIslandLayout());
  OTHER_LAYOUT.forEach((spots, island) => {
    if (spots) spots.forEach(([kind, x, y]) => worldEntities[island].push(obstacle(kind, x, y)));
  });
}

// Bölgelere özgü ayrıntılar (düzen sürümü 3)
function addRegionDetails() {
  const list = [];
  const put = (kind, spots) => spots.forEach(([x, y]) => list.push(obstacle(kind, x, y)));
  const fix = (kind, spots) => spots.forEach(([x, y]) => list.push(jittered(kind, x, y, 4, 3, 0.12)));
  const trees = spots => spots.forEach(([x, y]) => list.push({ kind: 'tree_wood', x, y, hp: 3 }));

  // Mağara önü: girişi çevreleyen doğal kayalar, kökler ve kırılabilir yığınlar
  fix('cliff', [[540, 392], [520, 428], [752, 390], [776, 428]]);
  put('tree_root', [[566, 436], [724, 440]]);
  put('rock_heap', [[790, 396], [482, 436]]);
  // Kuzey kayalıkları: iki dar geçit ve kaya kümeleri
  fix('cliff', [[900, 490], [900, 524], [1060, 592], [1060, 622]]);
  put('rock_heap', [[1180, 540], [1560, 590], [1900, 560], [420, 590]]);
  put('pebble_pile', [[1214, 566], [1592, 568], [452, 566]]);
  put('big_rock', [[1700, 530], [2100, 600]]);
  // Kaynak şelale ve dere kıyıları: sık bitki örtüsü, devrik gövdeler, kayalar
  put('bush_block', [[1722, 896], [1862, 918], [1712, 1336], [1884, 1520], [1730, 1780]]);
  put('fallen_log', [[1694, 972], [1878, 1352], [1874, 1700]]);
  put('rock_heap', [[1712, 1120], [1880, 1088]]);
  list.push({ kind: 'bridge_site', x: Math.round(riverCenterX(1430)), y: 1430 });
  // Orman: ağaç öbekleri, kökler ve çalılarla daralan patikalar
  trees([[1028, 866], [1078, 892], [1006, 920], [1190, 1520], [1244, 1552], [1330, 1580], [1566, 836], [1616, 866], [1010, 1720], [1062, 1748]]);
  fix('hedge', [[1120, 1468], [1150, 1470], [1180, 1472], [1210, 1470], [1396, 868], [1398, 898], [1400, 928]]);
  put('tree_root', [[1352, 1240], [1540, 1180]]);
  put('branches', [[1240, 1030], [1440, 1520], [1070, 1380]]);
  put('bush_block', [[1360, 900], [1160, 1590], [1620, 1500]]);

  // Karakterin veya bir yapının üstüne engel konmaz
  const p = state.player;
  worldEntities[0].push(...list.filter(e =>
    !(state.currentIsland === 0 && Math.hypot(e.x - p.x, e.y - p.y) < 44)
    && !worldBuildings[0].some(b => Math.hypot(e.x - b.x, e.y - b.y) < 44)));
}

const baseBuild = buildWorldData;
buildWorldData = function () { baseBuild(); addLayout(); addRegionDetails(); };

// Eski kayıt: eksik düzen eklenir, kapanan bölgede kalan oyuncu kampa alınır.
// Kayıt sürümü kontrol edildiği için temizlenen engeller yeniden eklenmez.
const baseLoad = loadGame;
loadGame = function () {
  let version = 3;
  try {
    const raw = localStorage.getItem('survivor_rpg_v11_save') || localStorage.getItem('survivor_rpg_v10_save');
    if (raw) version = JSON.parse(raw).layoutV || 1;
  } catch (e) {}
  const ok = baseLoad();
  if (ok && version < 3) {
    if (version < 2) {
      addLayout();
      const p = state.player;
      if (!state.inCave && state.currentIsland === 0 && (p.x > 915 || p.y < 825)) {
        p.x = 560; p.y = 1080;
        revealWorldFog(0, p.x, p.y, 310);
        setTimeout(() => showToast('🗺️ Ada yenilendi: yeni geçitler yüzünden kampa döndün.'), 600);
      }
    }
    addRegionDetails();
  }
  return ok;
};

const baseSprites = initSprites;
initSprites = function () { baseSprites(); buildObstacleSprites(); };

// =====================================================
// 4. ETKİLEŞİM
// =====================================================
const baseHandle = handleWorldEntity;
handleWorldEntity = function (ent, list, idx) {
  if (ent.kind === 'bridge_site') { buildSouthBridge(ent, list); return; }
  const def = OBSTACLES[ent.kind];
  if (!def) { baseHandle(ent, list, idx); return; }
  const tool = toolFor(def);
  if (!tool && !def.hand) { showToast(def.need); return; }
  const strong = tool && /^(iron|sledge)/.test(tool);
  ent.hp -= tool ? (strong ? 2 : 1) + upgradeLevel(tool) - 1 : 1;
  addFloatText(ent.x, ent.y - 24, def.shout, '#FDE047');
  if (ent.hp > 0) return;
  list.splice(list.indexOf(ent), 1);
  if (def.drops.wood) state.stats.woodGathered = (state.stats.woodGathered || 0) + def.drops.wood;
  if (ent.kind === 'ford_rock') state.fordOpen = true;
  Object.entries(def.drops).forEach(([item, qty]) => addItem(item, qty));
  addXP(def.xp);
  showToast(ent.kind === 'ford_rock' ? '🌊 Dere geçidi açıldı! Taşlardan karşıya geçebilirsin.' : `✅ ${def.name} temizlendi, geçiş açıldı.`);
  saveSoon();
};

function buildSouthBridge(ent, list) {
  if ((state.inv.bridge_kit || 0) < 1) { showToast("🌉 Buraya köprü kurmak için 'Ahşap Köprü Kiti' üret!"); return; }
  state.inv.bridge_kit--;
  state.southBridge = true;
  list.splice(list.indexOf(ent), 1);
  playSfx(480, 'triangle', 0.16);
  addXP(30);
  showToast('🌉 Güney köprüsü kuruldu!');
  updateHUD();
  saveGame();
}

const baseContext = updateContextBanner;
updateContextBanner = function () {
  baseContext();
  const p = state.player;
  let best = null, bestDist = 66;
  for (const e of worldEntities[state.currentIsland]) {
    if (e.fixed) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestDist) { bestDist = d; best = e; }
  }
  // En yakın nesne yeni engellerden biriyse onun ipucu gösterilir
  const def = best && (best.kind === 'bridge_site'
    ? { verb: 'Güney Köprüsünü Kur', tag: 'KÖPRÜ KİTİ', hand: (state.inv.bridge_kit || 0) > 0, tools: [] }
    : OBSTACLES[best.kind]);
  if (!def) return;
  const current = state.nearestTarget;
  if (current && Math.hypot(current.x - p.x, current.y - p.y) < bestDist) return;
  const missing = !def.hand && !toolFor(def);
  state.nearestTarget = { icon: '🪨', text: def.verb, btn: '', x: best.x, y: best.y };
  document.getElementById('interact-banner').style.display = 'flex';
  document.getElementById('interact-icon').textContent = missing ? '🔒' : '🔨';
  document.getElementById('interact-text').textContent = missing ? `${def.verb}: ${def.tag} gerekli` : def.verb;
};
})();
