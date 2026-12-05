/*
 * Tekne yolculuğu: iskeleden binilir, açık denizde oyuncu yön verir, hedef adanın
 * iskelesinden karaya çıkılır. Ada konumları ve hızlar icerik.js'tedir.
 * arayuz.js'ten sonra, yapim.js'ten önce yüklenir.
 */
(function () {
'use strict';

const D = ICERIK.deniz, S = D.olcek;
const YANASMA = 58;     // iskeleye bu kadar yaklaşınca karaya çıkılabilir (deniz pikseli)
const ISKELE_YAKIN = 68; // karada tekneye binme uzaklığı

// Ada koordinatı -> deniz koordinatı
const orta = ISLAND_SHAPES.map(s => {
  const xs = s.map(p => p[0]), ys = s.map(p => p[1]);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
});
const denizde = (i, x, y) => ({ x: ISLANDS[i].deniz.x + (x - orta[i].x) * S, y: ISLANDS[i].deniz.y + (y - orta[i].y) * S });
const kiyilar = ISLAND_SHAPES.map((s, i) => s.map(([x, y]) => { const p = denizde(i, x, y); return [p.x, p.y]; }));

// Noktaya "pay" kadar yakında kara varsa adanın numarası, yoksa -1
function karada(x, y, pay = 0) {
  return kiyilar.findIndex(k => [[0, 0], [pay, 0], [-pay, 0], [0, pay], [0, -pay], [pay * 0.7, pay * 0.7], [-pay * 0.7, -pay * 0.7], [pay * 0.7, -pay * 0.7], [-pay * 0.7, pay * 0.7]]
    .some(([dx, dy]) => pointInPolygon(x + dx, y + dy, k)));
}
// İskelenin açık denizdeki ucu
const yanasmalar = ISLANDS.map((ada, i) => {
  const p = denizde(i, ada.iskele.x, ada.iskele.y), [ux, uy] = ada.iskele.yon;
  let d = 0;
  while (d < 200 && karada(p.x + ux * d, p.y + uy * d, 18) >= 0) d += 3;
  return { x: p.x + ux * (d + 12), y: p.y + uy * (d + 12), kok: p };
});

function kilitli(i) {
  const k = ISLANDS[i].kilit;
  return !!k && (state.stories[k.hikaye] || 0) < k.adim;
}
const uzak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const yakinYanasma = () => yanasmalar.findIndex(y => uzak(state.boat, y) < YANASMA);
const metre = d => `${Math.round(d / 4) * 5} m`;

const iskelede = () => !state.inCave && !state.atSea && uzak(state.player, ISLANDS[state.currentIsland].iskele) < ISKELE_YAKIN;
let sonGecis = -1e9, sonUyari = -1e9;
const gecisBekle = () => performance.now() - sonGecis < 1200; // basılı tutunca hemen geri inilmesin

function tekneyeBin() {
  if (state.atSea || state.inCave || gecisBekle()) return false;
  const i = state.currentIsland;
  // Ana ada dışında kalan oyuncu her durumda dönebilir
  if (i === 0 && !state.hasRaft) { showToast('⛵ Diğer adalara geçmek için Atölyeden Keşif Teknesi üretmelisin!'); return false; }
  state.hasRaft = true;
  const y = yanasmalar[i], [ux, uy] = ISLANDS[i].iskele.yon;
  state.atSea = true;
  state.boat = { x: y.x, y: y.y, aci: Math.atan2(uy, ux), hiz: 0 };
  if (state.navTarget === i) state.navTarget = null;
  sonGecis = performance.now();
  stopHold(); setSprint(false);
  iz.length = 0;
  document.getElementById('weather-alert-banner').style.display = 'none';
  playSfx(420, 'sine', 0.22);
  showToast('⛵ Denizdesin! Joystick veya yön tuşlarıyla tekneye yön ver; ⚓ iskeleden karaya çık.');
  saveGame();
  return true;
}

function karayaCik(i) {
  if (!state.atSea || gecisBekle()) return false;
  if (kilitli(i)) { showToast(`🔒 ${ISLANDS[i].kilit.metin}`); return false; }
  if (state.boat.hiz > 110) { showToast('⚓ Yanaşmak için yavaşla.'); return false; }
  const dock = ISLANDS[i].iskele, p = state.player;
  state.atSea = false;
  state.currentIsland = i;
  state.boat.hiz = 0;
  let x = dock.x, y = dock.y;
  // İskeleye yapı kurulmuşsa en yakın boş noktaya inilir
  for (let r = 0; r <= 120 && !DUNYA.bosMu(i, x, y); r += 10) {
    for (let a = 0; a < 8; a++) {
      x = dock.x + Math.cos(a * Math.PI / 4) * (r + 10); y = dock.y + Math.sin(a * Math.PI / 4) * (r + 10);
      if (DUNYA.bosMu(i, x, y)) break;
    }
  }
  p.x = x; p.y = y; p.dir = dock.yon[0] > 0 ? -1 : 1; p.walkFrame = 0;
  state.visitedIslands.add(i);
  if (state.navTarget === i) state.navTarget = null;
  revealWorldFog(i, p.x, p.y, 235);
  sonGecis = performance.now();
  stopHold(); setSprint(false);
  playSfx(520, 'sine', 0.2);
  showToast(`⛵ ${ISLANDS[i].shortName} kıyısına ayak bastın!`);
  checkSideQuests();
  checkQuests();
  updateHUD();
  saveGame();
  return true;
}

// =====================================================
// HAREKET
// =====================================================
const iz = [];
const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

function tekneyiSur(dt) {
  const b = state.boat;
  let mx = joyVec.x, my = joyVec.y;
  if (keys['a'] || keys['arrowleft']) mx -= 1;
  if (keys['d'] || keys['arrowright']) mx += 1;
  if (keys['w'] || keys['arrowup']) my -= 1;
  if (keys['s'] || keys['arrowdown']) my += 1;
  if (document.querySelector('.modal-mask.open')) { mx = 0; my = 0; }
  const guc = Math.min(1, Math.hypot(mx, my));
  const azami = state.sprinting ? D.hizliHiz : D.azamiHiz;
  if (guc > 0.12) {
    let fark = Math.atan2(my, mx) - b.aci;
    fark = Math.atan2(Math.sin(fark), Math.cos(fark));
    b.aci += sinirla(fark, -D.donus * dt, D.donus * dt);
    // Burun hedefe döndükçe hızlanır; ters yöne dönerken yavaşlar
    b.hiz += D.ivme * (state.sprinting ? 1.5 : 1) * guc * Math.max(0, Math.cos(fark)) * dt;
    b.hiz -= b.hiz * (Math.cos(fark) < 0 ? 1.6 : 0.35) * dt;
  } else b.hiz -= b.hiz * 1.1 * dt;
  b.hiz = sinirla(b.hiz, 0, azami);

  const nx = b.x + Math.cos(b.aci) * b.hiz * dt, ny = b.y + Math.sin(b.aci) * b.hiz * dt;
  const serbest = (x, y) => karada(x, y, 11) < 0 || karada(b.x, b.y, 11) >= 0 && karada(x, y, 0) < 0;
  if (serbest(nx, ny)) { b.x = nx; b.y = ny; }
  else if (serbest(nx, b.y)) { b.x = nx; b.hiz *= 0.92; }
  else if (serbest(b.x, ny)) { b.y = ny; b.hiz *= 0.92; }
  else b.hiz = 0;

  const cx = sinirla(b.x, 40, D.w - 40), cy = sinirla(b.y, 40, D.h - 40);
  if (cx !== b.x || cy !== b.y) {
    b.x = cx; b.y = cy; b.hiz *= 0.6;
    if (performance.now() - sonUyari > 4000) { sonUyari = performance.now(); showToast('🌊 Açık denizin akıntısı seni geri çeviriyor.'); }
  }
  if (b.hiz > 18) iz.push({ x: b.x - Math.cos(b.aci) * 16, y: b.y - Math.sin(b.aci) * 16, omur: 1 });
  for (let i = iz.length - 1; i >= 0; i--) { iz[i].omur -= dt * 0.9; if (iz[i].omur <= 0) iz.splice(i, 1); }
  if (iz.length > 70) iz.splice(0, iz.length - 70);
}

function denizBilgisi() {
  const b = state.boat, i = yakinYanasma();
  let simge = '🧭', metin = 'Bir ada seç (⛵ ADALAR) veya iskele (⚓) ara';
  if (i >= 0) {
    simge = kilitli(i) ? '🔒' : '⚓';
    metin = kilitli(i) ? ISLANDS[i].kilit.metin : `[E / Dokun] Karaya Çık: ${ISLANDS[i].name}`;
  } else {
    const yakin = karada(b.x, b.y, 34);
    if (yakin >= 0) { simge = '⚓'; metin = `Yanaşmak için ${ISLANDS[yakin].shortName} iskelesine (⚓) git`; }
    else if (state.navTarget !== null) metin = `Rota: ${ISLANDS[state.navTarget].name} • ${metre(uzak(b, yanasmalar[state.navTarget]))}`;
  }
  state.nearestTarget = null;
  document.getElementById('interact-banner').style.display = 'flex';
  setText('interact-icon', simge);
  setText('interact-text', metin);
  setText('zone-banner', '▲ Açık Deniz');
}

// =====================================================
// ÇİZİM
// =====================================================
function yol(g, noktalar, buzul = 1, c) {
  g.beginPath();
  noktalar.forEach(([x, y], i) => {
    const px = c ? c.x + (x - c.x) * buzul : x, py = c ? c.y + (y - c.y) * buzul : y;
    if (i) g.lineTo(px, py); else g.moveTo(px, py);
  });
  g.closePath();
}
function yazi(g, metin, x, y, renk = '#FEF08A', boy = 14) {
  g.font = `${boy}px VT323, monospace`;
  g.textAlign = 'center';
  g.fillStyle = '#0B1220';
  g.fillText(metin, x + 1, y + 1);
  g.fillStyle = renk;
  g.fillText(metin, x, y);
  g.textAlign = 'left';
}
function adaCiz(g, i, t) {
  const ada = ISLANDS[i], c = ada.deniz, kapali = kilitli(i);
  g.lineJoin = 'round';
  yol(g, kiyilar[i]); g.strokeStyle = `rgba(220,245,255,${0.45 + Math.sin(t * 2 + i) * 0.2})`; g.lineWidth = 9; g.stroke();
  yol(g, kiyilar[i]); g.fillStyle = ada.sand; g.fill();
  yol(g, kiyilar[i], 0.86, c); g.fillStyle = ada.grass; g.fill();
  yol(g, kiyilar[i], 0.52, c); g.fillStyle = 'rgba(0,0,0,0.14)'; g.fill();
  if (kapali) { yol(g, kiyilar[i]); g.fillStyle = 'rgba(9,18,32,0.72)'; g.fill(); }
  yazi(g, kapali ? '??? BİLİNMEYEN ADA' : ada.shortName, c.x, c.y, kapali ? '#CBD5E1' : '#FEF08A', 17);
  // İskele ve çapa işareti
  const y = yanasmalar[i];
  g.strokeStyle = '#6D431F'; g.lineWidth = 6; g.beginPath(); g.moveTo(y.kok.x, y.kok.y); g.lineTo(y.x - ada.iskele.yon[0] * 10, y.y - ada.iskele.yon[1] * 10); g.stroke();
  g.strokeStyle = kapali ? '#94A3B8' : '#86EFAC'; g.lineWidth = 2; g.beginPath();
  g.arc(y.x, y.y, 22 + Math.sin(t * 3 + i) * 3, 0, Math.PI * 2); g.stroke();
  yazi(g, kapali ? '🔒' : '⚓', y.x, y.y - 27, '#E2E8F0', 14);
}
function tekneCiz(g, x, y, aci, t) {
  g.save();
  g.translate(x, y + Math.sin(t * 3) * 1.2);
  g.rotate(aci);
  const govde = [[20, 0], [10, -9], [-14, -8], [-18, 0], [-14, 8], [10, 9]];
  g.fillStyle = 'rgba(0,0,0,0.25)'; yol(g, govde.map(([a, b]) => [a, b + 4])); g.fill();
  yol(g, govde); g.fillStyle = '#8A5A2B'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#2E1B10'; g.stroke();
  g.fillStyle = '#B77A3C'; [-8, -1, 6].forEach(a => g.fillRect(a, -6, 3, 12));
  // Kazazede
  g.fillStyle = '#E2E8F0'; g.fillRect(-11, -4, 7, 8);
  g.fillStyle = '#FDBA74'; g.fillRect(-10, -3, 5, 6);
  g.fillStyle = '#DC2626'; g.fillRect(-10, -3, 2, 6);
  // Yelken
  g.fillStyle = '#F5E9D0'; g.beginPath(); g.moveTo(4, -15); g.quadraticCurveTo(14, 0, 4, 15); g.lineTo(2, 0); g.closePath(); g.fill();
  g.fillStyle = '#4A2D18'; g.fillRect(1, -2, 4, 4);
  g.restore();
}

function denizCiz() {
  const W = canvas.width, H = canvas.height, b = state.boat, t = performance.now() / 1000;
  const Z = state.zoom * 0.7;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#155E8A';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(Math.round(W / 2 - b.x * Z), Math.round(H / 2 - b.y * Z));
  ctx.scale(Z, Z);
  const sol = b.x - W / 2 / Z - 40, sag = b.x + W / 2 / Z + 40, ust = b.y - H / 2 / Z - 40, alt = b.y + H / 2 / Z + 40;
  // Dalgalar
  for (let gy = Math.floor(ust / 46); gy * 46 < alt; gy++) {
    for (let gx = Math.floor(sol / 62); gx * 62 < sag; gx++) {
      const k = Math.sin(gx * 12.9 + gy * 78.2) * 43758.5453, r = k - Math.floor(k);
      ctx.fillStyle = r > 0.5 ? 'rgba(186,230,253,0.28)' : 'rgba(3,30,55,0.28)';
      ctx.fillRect(gx * 62 + r * 40 + Math.sin(t * 1.3 + gy) * 6, gy * 46 + r * 26, 9 + r * 9, 2);
    }
  }
  ctx.strokeStyle = 'rgba(186,230,253,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([14, 12]);
  ctx.strokeRect(24, 24, D.w - 48, D.h - 48); ctx.setLineDash([]);
  ISLANDS.forEach((ada, i) => {
    if (Math.abs(ada.deniz.x - b.x) < W / Z / 2 + 300 && Math.abs(ada.deniz.y - b.y) < H / Z / 2 + 220) adaCiz(ctx, i, t);
  });
  // Yanan fener ışığı denizden görülür
  ((window.denizIsiklari && window.denizIsiklari()) || []).forEach(i => {
    const c = ISLANDS[i].deniz, a = t * 0.9;
    ctx.fillStyle = 'rgba(254,240,138,0.18)';
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.arc(c.x, c.y, 360, a, a + 0.35); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.arc(c.x, c.y, 7, 0, Math.PI * 2); ctx.fill();
  });
  iz.forEach(p => {
    ctx.fillStyle = `rgba(230,248,255,${p.omur * 0.6})`;
    const g = 3 + (1 - p.omur) * 9;
    ctx.fillRect(p.x - g / 2, p.y - g / 2, g, 2); ctx.fillRect(p.x - g / 2, p.y + g / 2, g, 2);
  });
  tekneCiz(ctx, b.x, b.y, b.aci, t);
  // Rota oku
  if (state.navTarget !== null) {
    const h = yanasmalar[state.navTarget], d = uzak(b, h);
    if (d > 90) {
      const a = Math.atan2(h.y - b.y, h.x - b.x);
      ctx.save(); ctx.translate(b.x + Math.cos(a) * 48, b.y + Math.sin(a) * 48); ctx.rotate(a);
      ctx.fillStyle = '#FACC15'; ctx.strokeStyle = '#1C1917'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
      yazi(ctx, metre(d), b.x + Math.cos(a) * 74, b.y + Math.sin(a) * 74 + 4);
    }
  }
  ctx.restore();

  const saat = state.timeMinutes;
  if (saat >= 20 * 60 || saat < 5 * 60 + 30) { ctx.fillStyle = 'rgba(6,14,40,0.42)'; ctx.fillRect(0, 0, W, H); }
  const hava = state.weatherState;
  if (hava !== 'clear') {
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.strokeStyle = 'rgba(186,230,253,0.5)'; ctx.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      const x = (i * 97 + t * (hava === 'snow' ? 24 : 120)) % W, y = (i * 53 + t * (hava === 'snow' ? 60 : 520)) % H;
      if (hava === 'snow') ctx.fillRect(x, y, 3, 3);
      else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 11); ctx.stroke(); }
    }
  }
  miniDeniz();
}
window.denizCiz = denizCiz;

