/*
 * Keşif hikâyeleri: icerik.js'teki "hikayeler" tanımlarını oyunda yürütür.
 * Ana görevlerden (B1-G1…G8) bağımsızdır; onların sırasını ve kaydını değiştirmez.
 * İlerleme: state.stories[hikaye] = tamamlanan adım sayısı.
 * tekne.js'ten sonra, yapim.js'ten önce yüklenir.
 */
(function () {
'use strict';

// İşaret türleri: çarpışma yarıçapı, boyut ve piksel çizimi
const ISARETLER = {
  isaret_tasi: { r: 12, w: 28, h: 38, ciz(g, kutu) {
    kutu('#23272E', 5, 6, 18, 31); kutu('#8E99A4', 6, 7, 16, 29); kutu('#B8C1CA', 8, 8, 10, 4); kutu('#23272E', 9, 2, 10, 5); kutu('#8E99A4', 10, 3, 8, 4);
    [[12, 16], [10, 19], [14, 19], [12, 22], [12, 25]].forEach(([x, y]) => kutu('#FDE047', x, y, 3, 3));
    kutu('#5E8A3A', 3, 34, 22, 3);
  } },
  eski_kamp: { r: 16, w: 46, h: 36, ciz(g, kutu) {
    for (let i = 0; i < 18; i++) kutu(i % 5 === 0 ? '#8C7A57' : '#B9A375', 21 - i, 8 + i, 4 + i * 2, 1);
    kutu('#3F2A17', 20, 4, 3, 24); kutu('#1C130B', 18, 16, 8, 11);
    kutu('#6D4526', 2, 27, 12, 6); kutu('#C9935A', 3, 28, 10, 2);
    kutu('#4B525C', 32, 29, 11, 4); kutu('#F5E9D0', 34, 26, 6, 4);
  } },
  deniz_feneri: { r: 20, w: 42, h: 74, ciz(g, kutu) {
    kutu('#23272E', 6, 64, 30, 9); kutu('#6B737D', 7, 65, 28, 6);
    for (let y = 22; y < 65; y++) {
      const yari = 8 + Math.floor((y - 22) / 7);
      kutu('#2E2018', 21 - yari - 1, y, yari * 2 + 2, 1);
      kutu(Math.floor((y - 22) / 9) % 2 ? '#B4532F' : '#E7DCC5', 21 - yari, y, yari * 2, 1);
    }
    kutu('#1C130B', 18, 54, 6, 11);
    kutu('#2E2018', 9, 19, 24, 4); kutu('#334155', 13, 9, 16, 10); kutu('#64748B', 15, 11, 12, 7);
    kutu('#7C2D12', 11, 6, 20, 4); kutu('#7C2D12', 16, 2, 10, 4);
  } }
};
Object.entries(ISARETLER).forEach(([kind, d]) => { SOLID_RADIUS[kind] = d.r; });

const tumAdimlar = () => ICERIK.hikayeler.flatMap(h => h.adimlar.map((adim, sira) => ({ h, adim, sira, anahtar: `${h.id}:${sira}` })));
const ilerleme = h => state.stories[h.id] || 0;

function isaretleriEkle() {
  tumAdimlar().forEach(({ adim, anahtar }) => {
    const { ada, x, y, tur, ad } = adim.isaret, list = worldEntities[ada];
    if (!list.some(e => e.story === anahtar)) list.push({ kind: tur, x, y, story: anahtar, ad });
  });
}

function pencere(baslik, metin) {
  document.getElementById('chapter-title').textContent = `📜 ${baslik}`;
  document.getElementById('chapter-body').textContent = metin;
  document.getElementById('story-chapter-popup').style.display = 'block';
}

const esyaListesi = o => Object.entries(o).map(([k, q]) => `${q} ${ITEMS[k].name}`).join(', ');

function etkiles(ent) {
  const kayit = tumAdimlar().find(a => a.anahtar === ent.story);
  if (!kayit) return;
  const { h, adim, sira } = kayit, simdiki = ilerleme(h);
  if (sira < simdiki) { pencere(`${h.baslik} • ${adim.baslik}`, adim.metin); return; }
  if (sira > simdiki) { showToast(`🔍 Henüz anlam veremiyorsun. Önce: ${h.adimlar[simdiki].hedef}`); return; }
  if (adim.tur === 'teslim') {
    const eksik = Object.entries(adim.gerek).filter(([k, q]) => (state.inv[k] || 0) < q);
    if (eksik.length) { showToast(`🔒 Gerekli: ${esyaListesi(adim.gerek)}`); return; }
    Object.entries(adim.gerek).forEach(([k, q]) => { state.inv[k] -= q; });
  }
  state.stories[h.id] = sira + 1;
  Object.entries(adim.odul || {}).forEach(([k, q]) => addItem(k, q));
  addXP(adim.xp || 0);
  playSfx(580, 'sine', 0.16);
  const bitti = sira + 1 >= h.adimlar.length;
  showToast(`${bitti ? '🏁 Hikâye tamamlandı' : '✅ Keşif adımı'}: ${adim.baslik}${adim.odul ? ' • +' + esyaListesi(adim.odul) : ''}`);
  pencere(`${h.baslik} • ${adim.baslik}`, adim.metin + (bitti ? '' : ` — Sıradaki: ${h.adimlar[sira + 1].hedef}`));
  updateHUD();
  saveGame();
}

// =====================================================
// ÇİZİM
// =====================================================
const yananFenerler = () => tumAdimlar().filter(a => a.adim.isaret.tur === 'deniz_feneri' && ilerleme(a.h) > a.sira);
window.denizIsiklari = () => yananFenerler().map(a => a.adim.isaret.ada);

window.drawOverlay = function (g, isl, t) {
  // Sıradaki hikâye işaretinin üstünde küçük soru işareti
  ICERIK.hikayeler.forEach(h => {
    const a = h.adimlar[ilerleme(h)];
    if (!a || a.isaret.ada !== isl) return;
    const boy = ISARETLER[a.isaret.tur].h;
    g.font = '18px VT323, monospace'; g.textAlign = 'center';
    g.fillStyle = '#12100E'; g.fillText('?', a.isaret.x + 1, a.isaret.y - boy + 3 + Math.sin(t * 4) * 2);
    g.fillStyle = '#FDE047'; g.fillText('?', a.isaret.x, a.isaret.y - boy + 2 + Math.sin(t * 4) * 2);
    g.textAlign = 'left';
  });
  yananFenerler().filter(a => a.adim.isaret.ada === isl).forEach(a => {
    const x = a.adim.isaret.x, y = a.adim.isaret.y - 54, aci = t * 0.9;
    const isik = g.createRadialGradient(x, y, 3, x, y, 60);
    isik.addColorStop(0, 'rgba(254,240,138,0.85)'); isik.addColorStop(1, 'rgba(254,240,138,0)');
    g.fillStyle = isik; g.fillRect(x - 60, y - 60, 120, 120);
    g.fillStyle = 'rgba(254,240,138,0.22)';
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, 210, aci, aci + 0.3); g.closePath(); g.fill();
  });
};

// =====================================================
// OYUNLA BAĞLANTI
// =====================================================
const baseSprites = initSprites;
initSprites = function () {
  baseSprites();
  Object.entries(ISARETLER).forEach(([kind, d]) => {
    Sprites[kind] = makePx(d.w, d.h, g => d.ciz(g, (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }));
  });
};

const baseBuild = buildWorldData;
buildWorldData = function () { baseBuild(); isaretleriEkle(); };

const baseLoad = loadGame;
loadGame = function () {
  const ok = baseLoad();
  if (ok) isaretleriEkle(); // eski kayıtlara işaretler bir kez eklenir
  return ok;
};

const baseHandle = handleWorldEntity;
handleWorldEntity = function (ent, list, idx) {
  if (ent.story) { etkiles(ent); return; }
  baseHandle(ent, list, idx);
};

const baseContext = updateContextBanner;
updateContextBanner = function () {
  baseContext();
  const p = state.player;
  let en = null, mesafe = 66;
  for (const e of worldEntities[state.currentIsland]) {
    if (e.fixed) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < mesafe) { mesafe = d; en = e; }
  }
  if (!en || !en.story) return;
  state.nearestTarget = { icon: '🔍', text: '', btn: 'İNCELE', x: en.x, y: en.y };
  document.getElementById('interact-banner').style.display = 'flex';
  document.getElementById('interact-icon').textContent = '🔍';
  document.getElementById('interact-text').textContent = `[E / Dokun] İncele: ${en.ad}`;
  document.getElementById('main-btn-label').textContent = 'İNCELE';
};

const baseLog = renderQuestLog;
renderQuestLog = function (filter = questFilter) {
  if (filter !== 'story') { baseLog(filter); return; }
  questFilter = filter;
  const list = document.getElementById('quest-list');
  list.innerHTML = '';
  tumAdimlar().forEach(({ h, adim, sira }) => {
    const bitti = sira < ilerleme(h), aktif = sira === ilerleme(h), card = document.createElement('div');
    card.className = 'quest-card' + (bitti ? ' done' : '');
    const baslik = document.createElement('strong');
    baslik.textContent = `${bitti ? '✓' : aktif ? '➤' : '○'} ${h.baslik} • ${bitti || aktif ? adim.baslik : '???'}`;
    const govde = document.createElement('span');
    govde.textContent = bitti ? adim.metin : aktif ? `${adim.hedef} (${ISLANDS[adim.isaret.ada].shortName})` : 'Önceki adımı tamamla.';
    card.append(baslik, govde);
    list.appendChild(card);
  });
};

window.HIKAYE = { etkiles, ilerleme };
})();
