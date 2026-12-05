/*
 * Her adanın mağarası, tohuma göre damarlar, gizli bölmeler (sürünme, merdiven, bomba),
 * tekrar okunabilen mağara yazıları ve sandıklar. malzeme.js'ten sonra yüklenir.
 *
 * Oyunun genel kodu caveGrid / caveNodes / caveBats / caveExplored üzerinden çalışır.
 * Bu diziler her zaman "etkin" mağarayı tutar; adaya girerken içerikleri değiştirilir.
 */
(function () {
'use strict';

const KAPI = { surun: 4, merdiven: 5, bomba: 3 };
const kopyaIzgara = g => g.map(r => r.slice());
const kopyaListe = l => l.map(o => ({ ...o }));

function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function karistir(liste, r) {
  for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [liste[i], liste[j]] = [liste[j], liste[i]]; }
  return liste;
}

// Mağara planı: solda tohuma göre labirent, sağda tek geçitli gizli oda
function uret(i) {
  const m = ISLANDS[i].magara, r = rastgele(m.tohum);
  const grid = Array.from({ length: CAVE_H }, () => Array(CAVE_W).fill(1));
  const yigin = [[1, 1]];
  grid[1][1] = 0;
  while (yigin.length) {
    const [x, y] = yigin[yigin.length - 1];
    const komsu = [[2, 0], [-2, 0], [0, 2], [0, -2]]
      .map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2])
      .filter(([nx, ny]) => nx >= 1 && nx <= 11 && ny >= 1 && ny <= 11 && grid[ny][nx] === 1);
    if (!komsu.length) { yigin.pop(); continue; }
    const [nx, ny, ax, ay] = komsu[Math.floor(r() * komsu.length)];
    grid[ay][ax] = 0; grid[ny][nx] = 0;
    yigin.push([nx, ny]);
  }
  // Birkaç ek açıklık: dolambaçlar ve küçük salonlar
  for (let y = 1; y <= 11; y++) for (let x = 1; x <= 11; x++) if (grid[y][x] === 1 && (x + y) % 2 === 1 && r() < 0.16) grid[y][x] = 0;
  grid[7][12] = 0;
  for (let y = 5; y <= 9; y++) for (let x = 14; x <= 16; x++) grid[y][x] = 0;
  grid[7][13] = KAPI[m.gizli];
  grid[1][1] = 2;

  const zemin = [];
  for (let y = 1; y <= 11; y++) for (let x = 1; x <= 11; x++) if (grid[y][x] === 0 && x + y > 4) zemin.push([x, y]);
  const cikmaz = ([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => grid[y + dy][x + dx] !== 1).length === 1;
  const sira = karistir(zemin.filter(cikmaz), r).concat(karistir(zemin.filter(c => !cikmaz(c)), r));
  const damar = (kind, gx, gy) => ({ gx, gy, kind, drop: makeResource(kind, 0, 0).drop, hp: 4 });
  const nodes = [];
  Object.entries(m.damarlar).forEach(([kind, adet]) => { for (let n = 0; n < adet && sira.length; n++) nodes.push(damar(kind, ...sira.shift())); });
  const ilk = Object.keys(m.damarlar)[0];
  nodes.push(damar(ilk, 16, 5), damar(ilk, 16, 9)); // gizli odadaki ek damarlar
  const yazilar = m.yazilar.map(([tur, metin]) => { const [gx, gy] = sira.shift(); return { gx, gy, tur, metin }; });
  const uzak = karistir(zemin.filter(([x, y]) => x + y >= 10), r).slice(0, m.canli);
  return {
    grid, nodes, yazilar, kapi: [13, 7], sandik: [15, 7],
    bats: uzak.map(([x, y]) => ({ px: (x + 0.5) * TILE, py: (y + 0.5) * TILE, hp: 22 })),
    explored: Array.from({ length: CAVE_H }, () => Array(CAVE_W).fill(false))
  };
}

// Ana adanın elle çizilmiş mağarası korunur; sağ alttaki odaya yalnızca sürünerek girilir
caveGrid[11][14] = KAPI.surun;
const anaBilgi = {
  yazilar: ISLANDS[0].magara.yazilar.map(([gx, gy, tur, metin]) => ({ gx, gy, tur, metin })),
  kapi: [14, 11], sandik: [15, 12]
};

let aktif = 0, depo = {};
const bilgi = i => (i === 0 ? anaBilgi : depo[i] || (depo[i] = uret(i)));
window.aktifMagara = () => aktif;