function miniDeniz() {
  const g = miniCtx, sx = 72 / D.w, sy = 72 / D.h;
  g.fillStyle = '#0C4A6E'; g.fillRect(0, 0, 72, 72);
  ISLANDS.forEach((ada, i) => {
    g.save(); g.scale(sx, sy); yol(g, kiyilar[i]); g.fillStyle = kilitli(i) ? '#475569' : ada.grass; g.fill(); g.restore();
  });
  if (state.navTarget !== null) {
    const h = yanasmalar[state.navTarget];
    g.strokeStyle = '#FACC15'; g.lineWidth = 1.5; g.strokeRect(h.x * sx - 3, h.y * sy - 3, 6, 6);
  }
  g.fillStyle = '#EF4444'; g.fillRect(state.boat.x * sx - 2, state.boat.y * sy - 2, 4, 4);
}

// Karadaki iskele ve bağlı tekne (grafik.js dünya koordinatında çağırır)
window.drawDock = function (g, i, t) {
  const { x, y, yon: [ux, uy] } = ISLANDS[i].iskele;
  let boy = 20;
  while (boy < 400 && onIslandLand(i, x + ux * boy, y + uy * boy)) boy += 6;
  const uc = { x: x + ux * (boy + 70), y: y + uy * (boy + 70) };
  if (i !== 0) { // ana adanın iskelesini grafik.js çizer
    for (let d = -16; d < boy + 60; d += 9) {
      g.fillStyle = (d / 9) % 2 < 1 ? '#9A6A38' : '#87592E';
      g.fillRect(x + ux * d - 4, y + uy * d - 16, ux ? 8 : 32, ux ? 31 : 8);
      g.fillStyle = '#C9935A'; g.fillRect(x + ux * d - 4, y + uy * d - 16, ux ? 8 : 32, 2);
    }
    yazi(g, 'İSKELE', x, y - 24, '#FEF08A', 12);
  }
  if (state.hasRaft || i !== 0) tekneCiz(g, uc.x, uc.y + (ux ? 26 : 0), Math.atan2(uy, ux), t);
};

