/*
 * Sıralı ana görevler ve her birine bağlı alt görevler; ayrıntılı ada ve mağara haritası.
 * magara.js'ten sonra, yapim.js'ten önce yüklenir.
 */
(function () {
'use strict';

// =====================================================
// 1. ALT GÖREVLER
// Bir alt görev, bağlı olduğu ana görev sırası gelince açılır. Kayıtta SIDE_QUESTS kimlikleri tutulur.
// =====================================================
const var_ = (s, k, n = 1) => (s.inv[k] || 0) >= n;
const ALT = [
  [0, 'lif', 'Lif Topla', '3 sarmaşık topla.', s => var_(s, 'vine', 3) || var_(s, 'rope') || var_(s, 'stone_axe'), 'stick', 2],
  [0, 'ilk_halat', 'İlk Halat', 'Atölyede sarmaşıktan 1 halat ör.', s => var_(s, 'rope') || var_(s, 'stone_axe'), 'vine', 2],
  [1, 'kazma', 'Taşa Karşı', 'Taş Kazma üret.', s => var_(s, 'stone_pick') || var_(s, 'iron_pick'), 'stone', 3],
  [2, 'yosun', 'Yara Sargısı', '2 yosun topla.', s => var_(s, 'moss', 2) || var_(s, 'bandage'), 'bandage', 1],
  [3, 'kil', 'Dere Kili', 'Dere kıyısından 3 kil çıkar.', s => var_(s, 'clay', 3) || var_(s, 'pot'), 'wood', 2],
  [4, 'ocak', 'Ateşin Ustası', 'Taş Ocak kur.', s => s.built.furnace, 'charcoal', 2],
  [4, 'comlek', 'Çömlekçi', 'Kamp ateşinde 1 çömlek pişir.', s => var_(s, 'pot') || var_(s, 'water_jug') || var_(s, 'bomb'), 'water_flask', 2],
  [4, 'magara', 'Yeraltına İniş', 'Bir mağaraya gir.', s => s.caveVisited, 'torch_fuel', 2],
  [5, 'yay', 'Uzaktan Av', 'Yay üret.', s => var_(s, 'bow'), 'arrow', 10],
  [5, 'maske', 'Sarı Buhara Hazırlık', 'Sülfür Adası için Yosun Maskesi üret.', s => var_(s, 'moss_mask'), 'rope', 2],
  [6, 'dedektor', 'Toprağı Dinle', 'Metal Dedektörü üret.', s => var_(s, 'detector'), 'bandage', 2],
  [6, 'bomba', 'Barut Ustası', 'Çömlek Bombası hazırla.', s => var_(s, 'bomb') || s.opened.buz, 'charcoal', 2],
  [6, 'buz', 'Buzun Kapısı', 'Buzul Resifi’ndeki mağara ağzını patlat.', s => s.opened.buz, 'cooked_meat', 3],
  [6, 'gizli', 'Gizli Bölmeler', 'Bir mağaranın gizli sandığını bul.', s => Object.keys(s.found).some(k => /^s\d/.test(k)), 'iron_ingot', 2],
  [7, 'izotop', 'Yeşil Işık', 'Buz mağarasından Radyant İzotop çıkar.', s => var_(s, 'uranium') || s.victory, 'cooked_meat', 2],
  [7, 'titan', 'Dağın Metali', 'Volkan mağarasından Titanyum çıkar.', s => var_(s, 'titanium') || s.victory, 'bandage', 2]
];
// Önceden var olan dört yan görev de ana görev sırasına bağlanır
const ESKI_SIRA = { shore_supplies: 1, forest_stock: 2, wildlife: 2, island_scout: 5 };
SIDE_QUESTS.forEach(q => { q.ana = ESKI_SIRA[q.id] || 0; const kosul = q.check; q.check = s => s.questIdx >= q.ana && kosul(s); });
ALT.forEach(([ana, id, title, detail, kosul, item, qty]) => {
  SIDE_QUESTS.push({ id, ana, title, detail, check: s => s.questIdx >= ana && !!kosul(s), reward: { item, qty } });
});

const baseQuests = checkQuests;
checkQuests = function () {
  const once = state.questIdx;
  baseQuests();
  if (state.questIdx > once) {
    const yeni = QUESTS[state.questIdx];
    if (yeni) setTimeout(() => showToast(`📌 Yeni görev: ${yeni.code}`), 900);
    checkSideQuests();
  }
};

function kart(liste, baslik, metin, durum, ic) {
  const c = document.createElement('div');
  c.className = 'quest-card' + (durum === 'bitti' ? ' done' : '');
  if (ic) c.style.marginLeft = '22px';
  const b = document.createElement('strong');
  b.textContent = `${durum === 'bitti' ? '✓' : durum === 'aktif' ? '➤' : '○'} ${baslik}`;
  const m = document.createElement('span');
  m.textContent = metin;
  c.append(b, m);
  liste.appendChild(c);
}
const altKartlari = (liste, ana) => SIDE_QUESTS.filter(q => q.ana === ana).forEach(q => kart(liste, `Alt görev • ${q.title}`,
  `${q.detail} Ödül: ${q.reward.qty} ${ITEMS[q.reward.item].name}.`, state.sideQuestDone[q.id] ? 'bitti' : 'aktif', true));

const baseLog = renderQuestLog;
renderQuestLog = function (filter = questFilter) {
  if (filter === 'story') { baseLog(filter); return; }
  questFilter = filter;
  const liste = document.getElementById('quest-list');
  liste.innerHTML = '';
  if (filter === 'main') {
    // Güncel görev en üstte; bitenler altında, sonrakiler gizli
    const son = Math.min(state.questIdx, QUESTS.length - 1);
    for (let i = son; i >= 0; i--) {
      const q = QUESTS[i], bitti = i < state.questIdx;
      kart(liste, q.code, bitti ? `${q.detail} ${q.storyReveal}` : q.detail, bitti ? 'bitti' : 'aktif');
      altKartlari(liste, i);
    }
    if (state.questIdx < QUESTS.length - 1) kart(liste, 'Sıradaki görev: ???', 'Bu görev tamamlanınca açılır.', 'kapali');
  } else {
    SIDE_QUESTS.filter(q => q.ana <= state.questIdx).forEach(q => kart(liste, `B1-G${q.ana + 1} • ${q.title}`,
      `${q.detail} Ödül: ${q.reward.qty} ${ITEMS[q.reward.item].name}.`, state.sideQuestDone[q.id] ? 'bitti' : 'aktif'));
  }
};

let sayac = 0;
const baseUpdate = update;
update = function (dt) {
  baseUpdate(dt);
  if (!state.storyDone) return;
  sayac += dt;
  if (sayac < 1.5) return;
  sayac = 0;
  checkSideQuests();
};

// =====================================================
// 2. HARİTA
// =====================================================
const CEVHER = {
  rock_stone: ['#CBD5E1', 'Taş'], rock_copper: ['#F97316', 'Bakır'], rock_iron: ['#F8FAFC', 'Demir'], rock_sulfur: ['#FACC15', 'Sülfür'],
  rock_obsidian: ['#A855F7', 'Obsidyen'], rock_titanium: ['#38BDF8', 'Titanyum'], rock_quartz: ['#E0F2FE', 'Kuvars'], rock_uranium: ['#22C55E', 'İzotop']
};
const NESNE = {
  tree_wood: ['#14532D', 'ağaç'], tree_vine: ['#34D399', 'sarmaşık'], berry_bush: ['#EF4444', 'böğürtlen'], mushroom_world: ['#FB923C', 'mantar'],
  moss_patch: ['#A3E635', 'yosun'], clay_pit: ['#C2410C', 'kil']
};
const SIMGE = {
  yikik_cadir: '⛺', sonmus_ates: '🪵', eski_yazi: '📜', iskelet: '💀', harabe: '🏛️', isaret_tasi: '🗿', eski_kamp: '🏕️', deniz_feneri: '🗼',
  thorn_barrier: '🔒', granite_blocker: '🔒', rockfall: '🔒', ford_rock: '🔒', broken_bridge: '🌉', bridge_site: '🌉', wreck_part: '⚙️'
};
const nokta = (g, renk, x, y, r) => { g.fillStyle = '#0B1220'; g.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2); g.fillStyle = renk; g.fillRect(x - r, y - r, r * 2, r * 2); };
function yazi(g, metin, x, y, boy = 13, renk = '#F8FAFC') {
  g.font = `${boy}px VT323, monospace`; g.textAlign = 'center';
  g.fillStyle = '#0B1220'; g.fillText(metin, x + 1, y + 1);
  g.fillStyle = renk; g.fillText(metin, x, y);
  g.textAlign = 'left';
}
function aciklama(satirlar) {
  const kutu = document.getElementById('map-caption');
  kutu.innerHTML = '';
  satirlar.forEach(parcalar => {
    const d = document.createElement('div');
    parcalar.forEach(([metin, renk]) => {
      const s = document.createElement('span');
      s.style.marginRight = '12px'; s.style.whiteSpace = 'nowrap';
      if (renk) { const k = document.createElement('i'); k.style.cssText = `display:inline-block;width:10px;height:10px;border:1px solid #0B1220;margin-right:4px;background:${renk}`; s.appendChild(k); }
      s.appendChild(document.createTextNode(metin));
      d.appendChild(s);
    });
    kutu.appendChild(d);
  });
}

function adaHaritasi(g, W, H) {
  const i = state.currentIsland, ada = ISLANDS[i], sx = W / WORLD_W, sy = H / WORLD_H;
  const X = x => x * sx, Y = y => y * sy;
  const acik = (x, y) => { const r = islandFog[i][Math.floor(y / FOG_CELL)]; return !!(r && r[Math.floor(x / FOG_CELL)]); };
  const sekil = () => { g.beginPath(); ISLAND_SHAPES[i].forEach(([x, y], n) => (n ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); };
  g.fillStyle = ada.water; g.fillRect(0, 0, W, H);
  sekil(); g.fillStyle = ada.sand; g.fill(); g.strokeStyle = '#E0F2FE'; g.lineWidth = 2; g.stroke();
  g.save(); sekil(); g.clip();
  g.fillStyle = ada.grass; g.globalAlpha = 0.85;
  g.translate(W * 0.04, H * 0.045); g.scale(0.92, 0.91); sekil(); g.fill();
  g.restore(); g.globalAlpha = 1;
  g.strokeStyle = '#C89D54'; g.lineWidth = 3; g.setLineDash([6, 4]);
  (ada.yollar || []).forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); });
  g.setLineDash([]);
  if (i === 0) {
    g.strokeStyle = '#38BDF8'; g.lineWidth = 8; g.beginPath();
    for (let y = 790; y < 2000; y += 20) { if (y === 790) g.moveTo(X(riverCenterX(y)), Y(y)); else g.lineTo(X(riverCenterX(y)), Y(y)); }
    g.stroke();
  }
  g.fillStyle = 'rgba(8,16,30,0.66)';
  for (let r = 0; r < FOG_ROWS; r++) for (let c = 0; c < FOG_COLS; c++) if (!islandFog[i][r][c]) g.fillRect(X(c * FOG_CELL), Y(r * FOG_CELL), X(FOG_CELL) + 0.6, Y(FOG_CELL) + 0.6);
  (ada.zehir || []).forEach(([x, y, r]) => { g.fillStyle = 'rgba(163,230,53,0.4)'; g.beginPath(); g.ellipse(X(x), Y(y), X(r), Y(r), 0, 0, Math.PI * 2); g.fill(); yazi(g, '☠ GAZ', X(x), Y(y) + 4, 12, '#ECFCCB'); });

  // Keşfedilen yerlerdeki her şey
  const sayim = {};
  worldEntities[i].forEach(e => {
    if (e.story === undefined && !acik(e.x, e.y)) return;
    const x = X(e.x), y = Y(e.y);
    if (e.kind === 'gomulu') { if (state.found.harita) yazi(g, '✖', x, y + 5, 18, '#FDE047'); return; }
    if (CEVHER[e.kind]) { nokta(g, CEVHER[e.kind][0], x, y, 3); sayim[e.kind] = (sayim[e.kind] || 0) + 1; }
    else if (NESNE[e.kind]) { nokta(g, NESNE[e.kind][0], x, y, e.kind === 'tree_wood' ? 3 : 2); sayim[e.kind] = (sayim[e.kind] || 0) + 1; }
    else if (e.kind === 'pickup') nokta(g, '#D6AC6C', x, y, 1);
    else if (SIMGE[e.kind] && (!e.story || acik(e.x, e.y))) yazi(g, SIMGE[e.kind], x, y + 4, 12);
    else if (e.kume || e.fixed && ['cliff', 'cliff_big', 'hedge'].includes(e.kind)) { g.fillStyle = e.kind === 'hedge' || e.kind === 'bush_block' || e.kind === 'branches' ? '#1F4A25' : '#6B7280'; g.fillRect(x - 2, y - 2, 4, 4); }
  });
  worldBuildings[i].forEach(b => yazi(g, b.type === 'campfire' ? '🔥' : b.type === 'furnace' ? '♨' : '🏠', X(b.x), Y(b.y) + 5, 14));
  (ada.bolgeler || []).forEach(b => yazi(g, b.ad.toUpperCase(), X((b.alan[0] + b.alan[2]) / 2), Y(b.alan[1]) + 12, 12, '#FEF08A'));
  if (ada.volkan) { yazi(g, '🌋', X(ada.volkan[0]), Y(ada.volkan[1]) + 8, 26); yazi(g, 'VOLKAN', X(ada.volkan[0]), Y(ada.volkan[1]) - 18, 12); }
  const [mx, my, tur] = ada.magara.giris;
  nokta(g, tur === 'buz' && !state.opened.buz ? '#BAE6FD' : '#111827', X(mx), Y(my), 6);
  yazi(g, tur === 'buz' && !state.opened.buz ? 'BUZLU MAĞARA' : 'MAĞARA', X(mx), Y(my) - 10, 13, '#FFFFFF');
  yazi(g, '⚓ İSKELE', X(ada.iskele.x), Y(ada.iskele.y) - 6, 13, '#86EFAC');
  if (i === 0) yazi(g, '💧 KAYNAK', X(1788), Y(790) - 4, 12, '#BAE6FD');
  const px = X(state.player.x), py = Y(state.player.y);
  g.fillStyle = '#0B1220'; g.beginPath(); g.arc(px, py, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FDE047'; g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill();
  yazi(g, 'SEN', px, py + 20, 12, '#FDE047');

  const liste = Object.entries(sayim).map(([k, n]) => { const [renk, ad] = CEVHER[k] || NESNE[k]; return [`${ad}: ${n}`, renk]; });
  aciklama([[[`${ada.name} • Keşif %${getExploredPercent(i)}`]], liste.length ? liste : [['Keşfettikçe kaynaklar haritada belirir.']],
    [['⚓ iskele'], ['⚫ mağara'], ['💀 📜 ⛺ kalıntılar'], ['🔒 geçit'], ...(state.found.harita ? [['✖ gömülü eşya']] : [])]]);
}