function kapiyiUygula() {
  const [x, y] = bilgi(aktif).kapi, tip = KAPI[ISLANDS[aktif].magara.gizli];
  caveGrid[y][x] = !state.opened[`c${aktif}`] ? tip : tip === 5 ? 6 : tip === 3 ? 0 : tip;
}

function sakla() {
  const hedef = aktif === 0 ? (depo[0] || (depo[0] = {})) : bilgi(aktif);
  hedef.grid = kopyaIzgara(caveGrid);
  hedef.nodes = caveNodes.slice();
  hedef.bats = caveBats.slice();
  hedef.explored = caveExplored.map(r => r.slice());
}
function degistir(i) {
  if (i !== aktif) {
    sakla();
    const d = i === 0 ? depo[0] : bilgi(i);
    d.grid.forEach((satir, y) => caveGrid[y].splice(0, CAVE_W, ...satir));
    caveNodes.splice(0, caveNodes.length, ...d.nodes);
    caveBats.splice(0, caveBats.length, ...d.bats);
    d.explored.forEach((satir, y) => { caveExplored[y] = satir.slice(); });
    aktif = i;
  }
  kapiyiUygula();
  if (window.magaraDegisti) window.magaraDegisti();
}

// Kayda yazılan mağara verisi: eski alanlar ana ada mağarası, "caves" diğerleri
window.magaraKaydi = function () {
  sakla();
  const caves = {};
  Object.keys(depo).filter(i => i !== '0').forEach(i => {
    const d = depo[i];
    caves[i] = { nodes: d.nodes, bats: d.bats, explored: d.explored };
  });
  const ana = depo[0];
  return { caveExplored: ana.explored, caveNodes: ana.nodes, caveBats: ana.bats, caves };
};

// =====================================================
// GİRİŞ, GİZLİ GEÇİT, YAZI VE SANDIK
// =====================================================
const girisYakin = () => {
  const [x, y] = ISLANDS[state.currentIsland].magara.giris;
  return Math.hypot(state.player.x - x, state.player.y - y) < 58;
};
const uzaklik = ([gx, gy]) => Math.hypot(state.cavePlayer.px - (gx + 0.5) * TILE, state.cavePlayer.py - (gy + 0.5) * TILE);

function gir() {
  const i = state.currentIsland, [x, y, tur] = ISLANDS[i].magara.giris;
  if (tur === 'buz' && !state.opened.buz) {
    if ((state.inv.bomb || 0) < 1) { showToast('🧊 Mağara ağzı kalın buzla kaplı. Çömlek Bombası gerekli!'); return; }
    state.inv.bomb--;
    state.opened.buz = true;
    const e = worldEntities[i].find(o => o.kid === `m${i}`);
    if (e) e.kind = 'magara_agzi';
    patlama(x, y - 12);
    showToast('💥 Buz kapısı parçalandı! Mağaraya girebilirsin.');
    saveGame();
    return;
  }
  if (i === 0 && !state.graniteBroken) { showToast('⛏️ Mağara girişi dev Granit Kaya ile kapalı! Sv.3 Demir Kazma gerekli.'); return; }
  degistir(i);
  state.inCave = true;
  state.caveVisited = true;
  state.crawling = false;
  state.cavePlayer.px = 1.5 * TILE;
  state.cavePlayer.py = 1.5 * TILE;
  revealCaveAround(1, 1);
  playSfx(320, 'sine', 0.15);
  showToast(`🕳️ ${ISLANDS[i].shortName} mağarasındasın. Gezdikçe harita açılır (🗺️).`);
}

function patlama(x, y) {
  playSfx(90, 'sawtooth', 0.5, 0.18);
  if (window.SES) window.SES.play('rockBreak');
  haptic(120);
  for (let n = 0; n < 8; n++) addFloatText(x + Math.cos(n) * 22, y + Math.sin(n) * 16, '💥', '#FDBA74');
}

// Yanındaki gizli geçit (açılmamışsa)
function kapiYakin() {
  const b = bilgi(aktif), [x, y] = b.kapi, t = caveGrid[y][x];
  return (t === 3 || t === 4 || t === 5) && uzaklik(b.kapi) < TILE * 1.2 ? t : 0;
}
const yaziYakin = () => bilgi(aktif).yazilar.find(y => uzaklik([y.gx, y.gy]) < TILE * 0.9);
const sandikYakin = () => !state.found[`s${aktif}`] && uzaklik(bilgi(aktif).sandik) < TILE * 1.1;