// =====================================================
// DENİZ HARİTASI PENCERESİ VE ADA HARİTASI
// =====================================================
window.openTravelModal = function () {
  const wrap = document.getElementById('island-cards-wrap');
  wrap.innerHTML = '';
  ISLANDS.forEach((ada, i) => {
    const burada = !state.atSea && state.currentIsland === i, kapali = kilitli(i), hedef = state.navTarget === i;
    const card = document.createElement('div');
    card.style.cssText = `background:#F5E9D0; border:3px solid ${hedef || burada ? '#D97706' : '#5C4033'}; border-radius:8px; padding:8px; display:flex; flex-direction:column; justify-content:space-between; gap:6px; text-align:center;`;
    const ust = document.createElement('div');
    const baslik = document.createElement('div');
    baslik.style.cssText = "font-family:'Press Start 2P',monospace; font-size:8px; color:#9A3412; margin-bottom:5px;";
    baslik.textContent = kapali ? '??? BİLİNMEYEN' : ada.shortName;
    const metin = document.createElement('div');
    metin.style.fontSize = '15px';
    metin.textContent = kapali ? ada.kilit.metin : `${ada.desc} (${state.visitedIslands.has(i) ? 'keşfedildi' : 'keşfedilmedi'})`;
    ust.append(baslik, metin);
    const dugme = document.createElement('button');
    dugme.className = 'p-btn' + (burada || kapali ? '' : ' green');
    dugme.dataset.ada = i;
    dugme.disabled = burada || kapali;
    dugme.textContent = burada ? 'BURADASIN' : kapali ? '🔒 KİLİTLİ' : hedef ? 'ROTAYI SİL' : 'ROTA ÇİZ 🧭';
    dugme.addEventListener('click', () => {
      state.navTarget = hedef ? null : i;
      document.getElementById('travel-modal').classList.remove('open');
      showToast(hedef ? '🧭 Rota silindi.' : state.atSea ? `🧭 Rota: ${ada.name}. Sarı oku izle.` : `🧭 Rota: ${ada.name}. İskeleden tekneye bin.`);
      saveGame();
    });
    card.append(ust, dugme);
    wrap.appendChild(card);
  });
  document.getElementById('travel-modal').classList.add('open');
};
document.getElementById('btn-travel').addEventListener('click', () => openTravelModal());

