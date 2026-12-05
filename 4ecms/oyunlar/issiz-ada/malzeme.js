/*
 * Yeni malzemeler ve sağlam tarifler, yosun/kil toplama, toprak altı eşyaları (dedektör),
 * kalıntılar, zehirli gaz, yay-ok ve volkan. hikaye.js'ten sonra yüklenir.
 */
(function () {
'use strict';

// =====================================================
// 1. EŞYALAR VE TARİFLER
// Ağır işe giren aletler sarmaşıkla değil, sarmaşıktan örülen halatla bağlanır.
// =====================================================
Object.assign(ITEMS, {
  moss: { name: 'Yosun', cat: 'mat', desc: 'Nemli kayalardan toplanır. Bandaj, maske ve kaban dolgusu olur.' },
  rope: { name: 'Halat', cat: 'tool', desc: 'Örülmüş sarmaşık. Sağlam alet ve yapıların bağıdır.', reqs: { vine: 3 } },
  clay: { name: 'Kil', cat: 'mat', desc: 'Dere kıyılarından ve Mercan Koyu’ndan çıkarılır.' },
  charcoal: { name: 'Kömür', cat: 'mat', desc: 'Odun ateşte kömürleştirilir. Bir seferde 2 adet.', reqCampfire: true, yield: 2, reqs: { wood: 1 } },
  pot: { name: 'Çömlek', cat: 'build', desc: 'Kilden pişirilir; testi, güveç ve bomba yapımında kullanılır.', reqCampfire: true, reqs: { clay: 3, wood: 1 } },
  water_jug: { name: 'Su Testisi', cat: 'food', desc: 'Çömlek dolusu su: susuzluğu +70 giderir.', thirst: 70, reqs: { pot: 1 } },
  stew: { name: 'Çömlek Güveci', cat: 'food', desc: 'Açlığı +70 giderir ve 1 kalp yeniler.', hunger: 70, heal: 1, reqCampfire: true, reqs: { pot: 1, mushroom: 2, raw_meat: 1 } },
  ladder: { name: 'Merdiven', cat: 'build', desc: 'Mağaralardaki yarık ve çıkıntılara ulaşmanı sağlar. Kurulunca orada kalır.', reqs: { wood: 4, rope: 2 } },
  bow: { name: 'Yay', cat: 'tool', desc: 'Uzaktaki canlıyı vurur. Ok harcar.', reqs: { wood: 3, rope: 2 } },
  arrow: { name: 'Ok', cat: 'tool', desc: 'Yay için ok. Bir seferde 5 adet.', yield: 5, reqs: { stick: 2, stone: 1 } },
  bomb: { name: 'Çömlek Bombası', cat: 'tool', desc: 'Buz kapısını ve çatlak mağara duvarlarını patlatır.', reqCampfire: true, reqs: { pot: 1, sulfur: 3, charcoal: 2, rope: 1 } },
  moss_mask: { name: 'Yosun Maskesi', cat: 'tool', desc: 'Sülfür Adası’ndaki zehirli gazdan korur.', reqs: { moss: 4, rope: 1 } }
});
Object.assign(ITEMS.stone_axe, { reqs: { stick: 2, stone: 2, rope: 1 } });
Object.assign(ITEMS.stone_pick, { reqs: { stick: 2, stone: 3, rope: 1 } });
Object.assign(ITEMS.spear, { reqs: { wood: 2, stone: 2, rope: 1 } });
Object.assign(ITEMS.iron_axe, { reqs: { iron_ingot: 1, wood: 2, rope: 2 } });
Object.assign(ITEMS.sledge, { reqs: { iron_ingot: 1, wood: 3, rope: 2 } });
Object.assign(ITEMS.iron_pick, { reqs: { iron_ingot: 2, wood: 2, rope: 2 } });
Object.assign(ITEMS.shelter, { reqs: { wood: 4, rope: 2 } });
Object.assign(ITEMS.bridge_kit, { reqs: { wood: 6, rope: 3 } });
Object.assign(ITEMS.raft, { reqs: { wood: 8, rope: 4, iron_ingot: 1 } });
Object.assign(ITEMS.detector, { reqs: { iron_ingot: 2, sulfur: 2, obsidian: 1, rope: 1 } });
Object.assign(ITEMS.bandage, { reqs: { moss: 2, vine: 1 } });
Object.assign(ITEMS.winter_coat, { reqs: { raw_meat: 2, rope: 2, moss: 3 } });
PERMANENT.push('bow', 'moss_mask');
SOLID_RADIUS.volkan_taban = 92;

// Sandıklardan çıkan hikâye eşyaları telsiz tarifini kolaylaştırır
function etkileriUygula() {
  ITEMS.radio.reqs.titanium = state.found.anten ? 1 : 2;
  ITEMS.radio.reqs.quartz = state.found.frekans ? 1 : 2;
}

// =====================================================
// 2. PİKSEL ÇİZİMLER
// =====================================================
function ciz(ad, w, h, parcalar) {
  Sprites[ad] = makePx(w, h, g => parcalar.forEach(([c, x, y, pw, ph]) => { g.fillStyle = c; g.fillRect(x, y, pw, ph); }));
}
function sprites() {
  ciz('icon_moss', 16, 16, [['#2F6B2E', 3, 8, 10, 5], ['#4F923C', 4, 6, 8, 4], ['#9CCB5A', 6, 7, 3, 2], ['#9CCB5A', 10, 10, 2, 2]]);
  ciz('icon_rope', 16, 16, [['#6B4A22', 3, 4, 10, 9], ['#E8D5A7', 5, 6, 6, 5], ['#B58B4A', 3, 6, 10, 1], ['#B58B4A', 3, 9, 10, 1], ['#B58B4A', 11, 12, 4, 2], ['#E8D5A7', 6, 7, 4, 3]]);
  ciz('icon_clay', 16, 16, [['#8C3F1F', 3, 8, 10, 5], ['#C2653A', 4, 6, 8, 5], ['#E39A6B', 5, 7, 3, 2]]);
  ciz('icon_charcoal', 16, 16, [['#111111', 3, 7, 6, 6], ['#2B2B2B', 8, 5, 5, 6], ['#6B6B6B', 9, 6, 2, 1], ['#F97316', 5, 10, 1, 1]]);
  ciz('icon_pot', 16, 16, [['#7C2D12', 4, 6, 8, 8], ['#C2653A', 5, 7, 6, 6], ['#7C2D12', 5, 3, 6, 3], ['#E39A6B', 6, 8, 2, 4]]);
  ciz('icon_water_jug', 16, 16, [['#7C2D12', 4, 6, 8, 8], ['#C2653A', 5, 7, 6, 6], ['#7C2D12', 5, 3, 6, 3], ['#38BDF8', 6, 4, 4, 2], ['#38BDF8', 6, 9, 4, 3]]);
  ciz('icon_stew', 16, 16, [['#7C2D12', 3, 8, 10, 6], ['#C2653A', 4, 9, 8, 4], ['#B45309', 4, 7, 8, 2], ['#FEF08A', 6, 7, 2, 1], ['#E5E7EB', 6, 2, 1, 4], ['#E5E7EB', 9, 3, 1, 3]]);
  ciz('icon_ladder', 16, 16, [['#6D4526', 4, 2, 2, 13], ['#6D4526', 11, 2, 2, 13], ['#C9935A', 5, 4, 7, 2], ['#C9935A', 5, 8, 7, 2], ['#C9935A', 5, 12, 7, 2]]);
  ciz('icon_bow', 16, 16, [['#8D5A2B', 4, 2, 3, 2], ['#8D5A2B', 7, 3, 3, 3], ['#8D5A2B', 9, 6, 2, 5], ['#8D5A2B', 7, 10, 3, 3], ['#8D5A2B', 4, 12, 3, 2], ['#F5F5F4', 4, 4, 1, 8]]);
  ciz('icon_arrow', 16, 16, [['#8D6E63', 3, 11, 2, 2], ['#8D6E63', 5, 9, 2, 2], ['#8D6E63', 7, 7, 2, 2], ['#8D6E63', 9, 5, 2, 2], ['#CBD5E1', 11, 2, 3, 3], ['#DC2626', 2, 12, 2, 3]]);
  ciz('icon_bomb', 16, 16, [['#431407', 4, 6, 8, 8], ['#9A3412', 5, 7, 6, 6], ['#EAB308', 6, 9, 4, 2], ['#E8D5A7', 7, 3, 2, 3], ['#F97316', 9, 1, 3, 3]]);
  ciz('icon_moss_mask', 16, 16, [['#2F6B2E', 3, 6, 10, 7], ['#4F923C', 4, 7, 8, 5], ['#E8D5A7', 1, 6, 3, 1], ['#E8D5A7', 12, 6, 3, 1], ['#14331A', 6, 9, 4, 2]]);
  ciz('moss_patch', 26, 14, [['rgba(0,0,0,0.2)', 2, 11, 22, 2], ['#2F6B2E', 2, 6, 22, 6], ['#4F923C', 5, 3, 14, 7], ['#9CCB5A', 7, 4, 4, 3], ['#9CCB5A', 15, 6, 5, 2], ['#6B7280', 3, 10, 5, 3]]);
  ciz('clay_pit', 30, 16, [['#5B2E17', 2, 6, 26, 9], ['#C2653A', 4, 5, 22, 7], ['#E39A6B', 8, 6, 8, 3], ['#8C3F1F', 18, 8, 6, 3], ['#C2653A', 10, 2, 6, 4]]);
  ciz('mob_bear', 40, 28, [['rgba(0,0,0,0.22)', 3, 24, 34, 3], ['#94A3B8', 4, 8, 28, 15], ['#F1F5F9', 5, 6, 26, 14], ['#F1F5F9', 27, 4, 11, 11], ['#94A3B8', 28, 2, 3, 3], ['#94A3B8', 35, 2, 3, 3], ['#0F172A', 34, 7, 2, 2], ['#0F172A', 37, 10, 3, 3], ['#CBD5E1', 7, 20, 5, 6], ['#CBD5E1', 22, 20, 5, 6]]);
  ciz('yikik_cadir', 50, 32, [['rgba(0,0,0,0.25)', 3, 27, 44, 4], ['#7C6A48', 4, 18, 40, 10], ['#B9A375', 8, 12, 26, 12], ['#D6C497', 12, 14, 10, 6], ['#3F2A17', 30, 2, 3, 24], ['#3F2A17', 6, 25, 20, 2], ['#1C130B', 22, 20, 6, 8], ['#7C6A48', 36, 22, 12, 5]]);
  ciz('sonmus_ates', 30, 18, [['#4B525C', 2, 10, 6, 5], ['#68707A', 10, 13, 7, 4], ['#4B525C', 21, 10, 7, 5], ['#68707A', 12, 4, 6, 4], ['#1C1917', 8, 7, 14, 7], ['#3A2A20', 7, 9, 16, 3], ['#6B6660', 11, 8, 6, 2]]);
  ciz('eski_yazi', 28, 30, [['rgba(0,0,0,0.25)', 2, 26, 24, 3], ['#2E2018', 4, 4, 20, 23], ['#8C6B3F', 5, 5, 18, 21], ['#3F2A17', 8, 9, 12, 2], ['#3F2A17', 8, 14, 9, 2], ['#3F2A17', 8, 19, 11, 2], ['#C9935A', 5, 5, 18, 2]]);
  ciz('iskelet', 34, 22, [['rgba(0,0,0,0.25)', 2, 18, 30, 3], ['#8F8878', 4, 7, 10, 10], ['#E7E0CC', 5, 6, 9, 9], ['#16151B', 6, 9, 2, 3], ['#16151B', 10, 9, 2, 3], ['#E7E0CC', 15, 11, 14, 2], ['#E7E0CC', 17, 7, 2, 10], ['#E7E0CC', 21, 7, 2, 10], ['#E7E0CC', 25, 8, 2, 8], ['#8F8878', 27, 15, 6, 2]]);
  ciz('harabe', 56, 44, [['rgba(0,0,0,0.28)', 3, 39, 50, 4], ['#1F2430', 4, 16, 12, 25], ['#4B5263', 5, 17, 10, 23], ['#1F2430', 40, 6, 12, 35], ['#4B5263', 41, 7, 10, 33], ['#5C6479', 16, 28, 24, 12], ['#2B3040', 20, 33, 8, 7], ['#7C869C', 5, 17, 10, 3], ['#7C869C', 41, 7, 10, 3], ['#547A34', 6, 24, 5, 3], ['#547A34', 44, 20, 6, 3]]);
  ciz('magara_agzi', 62, 46, [['#2A2E34', 2, 14, 58, 30], ['#5A5F66', 6, 8, 50, 34], ['#7C838B', 12, 3, 36, 14], ['#A9B0B7', 18, 4, 14, 4], ['#1C1917', 17, 18, 28, 28], ['#000000', 22, 24, 18, 22], ['#5A5F66', 4, 32, 12, 12], ['#68707A', 46, 30, 13, 14]]);
  ciz('buz_girisi', 66, 52, [['#1D4E6E', 2, 14, 62, 36], ['#5B93B5', 6, 8, 54, 40], ['#BFE3F2', 12, 4, 40, 18], ['#8CC5E0', 16, 18, 34, 32], ['#E8F8FF', 20, 22, 6, 24], ['#E8F8FF', 36, 20, 4, 18], ['#4C84A6', 30, 24, 3, 26], ['#FFFFFF', 14, 6, 12, 4]]);
  ciz('kazi_izi', 26, 14, [['#5B3A1C', 3, 6, 20, 7], ['#8C6B3F', 6, 4, 14, 6], ['#C29B61', 9, 3, 7, 3], ['#CBD5E1', 12, 5, 3, 2]]);
  // Volkan: katman katman daralan dağ, lav izleri ve krater
  Sprites.volkan = makePx(250, 205, g => {
    const kutu = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    for (let y = 22; y < 205; y += 3) {
      const yari = 24 + (y - 22) * 0.55 + Math.sin(y * 0.7) * 5;
      kutu('#17121A', 125 - yari - 3, y, yari * 2 + 6, 3);
      kutu(y % 12 < 6 ? '#3A2E36' : '#44353C', 125 - yari, y, yari * 2, 3);
      kutu('#5A4650', 125 - yari, y, yari * 0.55, 3);
    }
    [[112, 24, 120], [134, 24, 90], [124, 24, 60]].forEach(([x, y0, boy], i) => {
      for (let y = y0; y < y0 + boy; y += 3) {
        const x2 = x + Math.sin(y / 13 + i * 2) * 9 + (i - 1) * (y - y0) * 0.35;
        kutu('#EA580C', x2, y, 6, 3); kutu('#FDE047', x2 + 2, y, 2, 3);
      }
    });
    kutu('#17121A', 98, 16, 54, 8); kutu('#F97316', 104, 18, 42, 5); kutu('#FDE047', 116, 19, 18, 3);
  });
}

// =====================================================
// 3. HARİTAYA YERLEŞTİRME
// =====================================================
const ekle = (i, e) => { if (!worldEntities[i].some(o => o.kid === e.kid)) worldEntities[i].push(e); };
function yerlestir() {
  ISLANDS.forEach((ada, i) => {
    (ada.kalinti || []).forEach(([tur, x, y, metin], n) => ekle(i, { kind: tur, x, y, metin, kid: `k${i}:${n}` }));
    (ada.gomulu || []).forEach(([x, y, drop, adet], n) => {
      const kid = `g${i}:${n}`;
      if (!state.found[kid]) ekle(i, { kind: 'gomulu', x, y, drop, adet, hp: 3, kid });
    });
    if (ada.volkan) {
      const [x, y] = ada.volkan;
      ekle(i, { kind: 'volkan_taban', x, y: y + 20, fixed: true, kid: `vt${i}` });
      ekle(i, { kind: 'volkan', x, y: y + 115, fixed: true, kid: `v${i}` });
    }
    const m = ada.magara;
    if (m && i > 0) {
      const [x, y, tur] = m.giris, kapali = tur === 'buz' && !state.opened.buz;
      const list = worldEntities[i], eski = list.findIndex(e => e.kid === `m${i}`);
      if (eski >= 0) list.splice(eski, 1);
      list.push({ kind: kapali ? 'buz_girisi' : 'magara_agzi', x, y, fixed: true, kid: `m${i}` });
    }
    // Aranan eşyalar toprağın altındadır: görünmez, hedef seçilmez
    worldEntities[i].forEach(e => { if (e.kind === 'gomulu') e.fixed = true; });
  });
}

// =====================================================
// 4. ETKİLEŞİM
// =====================================================
const TOPLA = { moss_patch: ['moss', 2, 'Yosun Topla', '🌿'], clay_pit: ['clay', 2, 'Kil Çıkar', '🟤'] };
const KALINTI = { yikik_cadir: 'Yıkık Çadır', sonmus_ates: 'Eski Kamp Ateşi', eski_yazi: 'Eski Yazı', iskelet: 'İskelet', harabe: 'Harabe' };
window.KALINTI_ADLARI = KALINTI;

function metinGoster(baslik, metin) {
  document.getElementById('chapter-title').textContent = `📜 ${baslik}`;
  document.getElementById('chapter-body').textContent = metin;
  document.getElementById('story-chapter-popup').style.display = 'block';
}
window.metinGoster = metinGoster;

const baseHandle = handleWorldEntity;
handleWorldEntity = function (ent, list, idx) {
  if (KALINTI[ent.kind]) { metinGoster(KALINTI[ent.kind], ent.metin); playSfx(360, 'triangle', 0.12); return; }
  const t = TOPLA[ent.kind];
  if (!t) { baseHandle(ent, list, idx); return; }
  list.splice(list.indexOf(ent), 1);
  DUNYA.bildir(ent, list);
  addItem(t[0], t[1]);
  addXP(8);
  addFloatText(ent.x, ent.y - 14, `+${t[1]} ${ITEMS[t[0]].name}`, '#86EFAC');
  if (window.SES) window.SES.play('collect');
  saveSoon();
};

const gomuluYakin = () => (state.inv.detector || 0) > 0
  ? worldEntities[state.currentIsland].find(e => e.kind === 'gomulu' && Math.hypot(e.x - state.player.x, e.y - state.player.y) < 46) : null;

function kaz(ent) {
  const list = worldEntities[state.currentIsland];
  if (!ownsPermanent('stone_pick') && !ownsPermanent('iron_pick')) { showToast('⛏️ Toprağı kazmak için Kazma gerekli!'); return; }
  ent.hp -= pickPower();
  addFloatText(ent.x, ent.y - 18, 'KAZILIYOR!', '#38BDF8');
  if (window.SES) window.SES.play('stone');
  if (ent.hp > 0) return;
  list.splice(list.indexOf(ent), 1);
  if (ent.kid) state.found[ent.kid] = true;
  const adet = ent.adet || 1;
  addItem(ent.drop, adet);
  addXP(ent.drop.startsWith('wreck_') ? 50 : 20);
  showToast(`📡 Toprak altından çıktı: ${adet > 1 ? adet + ' ' : ''}${ITEMS[ent.drop].name}`);
  checkQuests();
  saveGame();
}

// Yay: yakında yapılacak başka iş yokken menzildeki canlıya ok atar
const oklar = [];
function okAt() {
  const p = state.player, isl = state.currentIsland;
  if (!ownsPermanent('bow') || (state.inv.arrow || 0) < 1 || state.nearestTarget) return false;
  const mobs = worldMobs[isl];
  if (mobs.some(m => Math.hypot(m.x - p.x, m.y - p.y) < 58)) return false;
  const hedef = mobs.map(m => [Math.hypot(m.x - p.x, m.y - p.y), m]).filter(([d]) => d < 220).sort((a, b) => a[0] - b[0])[0];
  if (!hedef) return false;
  const m = hedef[1], guc = 18 + (upgradeLevel('bow') - 1) * 5;
  state.inv.arrow--;
  p.cooldown = p.cooldownMax; p.swingTimer = p.swingMax; p.dir = m.x < p.x ? -1 : 1;
  oklar.push({ x1: p.x, y1: p.y - 8, x2: m.x, y2: m.y, t: performance.now() });
  m.hp -= guc;
  addFloatText(m.x, m.y - 16, `-${guc}`, '#EF4444');
  playSfx(520, 'sawtooth', 0.06);
  if (m.hp <= 0) {
    mobs.splice(mobs.indexOf(m), 1);
    state.stats.enemiesDefeated = (state.stats.enemiesDefeated || 0) + 1;
    addItem(m.drop, m.dmg > 1 ? 3 : 1);
    addXP(m.dmg > 1 ? 40 : 15);
    showToast(`🏹 Av başarılı! ${ITEMS[m.drop].name} alındı.`);
  }
  updateHUD();
  return true;
}

const baseAction = performAction;
performAction = function () {
  if (!state.inCave && !state.atSea && state.player.cooldown <= 0) {
    const g = gomuluYakin();
    if (g) { state.player.cooldown = state.player.cooldownMax; state.player.swingTimer = state.player.swingMax; kaz(g); return; }
    if (okAt()) return;
  }
  baseAction();
};

function ipucu(simge, metin, btn, x, y) {
  state.nearestTarget = { icon: simge, text: metin, btn, x, y };
  document.getElementById('interact-banner').style.display = 'flex';
  document.getElementById('interact-icon').textContent = simge;
  document.getElementById('interact-text').textContent = metin;
  document.getElementById('main-btn-label').textContent = btn;
}
const baseContext = updateContextBanner;
updateContextBanner = function () {
  baseContext();
  const g = gomuluYakin();
  if (g) { ipucu('📡', 'Sinyal çok güçlü: Toprağı Kaz', 'KAZ', g.x, g.y); return; }
  const p = state.player;
  let en = null, mesafe = 66;
  for (const e of worldEntities[state.currentIsland]) {
    if (e.fixed) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < mesafe) { mesafe = d; en = e; }
  }
  if (!en) return;
  if (KALINTI[en.kind]) ipucu('🔍', `[E / Dokun] İncele: ${KALINTI[en.kind]}`, 'İNCELE', en.x, en.y);
  else if (TOPLA[en.kind]) ipucu(TOPLA[en.kind][3], `[E / Dokun] ${TOPLA[en.kind][2]}`, 'TOPLA', en.x, en.y);
};

// =====================================================
// 5. ZEHİRLİ GAZ
// =====================================================
const gazda = () => (ISLANDS[state.currentIsland].zehir || []).some(([x, y, r]) => Math.hypot(state.player.x - x, state.player.y - y) < r);
let gazSayaci = 0, gazUyarisi = false;
const baseUpdate = update;
update = function (dt) {
  baseUpdate(dt);
  if (!state.storyDone || state.inCave || state.atSea || state.inShelter) return;
  if (!gazda()) { gazSayaci = 0; gazUyarisi = false; return; }
  const maske = ownsPermanent('moss_mask');
  if (!gazUyarisi) {
    gazUyarisi = true;
    showToast(maske ? '😷 Zehirli gaz bölgesi: yosun maskesi seni koruyor.' : '☠️ Zehirli gaz! Uzaklaş ya da Yosun Maskesi üret.');
  }
  if (maske) return;
  gazSayaci += dt;
  if (gazSayaci >= 2.5) {
    gazSayaci = 0;
    state.hearts = Math.max(1, state.hearts - 1);
    addFloatText(state.player.x, state.player.y - 24, '☠️ -1 ❤️', '#A3E635');
    updateHUD();
  }
};

// =====================================================
// 6. ÇİZİM EKLERİ VE OYUNLA BAĞLANTI
// =====================================================
const baseOverlay = window.drawOverlay;
window.drawOverlay = function (g, i, t) {
  if (baseOverlay) baseOverlay(g, i, t);
  (ISLANDS[i].zehir || []).forEach(([x, y, r], z) => {
    if (Math.hypot(x - state.player.x, y - state.player.y) > r + 450) return;
    for (let k = 0; k < 16; k++) {
      const a = k * 2.4 + z, u = Math.sqrt((k + 0.5) / 16) * r * 0.85;
      const px = x + Math.cos(a) * u + Math.sin(t * 0.7 + k) * 14, py = y + Math.sin(a) * u * 0.8 + Math.cos(t * 0.5 + k) * 9;
      g.fillStyle = `rgba(170,220,40,${0.13 + Math.sin(t * 1.5 + k) * 0.05})`;
      g.beginPath(); g.ellipse(px, py, 34, 20, 0, 0, Math.PI * 2); g.fill();
    }
  });
  const v = ISLANDS[i].volkan;
  if (v) {
    for (let k = 0; k < 7; k++) {
      const u = (t * 0.12 + k / 7) % 1;
      g.fillStyle = `rgba(90,80,90,${0.5 * (1 - u)})`;
      g.beginPath(); g.arc(v[0] + Math.sin(k * 3 + t) * 12 + u * 40, v[1] - 75 - u * 150, 12 + u * 30, 0, Math.PI * 2); g.fill();
    }
  }
  const gm = gomuluYakin();
  if (gm) g.drawImage(Sprites.kazi_izi, gm.x - 13, gm.y - 6);
  const an = performance.now();
  for (let k = oklar.length - 1; k >= 0; k--) {
    const o = oklar[k], u = (an - o.t) / 180;
    if (u >= 1) { oklar.splice(k, 1); continue; }
    const x = o.x1 + (o.x2 - o.x1) * u, y = o.y1 + (o.y2 - o.y1) * u, a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1);
    g.strokeStyle = '#F5F5F4'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - Math.cos(a) * 10, y - Math.sin(a) * 10); g.lineTo(x, y); g.stroke();
  }
};

const baseSprites = initSprites;
initSprites = function () { baseSprites(); sprites(); };

const baseBuild = buildWorldData;
buildWorldData = function () { baseBuild(); yerlestir(); etkileriUygula(); };

const baseLoad = loadGame;
loadGame = function () {
  const ok = baseLoad();
  if (!ok) return ok;
  // Eski kayıtta açıkta duran enkaz parçaları toprağın altına alınır
  worldEntities.forEach(list => list.forEach(e => {
    if (e.kind === 'buried_wreck' || (e.kind === 'wreck_part' && String(e.drop).startsWith('wreck_'))) e.kind = 'gomulu';
  }));
  yerlestir();
  etkileriUygula();
  return ok;
};

window.MALZEME = { yerlestir, etkileriUygula, kaz, gomuluYakin, okAt, gazda };
})();