function kapiyiKullan(t) {
  const [x, y] = bilgi(aktif).kapi;
  if (t === 4) {
    state.crawling = !state.crawling;
    showToast(state.crawling ? '🐛 Yere yattın: dar geçitten sürünerek ilerle.' : 'Ayağa kalktın.');
    return;
  }
  const esya = t === 5 ? 'ladder' : 'bomb';
  if ((state.inv[esya] || 0) < 1) {
    showToast(t === 5 ? '🪜 Bu yarığı geçmek için Merdiven gerekli.' : '🧨 Çatlak duvarın ardından hava geliyor. Çömlek Bombası gerekli.');
    return;
  }
  state.inv[esya]--;
  state.opened[`c${aktif}`] = true;
  kapiyiUygula();
  if (t === 3) patlama((x + 0.5) * TILE, (y + 0.5) * TILE);
  else playSfx(420, 'triangle', 0.2);
  showToast(t === 5 ? '🪜 Merdiveni kurdun; geçit açık.' : '💥 Duvar patladı! Gizli bölme açıldı.');
  if (window.magaraDegisti) window.magaraDegisti();
  updateHUD();
  saveGame();
}

function sandigiAc() {
  const s = ISLANDS[aktif].magara.sandik;
  state.found[`s${aktif}`] = true;
  if (s.etki) state.found[s.etki] = true;
  Object.entries(s.odul).forEach(([k, q]) => addItem(k, q));
  MALZEME.etkileriUygula();
  addXP(60);
  metinGoster(s.ad, `${s.metin} (+${Object.entries(s.odul).map(([k, q]) => `${q} ${ITEMS[k].name}`).join(', ')})`);
  playSfx(760, 'triangle', 0.25);
  saveGame();
}

function yaraOk() {
  const cp = state.cavePlayer, p = state.player;
  if (!ownsPermanent('bow') || (state.inv.arrow || 0) < 1) return false;
  if (caveNodes.some(n => uzaklik([n.gx, n.gy]) < 52)) return false;
  const sirali = caveBats.map(b => [Math.hypot(b.px - cp.px, b.py - cp.py), b]).sort((a, b) => a[0] - b[0])[0];
  if (!sirali || sirali[0] < 48 || sirali[0] > 150) return false;
  const b = sirali[1];
  state.inv.arrow--;
  p.cooldown = p.cooldownMax; p.swingTimer = p.swingMax;
  b.hp -= 20;
  addFloatText(b.px, b.py - 12, 'OK!', '#FACC15');
  if (b.hp <= 0) { caveBats.splice(caveBats.indexOf(b), 1); addItem('raw_meat', 1); addXP(15); }
  return true;
}

const baseAction = performAction;
performAction = function () {
  if (state.atSea) { baseAction(); return; }
  const p = state.player;
  if (p.cooldown > 0) return;
  const harca = () => { p.cooldown = p.cooldownMax; p.swingTimer = p.swingMax; };
  if (!state.inCave) {
    if (girisYakin()) { if (holdTimer === null) { harca(); gir(); } return; }
    baseAction();
    return;
  }
  const t = kapiYakin(), y = yaziYakin();
  if (sandikYakin()) { harca(); sandigiAc(); return; }
  if (t) { if (holdTimer === null) { harca(); kapiyiKullan(t); } return; }
  if (y) { harca(); metinGoster(KALINTI_ADLARI[y.tur] || 'Mağaradaki İz', y.metin); return; }
  if (yaraOk()) return;
  baseAction();
};

function ipucu(simge, metin, btn) {
  document.getElementById('interact-banner').style.display = 'flex';
  setText('interact-icon', simge);
  setText('interact-text', metin);
  setText('main-btn-label', btn);
}
const baseContext = updateContextBanner;
updateContextBanner = function () {
  baseContext();
  if (!girisYakin()) return;
  const [x, y, tur] = ISLANDS[state.currentIsland].magara.giris;
  const buzlu = tur === 'buz' && !state.opened.buz;
  state.nearestTarget = { icon: '🕳️', text: '', btn: 'GİR', x, y };
  ipucu(buzlu ? '🧊' : '🕳️', buzlu ? 'Buzla Kaplı Giriş: Bombayla Aç' : '[E / Dokun] Mağaraya Gir', buzlu ? 'PATLAT' : 'GİR');
};