function magaraHaritasi(g, W, H) {
  const k = Math.floor(Math.min(W / CAVE_W, H / CAVE_H)), ox = Math.floor((W - k * CAVE_W) / 2), oy = Math.floor((H - k * CAVE_H) / 2);
  const gorundu = (x, y) => !!(caveExplored[y] && caveExplored[y][x]);
  const orta = (x, y) => [ox + (x + 0.5) * k, oy + (y + 0.5) * k];
  g.fillStyle = '#05070C'; g.fillRect(0, 0, W, H);
  let acilan = 0;
  const cevher = new Set();
  for (let y = 0; y < CAVE_H; y++) {
    for (let x = 0; x < CAVE_W; x++) {
      if (!gorundu(x, y)) continue;
      const t = caveGrid[y][x];
      if (t !== 1) acilan++;
      g.fillStyle = t === 1 ? '#475569' : '#1E3A5F';
      g.fillRect(ox + x * k, oy + y * k, k - 1, k - 1);
      const [cx, cy] = orta(x, y);
      if (t === 2) yazi(g, 'ÇIKIŞ', cx, cy + 4, 13, '#FDE047');
      if (t === 3) yazi(g, '🧨', cx, cy + 5, 15);
      if (t === 4) yazi(g, '🐛', cx, cy + 5, 15);
      if (t === 5 || t === 6) yazi(g, '🪜', cx, cy + 5, 15);
    }
  }
  caveNodes.forEach(n => { if (gorundu(n.gx, n.gy) && CEVHER[n.kind]) { nokta(g, CEVHER[n.kind][0], ...orta(n.gx, n.gy), 5); cevher.add(n.kind); } });
  const b = MAGARA.bilgi(aktifMagara());
  b.yazilar.forEach(y => { if (gorundu(y.gx, y.gy)) yazi(g, '📜', ...orta(y.gx, y.gy), 15); });
  if (!state.found[`s${aktifMagara()}`] && gorundu(...b.sandik)) yazi(g, '📦', ...orta(...b.sandik), 16);
  const px = ox + state.cavePlayer.px / TILE * k, py = oy + state.cavePlayer.py / TILE * k;
  g.fillStyle = '#FDE047'; g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill();
  aciklama([[[`${ISLANDS[state.currentIsland].shortName} mağarası • Gezilen alan: ${acilan} karo • Sarı işaret sensin`]],
    [...cevher].map(kind => [CEVHER[kind][1], CEVHER[kind][0]]).concat([['📜 yazı'], ['📦 sandık'], ['🐛 🪜 🧨 gizli geçit']])]);
}

const baseMap = renderWorldMap;
renderWorldMap = function () {
  const c = document.getElementById('world-map-canvas');
  if (!c) return;
  const baslik = document.querySelector('#map-modal .p-modal-head span');
  baslik.textContent = state.atSea ? '🗺️ DENİZ HARİTASI' : state.inCave ? '🕳️ MAĞARA HARİTASI' : '🗺️ ADA HARİTASI';
  if (state.atSea) { baseMap(); return; }
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  if (state.inCave) magaraHaritasi(g, c.width, c.height); else adaHaritasi(g, c.width, c.height);
};

window.GOREV = { ALT };
})();