function denizHaritasi(g, x, y, w, h) {
  g.save();
  g.translate(x, y); g.scale(w / D.w, h / D.h);
  g.fillStyle = '#155E8A'; g.fillRect(0, 0, D.w, D.h);
  ISLANDS.forEach((ada, i) => {
    yol(g, kiyilar[i]); g.fillStyle = kilitli(i) ? '#475569' : ada.sand; g.fill();
    yol(g, kiyilar[i], 0.82, ada.deniz); g.fillStyle = kilitli(i) ? '#334155' : ada.grass; g.fill();
    yazi(g, kilitli(i) ? '???' : ada.shortName, ada.deniz.x, ada.deniz.y + 10, state.navTarget === i ? '#FACC15' : '#F8FAFC', w > 400 ? 62 : 110);
  });
  const ben = state.atSea ? state.boat : ISLANDS[state.currentIsland].deniz;
  g.fillStyle = '#EF4444'; g.beginPath(); g.arc(ben.x, ben.y - (state.atSea ? 0 : 70), w > 400 ? 26 : 44, 0, Math.PI * 2); g.fill();
  g.restore();
}

renderWorldMap = function () {
  const c = document.getElementById('world-map-canvas');
  if (!c) return;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const yazisi = document.getElementById('map-caption');
  if (state.atSea) {
    denizHaritasi(g, 0, 0, c.width, c.height);
    yazisi.textContent = 'Deniz haritası • Kırmızı işaret teknen.';
    return;
  }
  const i = state.currentIsland, ada = ISLANDS[i], shape = ISLAND_SHAPES[i];
  g.fillStyle = ada.water; g.fillRect(0, 0, c.width, c.height);
  g.save();
  g.scale(c.width / WORLD_W, c.height / WORLD_H);
  yol(g, shape); g.fillStyle = ada.sand; g.fill(); g.lineWidth = 18; g.strokeStyle = '#A87945'; g.stroke();
  g.globalAlpha = 0.85; g.fillStyle = ada.grass; g.fill(); g.globalAlpha = 1;
  if (i === 0) {
    g.strokeStyle = '#34BDF2'; g.lineWidth = 34; g.beginPath();
    for (let y = 800; y < 2000; y += 20) { if (y === 800) g.moveTo(riverCenterX(y), y); else g.lineTo(riverCenterX(y), y); }
    g.stroke();
  }
  g.fillStyle = 'rgba(8,20,32,.62)';
  for (let r = 0; r < FOG_ROWS; r++) for (let col = 0; col < FOG_COLS; col++) if (!islandFog[i][r][col]) g.fillRect(col * FOG_CELL, r * FOG_CELL, FOG_CELL, FOG_CELL);
  yazi(g, '⚓', ada.iskele.x, ada.iskele.y, '#86EFAC', 90);
  g.fillStyle = '#FDE047'; g.beginPath(); g.arc(state.player.x, state.player.y, 32, 0, Math.PI * 2); g.fill();
  g.restore();
  denizHaritasi(g, c.width - 196, c.height - 140, 190, 134);
  g.strokeStyle = '#F5E9D0'; g.lineWidth = 2; g.strokeRect(c.width - 196, c.height - 140, 190, 134);
  yazisi.textContent = `${ada.name} • Keşif: %${getExploredPercent(i)} • Sarı işaret sensin, ⚓ iskele. Sağ altta deniz haritası.`;
};