let okunan = null;
const baseUpdate = update;
update = function (dt) {
  baseUpdate(dt);
  if (!state.storyDone || !state.inCave) { okunan = null; return; }
  if (state.crawling && uzaklik(bilgi(aktif).kapi) > TILE * 1.25) { state.crawling = false; showToast('Dar geçidi aştın; ayağa kalktın.'); }
  // Bir yazıya her yeniden yaklaşışta metin tekrar gösterilir
  const y = yaziYakin();
  if (y && y !== okunan) metinGoster(KALINTI_ADLARI[y.tur] || 'Mağaradaki İz', y.metin);
  okunan = y || null;
  if (!state.bannerTick) return;
  const t = kapiYakin();
  if (sandikYakin()) ipucu('📦', `[E / Dokun] ${ISLANDS[aktif].magara.sandik.ad}: Aç`, 'AÇ');
  else if (t === 4) ipucu('🐛', state.crawling ? 'Sürünüyorsun: ilerle' : '[E / Dokun] Dar Geçit: Sürün', 'SÜRÜN');
  else if (t === 5) ipucu('🪜', '[E / Dokun] Yarık: Merdiven Kur', 'KUR');
  else if (t === 3) ipucu('🧨', '[E / Dokun] Çatlak Duvar: Patlat', 'PATLAT');
  else if (y) ipucu('🔍', '[E / Dokun] Tekrar Oku', 'OKU');
};

// =====================================================
// ÇİZİM
// =====================================================
const baseDraw = drawPlayer;
drawPlayer = function (c, x, y, ...kalan) {
  if (!(state.inCave && state.crawling)) { baseDraw(c, x, y, ...kalan); return; }
  c.save();
  c.translate(x, y + 7); c.scale(1.2, 0.52); c.translate(-x, -(y + 7));
  baseDraw(c, x, y, ...kalan);
  c.restore();
};

const baseEffects = window.drawEffects;
window.drawEffects = function (g, magarada) {
  if (magarada) {
    const b = bilgi(aktif), gorundu = (x, y) => caveExplored[y] && caveExplored[y][x];
    const kutu = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const [kx, ky] = b.kapi, t = caveGrid[ky][kx], px = kx * TILE, py = ky * TILE;
    if (gorundu(kx, ky)) {
      if (t === 3) { for (let n = 0; n < 7; n++) kutu('#0A0C12', px + 18 + (n % 3) * 4, py + 8 + n * 4, 3, 6); kutu('#F59E0B', px + 6, py + 6, 3, 3); }
      if (t === 4) { kutu('#4B5568', px, py, TILE, 26); kutu('#05070C', px + 3, py + 26, TILE - 6, 12); }
      if (t === 5) { kutu('#05070C', px + 4, py + 10, TILE - 8, 24); kutu('#FDE047', px + 20, py + 3, 4, 8); }
      if (t === 6) { kutu('#6D4526', px + 10, py + 4, 4, 36); kutu('#6D4526', px + 30, py + 4, 4, 36); for (let n = 0; n < 5; n++) kutu('#C9935A', px + 12, py + 8 + n * 7, 20, 3); }
    }
    if (aktif !== 0) b.yazilar.forEach(y => { if (gorundu(y.gx, y.gy) && Sprites[y.tur]) g.drawImage(Sprites[y.tur], y.gx * TILE + 9, y.gy * TILE + 11, 26, 24); });
    const [sx, sy] = b.sandik;
    if (!state.found[`s${aktif}`] && gorundu(sx, sy)) {
      const x = sx * TILE + 10, y = sy * TILE + 14;
      kutu('#3F2A17', x, y, 24, 18); kutu('#8C5F36', x + 2, y + 2, 20, 6); kutu('#8C5F36', x + 2, y + 10, 20, 6); kutu('#FDE047', x + 10, y + 7, 4, 6);
    }
  }
  if (baseEffects) baseEffects(g, magarada);
};

// =====================================================
// KAYIT
// =====================================================
function sifirla() {
  degistir(0);
  depo = { 0: depo[0] };
}
const baseLoad = loadGame;
loadGame = function () {
  sifirla();
  const ok = baseLoad();
  if (!ok) return ok;
  try {
    const d = JSON.parse(localStorage.getItem('survivor_rpg_v11_save') || localStorage.getItem('survivor_rpg_v10_save'));
    Object.entries(d.caves || {}).forEach(([i, k]) => {
      if (!ISLANDS[i] || Number(i) === 0 || !k) return;
      const m = bilgi(Number(i));
      if (Array.isArray(k.nodes)) m.nodes = k.nodes;
      if (Array.isArray(k.bats)) m.bats = k.bats;
      if (Array.isArray(k.explored) && k.explored.length === CAVE_H) m.explored = k.explored;
    });
  } catch (e) { console.error('Mağara kaydı okunamadı:', e); }
  degistir(state.inCave ? state.currentIsland : 0);
  return ok;
};

window.MAGARA = { uret, degistir, sifirla, gir, bilgi };
})();