// =====================================================
// OYUNLA BAĞLANTI
// =====================================================
const baseAction = performAction;
performAction = function () {
  const basiliTekrar = holdTimer !== null; // düğme basılı tutulurken binme/inme yinelenmez
  if (state.atSea) {
    const i = yakinYanasma();
    if (i >= 0 && !basiliTekrar) karayaCik(i);
    return;
  }
  if (iskelede()) {
    if (basiliTekrar) return;
    if (state.player.cooldown > 0) return;
    state.player.cooldown = state.player.cooldownMax;
    tekneyeBin();
    return;
  }
  baseAction();
};

const baseContext = updateContextBanner;
updateContextBanner = function () {
  baseContext();
  if (!iskelede()) return;
  const i = state.currentIsland, dock = ISLANDS[i].iskele, hazir = state.hasRaft || i !== 0;
  state.nearestTarget = { icon: '⛵', text: '', btn: 'BİN', x: dock.x, y: dock.y };
  document.getElementById('interact-banner').style.display = 'flex';
  document.getElementById('interact-icon').textContent = hazir ? '⛵' : '🔒';
  document.getElementById('interact-text').textContent = hazir ? '[E / Dokun] Tekneye Bin' : 'İskele (Keşif Teknesi gerekli)';
  document.getElementById('main-btn-label').textContent = hazir ? 'BİN' : 'KULLAN';
};

let hudSayaci = 0;
const baseUpdate = update;
update = function (dt) {
  if (!state.atSea) { baseUpdate(dt); return; }
  if (!state.storyDone) return;
  tickWorldClock(dt);
  const p = state.player;
  if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
  setCooldownBar(p.cooldown / p.cooldownMax);
  state.floatingTexts.length = 0;
  tekneyiSur(dt);
  denizBilgisi();
  hudSayaci -= dt;
  if (hudSayaci <= 0) {
    hudSayaci = 1;
    document.getElementById('island-progress-text').textContent = `Görev ${state.questIdx}/${QUESTS.length} • Denizde`;
  }
};

// Denizdeyken yapı ve tuzak kurulamaz
document.addEventListener('click', e => {
  if (!state.atSea || !e.target.closest || !e.target.closest('#btn-do-craft')) return;
  const it = ITEMS[selKey];
  if (!it || !(it.isBuilding || it.isTrap)) return;
  e.stopPropagation();
  showToast('🌊 Denizde yapı veya tuzak kurulamaz; önce karaya çık.');
}, true);

const baseLoad = loadGame;
loadGame = function () {
  const ok = baseLoad();
  if (ok && state.atSea) {
    const b = state.boat;
    state.inCave = false;
    // Kayıttaki tekne harita dışında veya karadaysa son iskeleye bağlanır
    if (b.x < 40 || b.y < 40 || b.x > D.w - 40 || b.y > D.h - 40 || karada(b.x, b.y, 0) >= 0) {
      const y = yanasmalar[state.currentIsland];
      state.boat = { x: y.x, y: y.y, aci: 0, hiz: 0 };
    }
  }
  return ok;
};

window.TEKNE = { bin: tekneyeBin, cik: karayaCik, karada, yanasmalar, kilitli, bekleme: () => { sonGecis = -1e9; } };
})();
