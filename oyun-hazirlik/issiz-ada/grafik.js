/*
 * ISSIZ ADA - görsel, ışık, ses ve geri bildirim katmanı.
 * index.html içindeki ana koddan SONRA yüklenir. Devre dışı bırakmak için
 * index.html sonundaki <script src="grafik.js"></script> satırını silmek yeterlidir.
 * Tüm dokular ve sesler kodla üretilir; dış görsel veya ses dosyası yoktur.
 * Kayıt dosyasına yeni alan eklemez, eski kayıtlar aynen yüklenir.
 */
(function () {
'use strict';

// =====================================================
// A. YARDIMCILAR
// =====================================================
const TAU = Math.PI * 2;
const CHUNK = 256;      // zemin parçası (dünya pikseli)
const CELL = 2;         // zemin piksel boyu
const MAX_CHUNKS = 80;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = t => t * t * (3 - 2 * t);

function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, scale, s) {
  const fx = x / scale, fy = y / scale, ix = Math.floor(fx), iy = Math.floor(fy);
  const tx = smooth(fx - ix), ty = smooth(fy - iy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const pal = (...list) => list.map(rgb);
function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function px(g, color, x, y, w = 1, h = 1) { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); }
function radial(g, x, y, r, stops) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, color]) => grad.addColorStop(at, color));
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// =====================================================
// B. ZEMİN: KIYI, ÇİMEN, ORMAN, KAYALIK, PATİKA, DERE
// =====================================================
const P = {
  sand: pal('#D6AC6C', '#E0B97A', '#E8C589', '#EFD29B'),
  wet: pal('#A98352', '#B48F5E', '#C09B69'),
  shallow: pal('#348FB0', '#3FA0BE', '#4BB0C8'),
  foam: pal('#BFE5EC', '#E6F6F8'),
  dirt: pal('#93693B', '#A87C47', '#B68A52', '#C2985E'),
  rock: pal('#5E636B', '#6C7179', '#797F86', '#888E93'),
  river: pal('#2E93BF', '#379FCA', '#46AED5'),
  riverDeep: pal('#1A6D9C', '#1F79A9'),
  bank: pal('#55452F', '#66543A', '#776445')
};
const MEADOW = [
  pal('#58933B', '#65A443', '#70B04A', '#80BD54'),
  pal('#759A30', '#84AB37', '#91B93F', '#A1C64A'),
  pal('#8C722F', '#A08235', '#B1923D', '#C1A248'),
  pal('#B7C7CF', '#C9D7DD', '#D8E3E8', '#E7EFF2')
];
const FOREST = [
  pal('#2C5729', '#356831', '#3E7637', '#488440'),
  pal('#3D5C24', '#496D2B', '#557C32', '#628B3A'),
  pal('#55411D', '#665024', '#775E2A', '#876D32'),
  pal('#889DA3', '#9AADB2', '#ABBDC0', '#BACACD')
];
const OTHER = [
  null,
  { ground: pal('#706D38', '#7E7B40', '#8A8847', '#989651'), crag: pal('#80623F', '#8F6F48', '#9E7C52', '#AC8A5E') },
  { ground: pal('#315042', '#3A5E4C', '#436B57', '#4E7962'), crag: pal('#3F4B55', '#49565F', '#54616A', '#606D76') },
  { ground: pal('#B9CDD8', '#CADAE3', '#D9E7ED', '#EBF3F6'), crag: pal('#6F8796', '#8099A8', '#92AAB8', '#A5BCC8') }
];

function coastDistance(isl, x, y) {
  const s = ISLAND_SHAPES[isl];
  let min = Infinity;
  for (let i = 0, j = s.length - 1; i < s.length; j = i++) {
    const ax = s[j][0], ay = s[j][1], bx = s[i][0] - ax, by = s[i][1] - ay;
    const t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1), 0, 1);
    const dx = x - ax - bx * t, dy = y - ay - by * t;
    min = Math.min(min, dx * dx + dy * dy);
  }
  return (pointInPolygon(x, y, s) ? 1 : -1) * Math.sqrt(min);
}

function onPath(x, y) {
  const wob = (noise(x, y, 11, 21) - 0.5) * 9;
  let best = 999;
  if (x > 575 && x < 2790) {
    const cy = 1219 + Math.sin(x / 105) * 11 * clamp(Math.abs(x - 1788) / 160, 0, 1);
    best = Math.abs(y - cy);
  }
  if (y > 800 && y < 1670) {
    const cx = 599 + Math.sin(y / 88) * 10 * clamp(Math.abs(y - 1219) / 120, 0, 1);
    best = Math.min(best, Math.abs(x - cx));
  }
  if (y > 372 && y <= 830) {
    const cx = y > 790 ? 640 - (y - 790) : 640 + Math.sin((y - 372) / 60) * 12;
    best = Math.min(best, Math.abs(x - cx) + 3);
  }
  return best < 13 + wob;
}

function terrainType(isl, x, y, d) {
  const e = d + (noise(x, y, 38, 7) - 0.5) * 30 + (noise(x, y, 9, 8) - 0.5) * 8;
  if (e < -24) return 'sea';
  if (e < -7) return 'shallow';
  if (e < 0) return 'foam';
  if (isl === 0 && y > 782) {
    const r = Math.abs(x - riverCenterX(y)) + (noise(x, y, 14, 9) - 0.5) * 6;
    if (r < 17) return 'riverDeep';
    if (r < 27) return 'river';
    if (r < 36) return 'bank';
  }
  const rockyNorth = isl === 0 && y + (noise(x, y, 90, 11) - 0.5) * 130 < 800;
  if (e < 15) return rockyNorth ? 'rock' : 'wet';
  if (isl === 0 && e > 20 && onPath(x, y)) return 'path';
  if (rockyNorth) return 'rock';
  const sandEdge = 50 + noise(x, y, 70, 3) * 46;
  if (e < sandEdge || (e < sandEdge + 14 && hash(x >> 1, y >> 1, 5) < 0.5)) return 'sand';
  if (isl === 0) {
    const fx = x + (noise(x, y, 90, 11) - 0.5) * 130 + (noise(x, y, 20, 12) - 0.5) * 30;
    return fx > 940 && fx < 1830 ? 'forest' : 'meadow';
  }
  return noise(x, y, 150, 13 + isl) > 0.62 ? 'crag' : 'ground';
}

function paletteFor(type, isl, season) {
  if (type === 'meadow') return MEADOW[season];
  if (type === 'forest') return FOREST[season];
  if (type === 'ground' || type === 'crag') {
    // İlk üç ada dışındakilerin zemin renkleri icerik.js'teki "palet"ten gelir
    if (!OTHER[isl]) OTHER[isl] = { ground: pal(...ISLANDS[isl].palet.ground), crag: pal(...ISLANDS[isl].palet.crag) };
    return OTHER[isl][type];
  }
  if (type === 'path') return P.dirt;
  return P[type];
}

function crack(g, x, y, seed, color, length) {
  let cx = x, cy = y;
  for (let i = 0; i < length; i++) {
    px(g, color, cx, cy);
    px(g, 'rgba(255,255,255,0.14)', cx, cy + 1);
    cx += hash(i, seed, 61) > 0.35 ? 1 : 0;
    cy += Math.round(hash(i, seed, 62) * 2 - 1);
  }
}
function pebble(g, x, y, big) {
  const w = big ? 5 : 3;
  px(g, 'rgba(0,0,0,0.28)', x, y + 2, w, 1);
  px(g, '#6B7078', x, y, w, 2);
  px(g, '#B9BEC4', x, y, w - 2, 1);
}
function tuft(g, x, y, dark, light) {
  px(g, dark, x, y - 2, 1, 4); px(g, light, x + 2, y - 4, 1, 6); px(g, dark, x + 4, y - 1, 1, 3);
  px(g, light, x - 2, y, 1, 2);
}

function decorate(g, isl, season, type, x, y, r, seed) {
  if (type === 'meadow') {
    const dark = season === 3 ? '#8A9EA6' : season === 2 ? '#6E5724' : '#3F7A2C';
    const light = season === 3 ? '#F4F9FA' : season === 2 ? '#D6B85A' : '#9CD366';
    if (r < 0.3) tuft(g, x, y, dark, light);
    else if (r < 0.35 && season < 2) {
      px(g, '#2F6B25', x + 1, y + 1, 1, 3);
      px(g, ['#FBCFE8', '#FEF08A', '#E9D5FF'][seed % 3], x, y - 1, 3, 3);
      px(g, '#F59E0B', x + 1, y);
    } else if (r < 0.39) pebble(g, x, y, false);
  } else if (type === 'forest') {
    if (r < 0.2) { tuft(g, x, y, '#1F4521', season === 3 ? '#DCE8EA' : '#5E9C45'); tuft(g, x + 3, y + 2, '#1F4521', '#4D8A3A'); }
    else if (r < 0.42) { const c = ['#8A5A2B', '#A9742F', '#6E4A22', '#B4531F'][seed % 4]; px(g, c, x, y, 3, 2); px(g, c, x + 1, y - 1); }
    else if (r < 0.48) { px(g, '#3E2A18', x, y, 7, 1); px(g, '#5A3E24', x + 2, y - 2, 1, 2); }
    else if (r < 0.55) { px(g, 'rgba(110,168,60,0.55)', x, y, 7, 4); px(g, 'rgba(150,200,80,0.6)', x + 1, y + 1, 3, 2); }
    else if (r < 0.57) pebble(g, x, y, true);
  } else if (type === 'rock') {
    if (r < 0.1) crack(g, x, y, seed, '#3B4047', 9 + (seed % 9));
    else if (r < 0.28) pebble(g, x, y, r < 0.18);
    else if (r < 0.34) { px(g, 'rgba(92,128,62,0.7)', x, y, 6, 3); px(g, 'rgba(134,168,88,0.7)', x + 1, y, 3, 2); }
    else if (r < 0.37) { px(g, '#4A4F57', x, y + 3, 12, 3); px(g, '#9CA2A8', x, y, 12, 3); px(g, '#7B8188', x + 2, y + 1, 8, 2); }
  } else if (type === 'sand') {
    if (r < 0.12) pebble(g, x, y, false);
    else if (r < 0.15) { px(g, '#FDF1E2', x, y, 4, 2); px(g, '#E2A58C', x + 1, y - 1, 2, 1); }
    else if (r < 0.19 && season !== 3) tuft(g, x, y, '#8C7B3C', '#B9A75A');
    else if (r < 0.3) px(g, 'rgba(120,86,46,0.25)', x, y, 7, 1);
  } else if (type === 'wet') {
    if (r < 0.08) pebble(g, x, y, false);
    else if (r < 0.12) px(g, 'rgba(255,255,255,0.35)', x, y, 5, 1);
  } else if (type === 'bank') {
    if (r < 0.5) pebble(g, x, y, r < 0.2);
    else if (r < 0.62) tuft(g, x, y, '#2F5D2B', '#73A84A');
  } else if (type === 'path') {
    if (r < 0.2) pebble(g, x, y, false);
    else if (r < 0.24) crack(g, x, y, seed, '#74512C', 6);
  } else if (type === 'ground' || type === 'crag') {
    if (isl === 1) {
      if (r < 0.12) crack(g, x, y, seed, '#4A3A20', 8 + (seed % 7));
      else if (r < 0.2) { px(g, '#EAB308', x, y, 3, 2); px(g, '#FEF08A', x + 1, y); }
      else if (r < 0.32) pebble(g, x, y, false);
    } else if (isl === 2) {
      if (r < 0.18) tuft(g, x, y, '#1D3A30', '#6FA888');
      else if (r < 0.22) { px(g, 'rgba(20,40,52,0.6)', x, y, 10, 4); px(g, 'rgba(180,215,225,0.5)', x + 2, y + 1, 4, 1); }
      else if (r < 0.3) pebble(g, x, y, r < 0.25);
      else if (r < 0.34 && type === 'crag') crack(g, x, y, seed, '#232C33', 10);
    } else if (isl === 3) {
      if (r < 0.1) crack(g, x, y, seed, '#6E98B4', 10 + (seed % 8));
      else if (r < 0.22) px(g, '#FFFFFF', x, y, 2, 1);
      else if (r < 0.28) pebble(g, x, y, false);
    } else {
      if (r < 0.16) tuft(g, x, y, '#2F5D3A', '#9CC96A');
      else if (r < 0.2) { px(g, '#FDF1E2', x, y, 4, 2); px(g, '#E2A58C', x + 1, y - 1, 2, 1); }
      else if (r < 0.32) pebble(g, x, y, r < 0.24);
    }
  }
}

const chunks = new Map();
let chunkLimit = MAX_CHUNKS; // büyük ekranlarda görünen parça sayısına göre artar
// Parça üretimi adım adım ilerler: her karede yalnızca ayrılan süre kadar çalışır
function* chunkJob(isl, season, cx, cy) {
  const ox = cx * CHUNK, oy = cy * CHUNK, n = CHUNK / CELL;
  const centerD = coastDistance(isl, ox + CHUNK / 2, oy + CHUNK / 2);
  if (centerD < -230) return null; // tamamen deniz
  const inland = centerD > 330;
  // Kıyı uzaklığı 8 pikselde bir hesaplanıp aradaki noktalar oranlanır (yaklaşık 14 kat hızlı)
  const K = 8, KN = CHUNK / K + 5;
  let kiyi = null;
  if (!inland) {
    kiyi = new Float32Array(KN * KN);
    for (let r = 0; r < KN; r++) {
      for (let c = 0; c < KN; c++) kiyi[r * KN + c] = coastDistance(isl, ox + (c - 2) * K, oy + (r - 2) * K);
      if (r % 6 === 5) yield;
    }
  }
  const uzak = (x, y) => {
    if (inland) return 400;
    const fx = clamp((x - ox) / K + 2, 0, KN - 1.001), fy = clamp((y - oy) / K + 2, 0, KN - 1.001);
    const c = Math.floor(fx), r = Math.floor(fy), u = fx - c, v = fy - r, k = r * KN + c;
    return (kiyi[k] * (1 - u) + kiyi[k + 1] * u) * (1 - v) + (kiyi[k + KN] * (1 - u) + kiyi[k + KN + 1] * u) * v;
  };
  const small = newCanvas(n, n), sg = small.getContext('2d');
  const img = sg.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    if (j % 4 === 3) yield;
    for (let i = 0; i < n; i++) {
      const x = ox + i * CELL + 1, y = oy + j * CELL + 1;
      const type = terrainType(isl, x, y, uzak(x, y));
      if (type === 'sea') continue;
      const colors = paletteFor(type, isl, season);
      const v = clamp(noise(x, y, 24, 30) * 1.7 - 0.35 + (hash(x, y, 33) - 0.5) * 0.55, 0, 0.999);
      const col = colors[Math.floor(v * colors.length)];
      const light = 0.9 + noise(x, y, 210, 31) * 0.2;
      const k = (j * n + i) * 4;
      img.data[k] = col[0] * light;
      img.data[k + 1] = col[1] * light;
      img.data[k + 2] = col[2] * light;
      img.data[k + 3] = type === 'shallow' ? 185 : 255;
    }
  }
  sg.putImageData(img, 0, 0);
  const full = newCanvas(CHUNK, CHUNK), g = full.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(small, 0, 0, CHUNK, CHUNK);
  const STEP = 14;
  // Süslemeler de parça parça eklenir
  for (let gy = Math.floor((oy - 24) / STEP); gy * STEP < oy + CHUNK + 12; gy++) {
    if (gy % 4 === 0) yield;
    g.save();
    g.translate(-ox, -oy);
    for (let gx = Math.floor((ox - 24) / STEP); gx * STEP < ox + CHUNK + 12; gx++) {
      const r = hash(gx, gy, 40 + isl);
      if (r > 0.6) continue;
      const x = Math.round(gx * STEP + hash(gx, gy, 41) * 11), y = Math.round(gy * STEP + hash(gx, gy, 42) * 11);
      const type = terrainType(isl, x, y, uzak(x, y));
      decorate(g, isl, season, type, x, y, r, Math.floor(hash(gx, gy, 43) * 997));
    }
    g.restore();
  }
  return full;
}
const jobs = new Map();
// Hazır parçayı döndürür; yoksa süre elverdiğince üretir. Henüz bitmediyse undefined.
function getChunk(isl, season, cx, cy, bitis) {
  const key = `${isl}:${season}:${cx}:${cy}`;
  if (chunks.has(key)) {
    const c = chunks.get(key);
    chunks.delete(key); chunks.set(key, c); // en son kullanılan sona
    return c;
  }
  if (performance.now() >= bitis) return undefined;
  let job = jobs.get(key);
  if (!job) {
    job = chunkJob(isl, season, cx, cy);
    jobs.set(key, job);
    while (jobs.size > 24) jobs.delete(jobs.keys().next().value);
  }
  do {
    const adim = job.next();
    if (adim.done) {
      jobs.delete(key);
      chunks.set(key, adim.value);
      while (chunks.size > chunkLimit) chunks.delete(chunks.keys().next().value);
      return adim.value;
    }
  } while (performance.now() < bitis);
  return undefined;
}
// Görüş alanının bir adım dışındaki parçalar boş zamanda hazırlanır
function prefetchChunk(isl, season, x0, x1, y0, y1, bitis) {
  for (let cy = y0 - 1; cy <= y1 + 1; cy++) {
    for (let cx = x0 - 1; cx <= x1 + 1; cx++) {
      if (!chunks.has(`${isl}:${season}:${cx}:${cy}`)) { getChunk(isl, season, cx, cy, bitis); return; }
    }
  }
}

const waterPatterns = {};
function waterPattern(isl) {
  if (!waterPatterns[isl]) {
    const c = newCanvas(128, 128), g = c.getContext('2d');
    g.fillStyle = ISLANDS[isl].water; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      const x = Math.floor(hash(i, 1, 70) * 112), y = Math.floor(hash(i, 2, 70) * 124), w = 5 + Math.floor(hash(i, 3, 70) * 11);
      px(g, i % 3 ? 'rgba(125,200,230,0.16)' : 'rgba(0,10,30,0.18)', x, y, w, 2);
      if (i % 5 === 0) px(g, 'rgba(210,240,250,0.2)', x + 2, y - 1, w - 4, 1);
    }
    waterPatterns[isl] = ctx.createPattern(c, 'repeat');
  }
  return waterPatterns[isl];
}

// =====================================================
// C. KAYA, MAĞARA GİRİŞİ VE GÖLGE SPRITE'LARI
// =====================================================
const STONE = ['#4B525C', '#6B737D', '#9AA3AC', '#252A31'];
function rockSprite(w, h, seed, tones, ore, moss) {
  return makePx(w, h, g => {
    const cx = w / 2, cy = h * 0.54, rx = w / 2 - 1.5, ry = h * 0.45 - 0.5;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        const r = Math.sqrt(nx * nx + ny * ny);
        const edge = 1 + (noise(x, y, 6, seed) - 0.5) * 0.4;
        if (r > edge) continue;
        const lit = -nx * 0.45 - ny * 0.85 + (noise(x, y, 5, seed + 3) - 0.5) * 1.1;
        let color = tones[lit > 0.42 ? 2 : lit > -0.18 ? 1 : 0];
        if (r > edge - 0.13) color = tones[3];
        else if (ore && noise(x, y, 4, seed + 21) > 0.66) color = ore[hash(x, y, seed) > 0.65 ? 1 : 0];
        if (moss && ny < -0.1 && noise(x, y, 6, seed + 9) > 0.55) color = hash(x, y, seed + 2) > 0.6 ? '#82A84A' : '#547A34';
        px(g, color, x, y);
      }
    }
    for (let i = 0; i < 2; i++) {
      crack(g, w * (0.25 + hash(i, seed, 80) * 0.35), h * (0.35 + hash(i, seed, 81) * 0.3), seed + i, tones[3], Math.floor(w / 4));
    }
  });
}

function buildSprites() {
  const ores = {
    rock_stone: null,
    rock_copper: ['#EA580C', '#FDBA74'], rock_iron: ['#C3CCD8', '#FFFFFF'],
    rock_sulfur: ['#EAB308', '#FEF08A'], rock_obsidian: ['#7E22CE', '#D8B4FE'],
    rock_titanium: ['#0EA5E9', '#BAE6FD'], rock_quartz: ['#DCE9F5', '#FFFFFF'], rock_uranium: ['#22C55E', '#FEF08A']
  };
  Object.keys(ores).forEach((kind, i) => {
    Sprites[kind] = rockSprite(26, 22, 11 + i * 7, STONE, ores[kind], kind === 'rock_stone');
  });
  Sprites.boulder = rockSprite(42, 32, 5, STONE, null, true);
  Sprites.granite_blocker = rockSprite(42, 40, 91, ['#3B4252', '#5C6679', '#8E99AC', '#151922'], null, true);
}

const shadowSprite = (() => {
  const c = newCanvas(64, 32), g = c.getContext('2d');
  g.scale(1, 0.5);
  radial(g, 32, 32, 32, [[0, 'rgba(0,0,0,0.5)'], [0.55, 'rgba(0,0,0,0.28)'], [1, 'rgba(0,0,0,0)']]);
  return c;
})();
function shadow(x, y, w) {
  const hour = state.timeMinutes / 60;
  const lean = clamp((hour - 12) / 6, -1, 1) * w * 0.16; // güneşin konumuna göre gölge kayar
  ctx.drawImage(shadowSprite, x - w / 2 + lean, y - w / 4, w, w / 2);
}

let hillCanvas = null;
function caveHill() {
  if (hillCanvas) return hillCanvas;
  const c = newCanvas(240, 168), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const dark = ['#363C46', '#4D5560', '#6F7883', '#1C2027'];
  const mid = ['#47505B', '#646E79', '#8D98A2', '#232830'];
  // [x, y, genişlik, yükseklik] - arkadan öne kaya katmanları
  [[62, 4, 78, 54], [112, 0, 82, 56], [30, 28, 74, 60], [140, 24, 78, 62], [84, 22, 84, 62],
    [6, 62, 68, 58], [170, 60, 66, 60], [36, 66, 72, 66], [134, 66, 76, 66], [84, 54, 72, 54],
    [0, 104, 54, 48], [188, 102, 52, 50], [34, 108, 56, 48], [152, 108, 56, 48]
  ].forEach(([x, y, w, h], i) => g.drawImage(rockSprite(w, h, 101 + i * 13, i < 5 ? dark : mid, null, i % 2 === 0 || i < 5), x, y));

  // İç boşluk: dışarıdan içeriye katman katman kararır
  const arch = (rx, ry, color) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(120 - rx, 150);
    g.lineTo(120 - rx, 150 - ry * 0.45);
    g.ellipse(120, 150 - ry * 0.45, rx, ry * 0.55, 0, Math.PI, TAU);
    g.lineTo(120 + rx, 150); g.closePath(); g.fill();
  };
  arch(36, 70, '#2B2A30'); arch(30, 62, '#1B1A20'); arch(23, 52, '#100F15'); arch(15, 38, '#07070B'); arch(8, 24, '#000000');
  [[96, 138], [140, 134], [104, 120], [134, 112]].forEach(([x, y], i) => { // içerideki soluk kaya çıkıntıları
    px(g, i < 2 ? '#3A3942' : '#24232B', x, y, 7, 3); px(g, '#16151B', x + 1, y + 3, 5, 2);
  });
  // Katmanlı taş kemer
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    const x = 120 + Math.cos(a) * 41, y = 118 + Math.sin(a) * 43;
    g.drawImage(rockSprite(19, 17, 301 + i, ['#5A5F66', '#7C838B', '#A9B0B7', '#2A2E34'], null, i % 3 === 0), Math.round(x - 9), Math.round(y - 8));
  }
  [[69, 116], [67, 130], [152, 116], [154, 130]].forEach(([x, y], i) =>
    g.drawImage(rockSprite(21, 19, 340 + i, ['#5A5F66', '#7C838B', '#A9B0B7', '#2A2E34'], null, i % 2 === 1), x, y));
  // Sarkan sarmaşıklar
  [[88, 78, 34], [99, 71, 20], [137, 70, 26], [149, 79, 40], [161, 90, 22], [77, 88, 18], [124, 66, 11]].forEach(([x, y, len], i) => {
    for (let k = 0; k < len; k++) {
      const wx = x + Math.round(Math.sin(k / 5 + i) * 2);
      px(g, '#2F5D2B', wx, y + k);
      if (k % 4 === 0) px(g, k % 8 ? '#5E9C45' : '#86BC55', wx + (k % 8 ? -2 : 1), y + k, 2, 2);
    }
  });
  // Eşikte gölge, taban otları
  radial(g, 120, 152, 30, [[0, 'rgba(0,0,0,0.65)'], [1, 'rgba(0,0,0,0)']]);
  [[60, 148], [72, 153], [166, 150], [178, 145], [48, 150], [192, 152]].forEach(([x, y]) => tuft(g, x, y, '#2F5D2B', '#7DB04E'));
  hillCanvas = c;
  return c;
}

// =====================================================
// D. PARÇACIKLAR, SARSINTI VE GERİ BİLDİRİM
// =====================================================
let particles = [];
const fx = { shake: 0, damage: 0, flash: 0 };
const shakes = new WeakMap();   // nesne -> sallanma bitiş anı
const hitInfo = new WeakMap();  // nesne -> { max, until }
const nowSec = () => performance.now() / 1000;

function burst(x, y, colors, count, opts = {}) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU, sp = (opts.speed || 50) * (0.35 + Math.random() * 0.65);
    particles.push({
      x: x + (Math.random() - 0.5) * (opts.spread || 6), y: y + (Math.random() - 0.5) * 4,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.lift || 30), g: opts.gravity === undefined ? 130 : opts.gravity,
      life: (opts.life || 0.6) * (0.6 + Math.random() * 0.4), max: opts.life || 0.6,
      size: opts.size || (Math.random() > 0.7 ? 3 : 2), color: colors[i % colors.length], cave: state.inCave
    });
  }
  if (particles.length > 260) particles = particles.slice(-260);
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}
function drawParticles() {
  for (const p of particles) {
    if (p.cave !== state.inCave) continue;
    ctx.globalAlpha = clamp(p.life / (p.max * 0.5), 0, 1);
    px(ctx, p.color, p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}
function shakeScreen(power) { if (!reduceMotion) fx.shake = Math.max(fx.shake, power); }

const PARTICLE_COLORS = {
  tree_wood: ['#8D6E63', '#D7CCC8', '#22C55E', '#5D4037'], tree_vine: ['#4ADE80', '#15803D'],
  berry_bush: ['#DC2626', '#22C55E', '#FECACA'], thorn_barrier: ['#4D7C0F', '#365314', '#EF4444'],
  granite_blocker: ['#94A3B8', '#475569', '#E2E8F0'], wreck_part: ['#FACC15', '#94A3B8', '#EA580C'],
  buried_wreck: ['#C29B61', '#8C6B3F', '#38BDF8'], broken_bridge: ['#B45309', '#78350F', '#FDE68A'],
  mushroom_world: ['#F97316', '#FEF08A'], pickup: ['#FEF08A', '#FFFFFF', '#D6AC6C'],
  branches: ['#7E5732', '#5A3B20', '#7BAA4A'], bush_block: ['#4F923C', '#2F6B2E', '#C2410C'],
  fallen_log: ['#8C5F36', '#D2A971', '#4A2D18'], big_trunk: ['#8C5F36', '#D2A971', '#4A2D18'],
  tree_root: ['#6D4526', '#8C5F36', '#3E2A18'], rock_heap: ['#949DA7', '#68707A', '#E2E8F0'],
  big_rock: ['#A68A70', '#7C614C', '#E7D3B0'], rockfall: ['#A68A70', '#7C614C', '#94A3B8'], ford_rock: ['#84A5B8', '#58768A', '#BAE6FD']
};

// =====================================================
// E. SES: RÜZGAR, YAĞMUR, MAĞARA YANKISI, AYAK SESİ
// =====================================================
const audio = { ready: false, timer: 0 };
function initAudio() {
  try {
    if (audio.ready) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const a = audioCtx;
    const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    audio.noise = buf;
    audio.master = a.createGain(); audio.master.connect(a.destination);
    const loopNoise = (type, freq) => {
      const src = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain();
      src.buffer = buf; src.loop = true; filter.type = type; filter.frequency.value = freq; gain.gain.value = 0;
      src.connect(filter); filter.connect(gain); gain.connect(audio.master); src.start();
      return { filter, gain };
    };
    audio.wind = loopNoise('lowpass', 320);
    audio.rain = loopNoise('highpass', 2200);
    const drone = a.createOscillator(); drone.frequency.value = 58;
    audio.drone = a.createGain(); audio.drone.gain.value = 0;
    drone.connect(audio.drone); audio.drone.connect(audio.master); drone.start();
    const delay = a.createDelay(1), feedback = a.createGain(), wet = a.createGain();
    delay.delayTime.value = 0.27; feedback.gain.value = 0.42; wet.gain.value = 0.6;
    delay.connect(feedback); feedback.connect(delay); delay.connect(wet); wet.connect(audio.master);
    audio.echo = delay;
    audio.ready = true;
  } catch (e) { /* ses desteklenmiyorsa oyun sessiz devam eder */ }
}
function noiseHit(type, freq, vol, dur, echo) {
  if (!audio.ready || !state.soundOn) return;
  const a = audioCtx, t = a.currentTime;
  const src = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain();
  src.buffer = audio.noise; filter.type = type; filter.frequency.value = freq;
  gain.gain.setValueAtTime(vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter); filter.connect(gain); gain.connect(audio.master);
  if (echo) gain.connect(audio.echo);
  src.start(t, Math.random()); src.stop(t + dur);
}
function drip() {
  if (!audio.ready || !state.soundOn) return;
  const a = audioCtx, t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.frequency.setValueAtTime(1200 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.08);
  g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  o.connect(g); g.connect(audio.master); g.connect(audio.echo); o.start(t); o.stop(t + 0.1);
}
function updateAudio(dt) {
  if (!audio.ready) return;
  audio.timer -= dt;
  if (audio.timer > 0) return;
  audio.timer = 0.25;
  const on = state.soundOn && state.storyDone && !document.hidden ? 1 : 0;
  const w = ISLANDS[state.currentIsland].weather !== 'clear' ? ISLANDS[state.currentIsland].weather : state.weatherState;
  const cave = state.inCave, t = audioCtx.currentTime;
  const wind = cave ? 0.012 : (w === 'storm' ? 0.11 : w === 'snow' ? 0.085 : 0.035);
  audio.wind.gain.gain.setTargetAtTime(on * wind, t, 0.6);
  audio.wind.filter.frequency.setTargetAtTime(cave ? 160 : 260 + Math.random() * 260, t, 1.2);
  audio.rain.gain.gain.setTargetAtTime(on * (cave ? 0 : w === 'storm' ? 0.045 : w === 'rain' ? 0.022 : 0), t, 0.5);
  audio.drone.gain.setTargetAtTime(on * (cave ? 0.035 : 0), t, 0.8);
}
const STEP_SOUND = { sand: 800, wet: 600, foam: 520, shallow: 520, meadow: 1500, forest: 1100, rock: 2500, path: 950, crag: 2300, ground: 1300, bank: 900 };
function footstep() {
  if (state.inCave) { noiseHit('bandpass', 1400, 0.09, 0.09, true); return; }
  const p = state.player;
  const onBridge = state.currentIsland === 0 && Math.abs(p.x - riverCenterX(p.y)) < 34 && Math.abs(p.y - 1218) < 34;
  const type = terrainType(state.currentIsland, p.x, p.y + 8, coastDistance(state.currentIsland, p.x, p.y + 8));
  noiseHit('bandpass', onBridge ? 320 : ISLANDS[state.currentIsland].cold ? 3200 : (STEP_SOUND[type] || 1200), onBridge ? 0.14 : 0.07, 0.07, false);
}
window.addEventListener('pointerdown', initAudio, true);
window.addEventListener('keydown', initAudio, true);
document.addEventListener('visibilitychange', () => {
  if (!audio.ready) return;
  if (document.hidden) audioCtx.suspend(); else audioCtx.resume();
});

// =====================================================
// F. IŞIK, SİS VE EKRAN EFEKTLERİ
// =====================================================
const lightCanvas = newCanvas(1, 1), lightCtx = lightCanvas.getContext('2d');
const flicker = (t, seed) => reduceMotion ? 1 :
  1 + Math.sin(t * 11 + seed) * 0.035 + Math.sin(t * 23.7 + seed * 2) * 0.025 + (noise(t * 70, seed, 6, 50) - 0.5) * 0.09;

// lights: ekran koordinatında { x, y, r, glow: 'r,g,b' | null, power }
function drawLighting(W, H, darkRgb, alpha, lights) {
  const S = 3, w = Math.max(1, Math.ceil(W / S)), h = Math.max(1, Math.ceil(H / S));
  if (lightCanvas.width !== w || lightCanvas.height !== h) { lightCanvas.width = w; lightCanvas.height = h; }
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (alpha > 0.01) {
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.clearRect(0, 0, w, h);
    lightCtx.fillStyle = `rgba(${darkRgb},${alpha})`;
    lightCtx.fillRect(0, 0, w, h);
    lightCtx.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      lightCtx.save();
      if (l.poly) clipTo(lightCtx, l.poly, S);
      radial(lightCtx, l.x / S, l.y / S, l.r / S, [[0, 'rgba(0,0,0,1)'], [0.45, 'rgba(0,0,0,0.82)'], [1, 'rgba(0,0,0,0)']]);
      lightCtx.restore();
    }
    ctx.drawImage(lightCanvas, 0, 0, w * S, h * S);
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    if (!l.glow) continue;
    const a = l.power * (0.35 + alpha * 0.65);
    ctx.save();
    if (l.poly) clipTo(ctx, l.poly, 1);
    radial(ctx, l.x, l.y, l.r * 0.85, [[0, `rgba(${l.glow},${a})`], [0.5, `rgba(${l.glow},${a * 0.45})`], [1, `rgba(${l.glow},0)`]]);
    ctx.restore();
  }
  ctx.restore();
}
// Işığın yalnızca görünür alanda (duvarların kesmediği yerde) yayılması
function clipTo(g, points, scale) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x / scale, y / scale) : g.moveTo(x / scale, y / scale)));
  g.closePath();
  g.clip();
}

function darknessAt(minutes) {
  const h = minutes / 60;
  if (h >= 20.5 || h < 4.5) return 1;
  if (h >= 18) return (h - 18) / 2.5;
  if (h < 6.5) return 1 - (h - 4.5) / 2;
  return 0;
}

const puff = (() => {
  const c = newCanvas(128, 128), g = c.getContext('2d');
  radial(g, 64, 64, 64, [[0, 'rgba(205,225,235,0.55)'], [0.5, 'rgba(205,225,235,0.22)'], [1, 'rgba(205,225,235,0)']]);
  return c;
})();

let vignette = null;
function drawVignette(W, H) {
  if (window.dusukEfekt) return;
  if (!vignette || vignette.width !== W || vignette.height !== H) {
    vignette = newCanvas(W, H);
    const g = vignette.getContext('2d');
    const grad = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.58);
    grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,5,12,0.5)');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
  }
  ctx.drawImage(vignette, 0, 0);
}
function edgeTint(W, H, color, alpha) {
  const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.55);
  grad.addColorStop(0, `rgba(${color},0)`); grad.addColorStop(1, `rgba(${color},${alpha})`);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
}

let thunderTimer = 6;
function drawWeather(W, H, kind, t, dt) {
  if (kind === 'rain' || kind === 'storm') {
    const storm = kind === 'storm';
    for (let layer = 0; layer < 2; layer++) {
      ctx.strokeStyle = layer ? 'rgba(210,238,255,0.55)' : 'rgba(150,200,235,0.3)';
      ctx.lineWidth = layer ? 2 : 1;
      ctx.beginPath();
      const count = (storm ? 70 : 40) * (layer ? 1 : 1.6) * (window.dusukEfekt ? 0.4 : 1);
      for (let i = 0; i < count; i++) {
        const rx = (hash(i, layer, 90) * W + t * (storm ? 260 : 110)) % W;
        const ry = (hash(i, layer, 91) * H + t * (layer ? 720 : 480)) % H;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - (storm ? 8 : 4), ry + (layer ? 16 : 10));
      }
      ctx.stroke();
    }
    if (storm) {
      thunderTimer -= dt;
      if (thunderTimer <= 0) {
        thunderTimer = 7 + Math.random() * 9;
        if (!reduceMotion) fx.flash = 0.4;
        noiseHit('lowpass', 140, 0.3, 1.4, false);
      }
    }
  } else if (kind === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < (window.dusukEfekt ? 35 : 90); i++) {
      const s = i % 3 === 0 ? 4 : 2;
      const sx = (hash(i, 1, 92) * W + Math.sin(t * 1.3 + i) * 22 + t * 14) % W;
      const sy = (hash(i, 2, 92) * H + t * (30 + s * 14)) % H;
      ctx.fillRect(sx, sy, s, s);
    }
  }
}

// =====================================================
// G. DIŞ DÜNYA ÇİZİMİ (katmanlı, derinlik sıralı)
// =====================================================
const fogCanvas = newCanvas(FOG_COLS, FOG_ROWS), fogCtx = fogCanvas.getContext('2d');
let fogStamp = 0, fogIsland = -1;
function drawFog(t) {
  if (fogIsland !== state.currentIsland || t - fogStamp > 0.1) {
    fogIsland = state.currentIsland; fogStamp = t;
    const fog = islandFog[fogIsland], img = fogCtx.createImageData(FOG_COLS, FOG_ROWS);
    for (let r = 0; r < FOG_ROWS; r++) {
      for (let c = 0; c < FOG_COLS; c++) {
        const k = (r * FOG_COLS + c) * 4;
        img.data[k] = 11; img.data[k + 1] = 18; img.data[k + 2] = 32;
        img.data[k + 3] = fog[r][c] ? 0 : 255;
      }
    }
    fogCtx.putImageData(img, 0, 0);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(fogCanvas, 0, 0, FOG_COLS * FOG_CELL, FOG_ROWS * FOG_CELL);
  ctx.imageSmoothingEnabled = false;
}

function label(text, x, y, color = '#FEF08A', size = 12) {
  ctx.font = `${size}px VT323, monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#12100E';
  ctx.fillText(text, x + 1, y + 1); ctx.fillText(text, x - 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function missingTool(ent) {
  const has = k => (state.inv[k] || 0) > 0;
  const pick = has('stone_pick') || has('iron_pick');
  const obstacle = window.OBSTACLES && window.OBSTACLES[ent.kind];
  if (obstacle) return !obstacle.hand && !obstacle.tools.some(has);
  if (ent.kind === 'tree_wood' || ent.kind === 'thorn_barrier') return !has('stone_axe');
  if (ent.kind === 'broken_bridge' || ent.kind === 'bridge_site') return !has('bridge_kit');
  if (ent.kind === 'granite_blocker') return !has('iron_pick');
  if (ent.kind === 'buried_wreck') return !has('detector') || !pick;
  if (ent.kind.startsWith('rock_')) return !pick;
  return false;
}

function drawLandmarks(t) {
  // Dere akıntısı
  const p = state.player;
  for (let y = 800 + ((t * 38) % 26); y < 1960; y += 26) {
    if (Math.abs(y - p.y) > 420) continue;
    const x = riverCenterX(y) + Math.sin(y * 0.7) * 9;
    if (pointInPolygon(x, y, ISLAND_SHAPES[0])) px(ctx, 'rgba(220,245,255,0.55)', x, y, 2, 6);
  }
  // Kaynak şelalesi
  if (!Sprites.springRock) Sprites.springRock = rockSprite(34, 30, 211, STONE, null, true);
  [[1737, 752], [1760, 742], [1790, 738], [1815, 748]].forEach(([x, y]) => ctx.drawImage(Sprites.springRock, x, y));
  px(ctx, '#2E93BF', 1774, 762, 28, 30);
  for (let i = 0; i < 9; i++) {
    const fy = 762 + ((t * 55 + i * 11) % 30);
    px(ctx, i % 2 ? '#BAE6FD' : '#FFFFFF', 1775 + ((i * 7) % 25), fy, 2, 5);
  }
  radial(ctx, 1788, 793, 24, [[0, 'rgba(235,250,255,0.55)'], [1, 'rgba(235,250,255,0)']]);

  // Güney köprü yeri: iki kıyıda kazıklar; Köprü Kiti ile kurulur
  const sx0 = Math.round(riverCenterX(1430));
  if (state.southBridge) {
    for (let dx = -34; dx < 34; dx += 7) { px(ctx, '#B77A3C', sx0 + dx, 1416, 6, 30); px(ctx, '#E0A862', sx0 + dx, 1416, 2, 30); }
    px(ctx, '#4A2C12', sx0 - 36, 1413, 73, 3); px(ctx, '#4A2C12', sx0 - 36, 1445, 73, 3);
  } else {
    [-36, 33].forEach(dx => [1414, 1442].forEach(y => { px(ctx, '#6D431F', sx0 + dx, y - 6, 4, 11); px(ctx, '#C9935A', sx0 + dx, y - 6, 4, 2); }));
    label('KÖPRÜ YERİ', sx0, 1402, '#FDE047');
  }

  // Köprü: onarılmadıysa ortası kopuk
  const bx = Math.round(riverCenterX(1218));
  const plank = (x) => { px(ctx, '#B77A3C', x, 1201, 6, 36); px(ctx, '#E0A862', x, 1201, 2, 36); px(ctx, '#5A3517', x + 6, 1201, 1, 36); };
  px(ctx, 'rgba(0,0,0,0.3)', bx - 36, 1237, 74, 5);
  for (let x = -35; x < 35; x += 7) if (state.bridgeRepaired || Math.abs(x + 3) > 17) plank(bx + x);
  if (state.bridgeRepaired) {
    px(ctx, '#4A2C12', bx - 37, 1198, 76, 3); px(ctx, '#4A2C12', bx - 37, 1236, 76, 3);
    [-37, -2, 35].forEach(x => { px(ctx, '#6D431F', bx + x, 1193, 4, 8); px(ctx, '#6D431F', bx + x, 1231, 4, 8); });
  } else {
    px(ctx, '#8A5A2B', bx - 9, 1226 + Math.sin(t * 2) * 2, 15, 4);
    label('YIKIK KÖPRÜ', bx, 1192, '#FDE047');
  }

  // İskele
  px(ctx, 'rgba(0,0,0,0.3)', 2766, 1235, 282, 6);
  for (let x = 2764; x < 3044; x += 9) {
    px(ctx, (x / 9) % 2 < 1 ? '#9A6A38' : '#87592E', x, 1204, 8, 31);
    px(ctx, '#C9935A', x, 1204, 8, 2);
  }
  for (let x = 2766; x < 3050; x += 46) { px(ctx, '#4A2C12', x, 1198, 5, 10); px(ctx, '#4A2C12', x, 1232, 5, 12); }
  label('İSKELE', 2790, 1194);

  // Açılan güney dere geçidi: atlama taşları
  if (state.fordOpen) {
    const fx0 = riverCenterX(1650);
    [-26, -9, 8, 24].forEach((dx, i) => {
      const y = 1650 + (i % 2 ? 5 : -4);
      px(ctx, 'rgba(230,248,255,0.6)', fx0 + dx - 8, y + 5, 16, 2);
      px(ctx, '#3E5566', fx0 + dx - 7, y - 3, 14, 9); px(ctx, '#84A5B8', fx0 + dx - 5, y - 4, 10, 3);
    });
  }
}

function drawFlame(x, y, t, seed, scale) {
  const h = 9 + Math.sin(t * 13 + seed) * 2 + Math.sin(t * 29 + seed) * 1.5;
  px(ctx, '#DC2626', x - 4 * scale, y - h * scale * 0.65, 8 * scale, Math.round(h * scale * 0.65));
  px(ctx, '#F97316', x - 3 * scale + Math.sin(t * 9 + seed), y - h * scale, 5 * scale, Math.round(h * scale * 0.8));
  px(ctx, '#FDE047', x - 1 * scale, y - h * scale * 0.65, 3 * scale, Math.round(h * scale * 0.45));
}

function drawWorld(t, dt) {
  const W = canvas.width, H = canvas.height, Z = state.zoom, isl = state.currentIsland, p = state.player;
  const sx = (Math.random() - 0.5) * fx.shake, sy = (Math.random() - 0.5) * fx.shake;
  const originX = Math.round(W / 2 - p.x * Z + sx), originY = Math.round(H / 2 - p.y * Z + sy);
  const vl = p.x - W / 2 / Z - 70, vr = p.x + W / 2 / Z + 70, vt = p.y - H / 2 / Z - 70, vb = p.y + H / 2 / Z + 90;
  const season = isl === 0 ? state.seasonIdx : 0;
  // Volkan gibi büyük nesneler tabanı ekran dışındayken de çizilir
  const visible = o => { const pay = o.kind === 'volkan' ? 270 : 60; return o.x > vl - pay && o.x < vr + pay && o.y > vt - 60 && o.y < vb + pay; };

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = ISLANDS[isl].water;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(originX, originY);
  ctx.scale(Z, Z);

  // 1) Deniz
  const drift = reduceMotion ? 0 : (t * 7) % 128;
  ctx.save();
  ctx.translate(drift, Math.sin(t * 0.8) * 4);
  ctx.fillStyle = waterPattern(isl);
  ctx.fillRect(vl - 140, vt - 10, vr - vl + 160, vb - vt + 20);
  ctx.restore();

  // 2) Zemin parçaları
  const x0 = Math.floor(vl / CHUNK), x1 = Math.floor(vr / CHUNK), y0 = Math.floor(vt / CHUNK), y1 = Math.floor(vb / CHUNK);
  chunkLimit = Math.max(MAX_CHUNKS, (x1 - x0 + 3) * (y1 - y0 + 3) + 16);
  // Görünen parçaların hiçbiri hazır değilse (açılış, ada değişimi) bir kerede üretilir;
  // yürürken eksik parçalara kare başına en çok birkaç milisaniye ayrılır
  let hazir = 0;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (chunks.has(`${isl}:${season}:${cx}:${cy}`)) hazir++;
  const bitis = hazir === 0 ? Infinity : performance.now() + (window.dusukEfekt ? 4 : 6);
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const chunk = getChunk(isl, season, cx, cy, bitis);
      if (chunk) ctx.drawImage(chunk, cx * CHUNK, cy * CHUNK, CHUNK + 0.4, CHUNK + 0.4);
      else if (chunk === undefined) { // hazırlanana kadar sade zemin
        const d = coastDistance(isl, (cx + 0.5) * CHUNK, (cy + 0.5) * CHUNK);
        if (d > 0) { ctx.fillStyle = d > 90 ? ISLANDS[isl].grass : ISLANDS[isl].sand; ctx.fillRect(cx * CHUNK, cy * CHUNK, CHUNK + 0.4, CHUNK + 0.4); }
      }
    }
  }
  prefetchChunk(isl, season, x0, x1, y0, y1, Math.min(bitis, performance.now() + 3));
  // Kıyı köpüğü parıltıları
  const shape = ISLAND_SHAPES[isl];
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    for (let k = 0; k < 12; k++) {
      const u = (k + hash(i, k, 95)) / 12;
      const x = shape[j][0] + (shape[i][0] - shape[j][0]) * u, y = shape[j][1] + (shape[i][1] - shape[j][1]) * u;
      const a = Math.sin(t * 2.2 + i + k * 1.7);
      if (a > 0.1 && x > vl && x < vr && y > vt && y < vb) px(ctx, `rgba(240,252,255,${a * 0.7})`, x + a * 5 - 4, y, 7, 2);
    }
  }
  if (isl === 0) drawLandmarks(t);
  if (window.drawDock) window.drawDock(ctx, isl, t); // iskele ve bağlı tekne (tekne.js)

  // 3) Zemine yapışık nesneler
  state.traps.forEach(tr => { if (tr.island === isl) ctx.drawImage(Sprites.icon_trap, tr.x - 10, tr.y - 10, 20, 20); });
  const list = [];
  const labels = [];
  const lights = [];
  const add = (baseY, x, shadowW, draw, shadowY = baseY) => list.push({ baseY, x, shadowW, draw, shadowY });
  const behind = (x, baseY, halfW, height) => p.y + 8 < baseY && Math.abs(p.x - x) < halfW && p.y + 8 > baseY - height;

  for (const ent of worldEntities[isl]) {
    if (!visible(ent) || ent.kind === 'broken_bridge') continue;
    const shaking = shakes.get(ent) > t ? Math.sin(t * 70) * 2 : 0;
    const x = ent.x + shaking, y = ent.y;
    if (ent.kind === 'pickup') {
      shadow(x, y + 8, 18);
      const sp = Sprites['icon_' + ent.item];
      if (sp) ctx.drawImage(sp, x - 9, y - 10, 18, 18);
      const spark = Math.sin(t * 3 + ent.x);
      if (spark > 0.9) { px(ctx, '#FFFFFF', x + 5, y - 11, 1, 5); px(ctx, '#FFFFFF', x + 3, y - 9, 5, 1); }
    } else if (ent.kind === 'mushroom_world') {
      add(y + 9, x, 18, () => ctx.drawImage(Sprites.mushroom_world, x - 10, y - 9));
    } else if (ent.kind === 'berry_bush') {
      add(y + 9, x, 32, () => {
        ctx.drawImage(Sprites.berry_bush, x - 13, y - 9);
        if (ent.berries > 0) ctx.drawImage(Sprites.berry_overlay, x - 13, y - 9);
      });
    } else if (ent.kind === 'tree_wood' || ent.kind === 'tree_vine') {
      add(y + 9, x, 46, () => {
        ctx.save();
        if (behind(x, y + 9, 22, 46)) ctx.globalAlpha = 0.5;
        const sway = reduceMotion ? 0 : Math.sin(t * 1.3 + ent.x * 0.05) * (state.weatherState === 'storm' ? 0.07 : 0.022);
        ctx.translate(x, y + 9);
        ctx.transform(1, 0, -sway, 1, 0, 0); // tepe sallanır, kök sabit kalır
        ctx.drawImage(Sprites[ent.kind], -19, -46);
        if (ent.kind === 'tree_vine' && ent.vines > 0) ctx.drawImage(Sprites.vine_overlay, -19, -46);
        ctx.restore();
      });
      if (ent.kind === 'tree_vine' && ent.vines > 0 && Math.hypot(ent.x - p.x, ent.y - p.y) < 110) labels.push([`Sarmaşık (${ent.vines})`, x, y - 40]);
    } else if (ent.kind === 'boulder') {
      const s = ent.scale || 1;
      add(y + 7 * s, x, 48 * s, () => {
        ctx.save();
        if (behind(x, y + 7 * s, 20 * s, 30 * s)) ctx.globalAlpha = 0.6;
        ctx.drawImage(Sprites.boulder, x - 21 * s, y - 24 * s, 42 * s, 32 * s);
        ctx.restore();
      });
    } else if (ent.kind === 'buried_wreck') {
      px(ctx, '#8C6B3F', x - 12, y - 4, 24, 9); px(ctx, '#C29B61', x - 9, y - 7, 18, 6); px(ctx, '#64748B', x - 2, y - 9, 5, 4);
      if ((state.inv.detector || 0) > 0) {
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.5; ctx.beginPath();
        ctx.arc(x, y, 14 + ((t * 18) % 14), 0, TAU); ctx.stroke();
      }
    } else if (Sprites[ent.kind]) {
      // Aynı tür tekrar etmesin: konuma göre farklı biçim ve aynalama
      const sp = Sprites[`${ent.kind}@${(ent.x * 7 + ent.y * 3) % 3}`] || Sprites[ent.kind];
      const mirror = (ent.fixed || window.OBSTACLES && window.OBSTACLES[ent.kind]) && ((ent.x >> 1) + ent.y) % 2 === 0;
      const s = ent.scale || 1, w = sp.width * s, h = sp.height * s; // ölçek çarpışma yarıçapıyla aynıdır
      add(y + 9, x, ent.fixed ? w * 0.8 : w + 10, () => {
        ctx.save();
        if (h > 36 && behind(x, y + 9, w / 2, h - 6)) ctx.globalAlpha = 0.55;
        ctx.translate(Math.round(x), 0);
        if (mirror) ctx.scale(-1, 1);
        ctx.drawImage(sp, Math.round(-w / 2), y + 10 - h, w, h);
        ctx.restore();
      });
      const obstacle = window.OBSTACLES && window.OBSTACLES[ent.kind];
      if (obstacle && obstacle.tag && Math.hypot(ent.x - p.x, ent.y - p.y) < 120 && missingTool(ent)) labels.push([`${obstacle.tag} GEREKLİ`, x, y - h + 4, '#FCA5A5']);
      if (ent.kind === 'thorn_barrier') labels.push(['TAŞ BALTA GEREKLİ', x, y - 28, '#FCA5A5']);
      if (ent.kind === 'granite_blocker') labels.push(['SV.3 DEMİR KAZMA', x, y - 34, '#FCA5A5']);
    }
    // Hasar çubuğu
    const info = hitInfo.get(ent);
    if (info && info.until > t && ent.hp > 0) labels.push(['bar', ent.x, ent.y - 30, ent.hp / info.max]);
  }

  // Şelale yazısı yamaç kayalarının üstünde görünsün
  if (isl === 0 && visible({ x: 1788, y: 700 })) labels.push(['KAYNAK ŞELALE', 1788, 678, '#BAE6FD', 15]);

  // Mağara girişi
  if (isl === 0 && visible({ x: 640, y: 330 })) {
    add(365, 640, 0, () => {
      ctx.save();
      if (behind(640, 365, 100, 140)) ctx.globalAlpha = 0.55;
      ctx.drawImage(caveHill(), 520, 218);
      if (!state.graniteBroken) {
        ctx.drawImage(Sprites.rock_stone, 618, 348);
        ctx.drawImage(Sprites.rock_stone, 638, 352);
      }
      for (let i = 0; i < 5; i++) { // eşikten sızan soğuk sis
        const fxp = 640 + Math.sin(t * 0.5 + i * 1.8) * 26;
        ctx.globalAlpha = 0.28 + Math.sin(t * 0.9 + i) * 0.08;
        ctx.drawImage(puff, fxp - 26, 344 + (i % 3) * 6, 52, 24);
      }
      ctx.restore();
    });
    labels.push(['MAĞARA', 640, 226, '#FEF08A', 15]);
  }

  for (const b of worldBuildings[isl]) {
    if (!visible(b)) continue;
    if (b.type === 'campfire') {
      add(b.y + 9, b.x, 36, () => {
        ctx.drawImage(Sprites.built_campfire, b.x - 15, b.y - 13);
        drawFlame(b.x, b.y + 4, t, b.x, 1.25);
      });
      if (Math.random() < dt * 8) burst(b.x, b.y - 8, ['#FDBA74', '#FDE047', '#F97316'], 1, { speed: 10, lift: 26, gravity: -12, life: 1.1, size: 1.5 });
      lights.push({ wx: b.x, wy: b.y - 4, r: 135 * flicker(t, b.x), glow: '255,140,40', power: 0.3 });
    } else if (b.type === 'shelter') {
      add(b.y + 10, b.x, 62, () => {
        ctx.save();
        if (behind(b.x, b.y + 10, 24, 42)) ctx.globalAlpha = 0.55;
        ctx.drawImage(Sprites.built_shelter, b.x - 26, b.y - 35);
        ctx.restore();
      });
      lights.push({ wx: b.x, wy: b.y, r: 62 * flicker(t, b.y), glow: '255,180,90', power: 0.16 });
    } else if (b.type === 'furnace') {
      add(b.y + 9, b.x, 36, () => { ctx.drawImage(Sprites.built_furnace, b.x - 14, b.y - 19); drawFlame(b.x, b.y + 4, t, b.y, 0.65); });
      lights.push({ wx: b.x, wy: b.y, r: 80 * flicker(t, b.x + 3), glow: '255,110,30', power: 0.22 });
    }
  }

  for (const m of worldMobs[isl]) {
    if (!visible(m)) continue;
    const sp = Sprites[m.kind];
    if (!sp) continue;
    const shaking = shakes.get(m) > t ? Math.sin(t * 80) * 2.5 : 0;
    const hop = m.kind === 'mob_rabbit' ? Math.max(0, Math.sin(m.timer * 8)) * 3 : Math.abs(Math.sin(t * 6 + m.homeX)) * 1;
    add(m.y + 8, m.x, sp.width + 4, () => ctx.drawImage(sp, Math.round(m.x - sp.width / 2 + shaking), m.y + 9 - sp.height - hop));
    const info = hitInfo.get(m);
    if (info && info.until > t && m.hp > 0) labels.push(['bar', m.x, m.y - 18, m.hp / info.max]);
  }

  add(p.y + 8, p.x, 30, () => {
    drawPlayer(ctx, p.x, p.y, p.dir, p.walkFrame, p.swingTimer);
    if (torchOn()) drawFlame(p.x - p.dir * 11, p.y - 17, t, 5, 0.55);
  });

  // 4) Gölgeler, ardından arkadan öne nesneler
  list.sort((a, b) => a.baseY - b.baseY);
  // Yavaş cihazda duvar kayalıklarının gölgesi atlanır (küçük gölgeler kalır)
  list.forEach(o => { if (o.shadowW && !(window.dusukEfekt && o.shadowW < 60)) shadow(o.x, o.shadowY - 1, o.shadowW); });
  list.forEach(o => o.draw());
  if (window.drawOverlay) window.drawOverlay(ctx, isl, t); // hikâye ışıkları (hikaye.js)
  if (state.victory) ctx.drawImage(Sprites.built_radio, p.x - 45, p.y - 35);

  labels.forEach(([text, x, y, extra, size]) => {
    if (text === 'bar') {
      px(ctx, '#12100E', x - 13, y - 1, 26, 5);
      px(ctx, '#F97316', x - 12, y, Math.round(24 * clamp(extra, 0, 1)), 3);
    } else label(text, x, y, extra, size);
  });

  // 5) Etkileşim işareti: yeşil = yapılabilir, kırmızı = alet eksik
  const target = state.nearestTarget;
  if (target) {
    const ent = worldEntities[isl].find(e => e.x === target.x && e.y === target.y);
    const color = ent && missingTool(ent) ? '#F87171' : '#86EFAC';
    ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.ellipse(target.x, target.y + 8, 15 + Math.sin(t * 6) * 1.5, 6, 0, 0, TAU); ctx.stroke();
    const my = target.y - (ent && ent.kind.startsWith('tree') ? 54 : 30) + Math.sin(t * 5) * 2;
    px(ctx, '#12100E', target.x - 6, my - 10, 13, 13); px(ctx, color, target.x - 5, my - 9, 11, 11);
    label('E', target.x + 0.5, my, '#FFFFFF', 12);
  }
  drawParticles();
  if (window.drawEffects) window.drawEffects(ctx, false);
  drawFog(t);
  state.floatingTexts.forEach(f => label(f.txt, f.x, f.y, f.color, 13));
  ctx.restore();

  // 6) Atmosfer: gün ışığı tonu, gece karanlığı, ışık haleleri
  const hour = state.timeMinutes / 60;
  const warm = Math.max(0, 1 - Math.abs(hour - 18.3) / 1.8, 1 - Math.abs(hour - 6.2) / 1.5);
  if (warm > 0) { ctx.fillStyle = `rgba(255,128,48,${warm * 0.16})`; ctx.fillRect(0, 0, W, H); }
  const weather = ISLANDS[isl].weather !== 'clear' ? ISLANDS[isl].weather : state.weatherState;
  if (weather !== 'clear') { ctx.fillStyle = weather === 'snow' ? 'rgba(150,190,225,0.12)' : 'rgba(25,45,85,0.2)'; ctx.fillRect(0, 0, W, H); }

  const dark = darknessAt(state.timeMinutes);
  const torch = torchOn();
  const screen = lights.map(l => ({ x: originX + l.wx * Z, y: originY + l.wy * Z, r: l.r * Z, glow: l.glow, power: l.power * (0.3 + dark * 0.7) }));
  screen.push({
    x: originX + p.x * Z, y: originY + (p.y - 8) * Z,
    r: (torch ? 180 * flicker(t, 1) : 110) * Z, // ay ışığında bile çevre seçilir
    glow: torch && dark > 0.05 ? '255,150,50' : null, power: 0.2 * dark
  });
  drawLighting(W, H, '6,14,40', dark * 0.62, screen);

  const misty = isl === 2 ? 0.55 : (hour >= 5 && hour < 8 ? 0.3 : 0);
  if (misty) {
    ctx.globalAlpha = misty;
    for (let i = 0; i < 7; i++) {
      const size = Math.max(W, H) * (0.35 + hash(i, 3, 96) * 0.25);
      const x = ((hash(i, 1, 96) * (W + size) + t * (9 + i * 2)) % (W + size)) - size;
      ctx.drawImage(puff, x, hash(i, 2, 96) * H - size / 3, size, size * 0.55);
    }
    ctx.globalAlpha = 1;
  }
  drawWeather(W, H, weather, t, dt);
}

// =====================================================
// H. MAĞARA İÇİ
// =====================================================
let caveBase = null;
const isWall = (gx, gy) => !caveGrid[gy] || caveGrid[gy][gx] === undefined || caveGrid[gy][gx] === 1 || caveGrid[gy][gx] === 3;

function texture(g, x0, y0, w, h, colors, seed) {
  for (let y = y0; y < y0 + h; y += 2) {
    for (let x = x0; x < x0 + w; x += 2) {
      const v = clamp(noise(x, y, 11, seed) * 1.7 - 0.35 + (hash(x, y, seed + 1) - 0.5) * 0.45, 0, 0.999);
      px(g, colors[Math.floor(v * colors.length)], x, y, 2, 2);
    }
  }
}
function cone(g, x, y, w, h, up) {
  for (let i = 0; i < h; i++) {
    const cw = Math.max(1, Math.round(w * (1 - i / h)));
    const cy = up ? y - i : y + i;
    px(g, '#566074', x - Math.floor(cw / 2), cy, cw, 1);
    px(g, '#8591A8', x - Math.floor(cw / 2), cy, 1, 1);
  }
}
function bones(g, x, y) {
  const c = '#D8D2C0', d = '#8F8878';
  px(g, c, x, y, 9, 7); px(g, c, x + 1, y + 7, 7, 2); px(g, '#16151B', x + 1, y + 2, 2, 3); px(g, '#16151B', x + 6, y + 2, 2, 3);
  for (let i = 0; i < 4; i++) { px(g, c, x + 12 + i * 4, y + 3, 2, 9 - i); px(g, d, x + 12 + i * 4, y + 12 - i, 2, 1); }
  px(g, c, x + 2, y + 16, 22, 2); px(g, c, x, y + 15, 3, 4); px(g, c, x + 23, y + 15, 3, 4);
}

function buildCaveBase() {
  const c = newCanvas(CAVE_W * TILE, CAVE_H * TILE), g = c.getContext('2d');
  texture(g, 0, 0, c.width, c.height, ['#252A36', '#2D3341', '#353C4C', '#3E4658'], 120);
  for (let i = 0; i < 520; i++) {
    const x = hash(i, 1, 121) * c.width, y = hash(i, 2, 121) * c.height, r = hash(i, 3, 121);
    if (r < 0.22) crack(g, x, y, i, '#141821', 8 + (i % 10));
    else if (r < 0.7) { px(g, '#161A23', x, y + 2, 4, 1); px(g, '#59637A', x, y, 4, 2); px(g, '#7C879E', x, y, 2, 1); }
    else if (r < 0.75) { // su birikintisi
      g.fillStyle = 'rgba(40,90,130,0.55)'; g.beginPath(); g.ellipse(x, y, 9, 4, 0, 0, TAU); g.fill();
      px(g, 'rgba(190,230,255,0.6)', x - 4, y - 1, 5, 1);
    }
  }
  for (let gy = 0; gy < CAVE_H; gy++) {
    for (let gx = 0; gx < CAVE_W; gx++) {
      const x = gx * TILE, y = gy * TILE;
      if (!isWall(gx, gy)) {
        if (isWall(gx, gy - 1)) { const s = g.createLinearGradient(0, y, 0, y + 15); s.addColorStop(0, 'rgba(0,0,0,0.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(x, y, TILE, 15); }
        if (isWall(gx - 1, gy) && hash(gx, gy, 130) > 0.55) cone(g, x + 6, y + TILE - 6, 7, 11 + Math.floor(hash(gx, gy, 131) * 7), true);
        if (isWall(gx + 1, gy) && hash(gx, gy, 132) > 0.65) cone(g, x + TILE - 7, y + 24, 6, 10, true);
        continue;
      }
      texture(g, x, y, TILE, TILE, ['#10131B', '#151923', '#1B202C', '#232938'], 140);
      if (!isWall(gx, gy + 1)) {
        // Ön yüz: katmanlı kaya, nem izleri, yosun, sarkıtlar
        const fy = y + 16;
        texture(g, x, fy, TILE, TILE - 16, ['#3A4152', '#485064', '#566076', '#69748B'], 150);
        for (let s = 0; s < 3; s++) px(g, 'rgba(10,12,18,0.5)', x, fy + 7 + s * 8 + Math.round(hash(gx, s, 151) * 3), TILE, 1);
        for (let s = 0; s < 3; s++) {
          const wx = x + 4 + Math.floor(hash(gx * 5 + s, gy, 152) * 34), len = 8 + Math.floor(hash(gx, gy + s, 153) * 18);
          px(g, 'rgba(25,45,70,0.55)', wx, fy + 2, 3, len); px(g, 'rgba(150,200,235,0.45)', wx, fy + 2, 1, len);
        }
        px(g, '#8591A8', x, fy, TILE, 1);
        for (let s = 0; s < TILE; s += 3) {
          if (noise(x + s, y, 13, 154) > 0.56) px(g, hash(s, gx, 155) > 0.5 ? '#4E7A44' : '#35592F', x + s, fy - 1, 3, 2 + Math.floor(hash(s, gy, 156) * 4));
        }
        if (hash(gx, gy, 157) > 0.45) cone(g, x + 8 + Math.floor(hash(gx, gy, 158) * 28), fy + 1, 6, 9 + Math.floor(hash(gx, gy, 159) * 9), false);
        px(g, '#0A0C12', x, y + TILE - 2, TILE, 2);
      }
      if (!isWall(gx - 1, gy)) px(g, '#4A5368', x, y, 2, TILE);
      if (!isWall(gx + 1, gy)) px(g, '#2B3242', x + TILE - 2, y, 2, TILE);
      if (!isWall(gx, gy - 1)) px(g, '#414A5E', x, y, TILE, 2);
    }
  }
  // Ana ada mağarasının çevresel hikayesi: eski kamp, gün çizgileri, kemikler, sandık, yön işareti
  let x = 2 * TILE + 8, y = 5 * TILE + 14;
  const anaMagara = !window.aktifMagara || window.aktifMagara() === 0;
  if (anaMagara) {
  g.fillStyle = '#17141A'; g.beginPath(); g.ellipse(x + 13, y + 10, 14, 8, 0, 0, TAU); g.fill();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; px(g, '#7B8390', x + 11 + Math.cos(a) * 15, y + 8 + Math.sin(a) * 9, 5, 4); }
  px(g, '#3A2A20', x + 5, y + 9, 17, 3); px(g, '#241A14', x + 10, y + 4, 4, 13); px(g, '#6B6660', x + 9, y + 8, 7, 2);
  px(g, '#6E3B30', x + 29, y - 6, 8, 24); px(g, '#9A5A45', x + 29, y - 6, 8, 5);
  x = 2 * TILE + 7; y = 6 * TILE + 24;
  for (let i = 0; i < 17; i++) {
    const tx = x + (i % 9) * 4, ty = y + Math.floor(i / 9) * 9;
    if (i % 5 === 4) px(g, '#D6D3C4', tx - 14, ty + 3, 15, 1); else px(g, '#D6D3C4', tx, ty, 1, 7);
  }
  bones(g, 16 * TILE + 9, 5 * TILE + 14);
  bones(g, 3 * TILE + 10, 11 * TILE + 12);
  x = 8 * TILE + 8; y = 9 * TILE + 14;
  px(g, '#4A2F18', x, y, 22, 18); px(g, '#7A5128', x + 2, y + 2, 18, 5); px(g, '#7A5128', x + 2, y + 10, 18, 5);
  px(g, '#16151B', x + 13, y + 2, 7, 8); px(g, '#7A5128', x + 25, y + 15, 12, 3); px(g, '#7A5128', x - 6, y + 19, 10, 3);
  x = 12 * TILE + 14; y = 7 * TILE + 22;
  px(g, '#B9A46A', x, y, 16, 2); px(g, '#B9A46A', x + 12, y - 3, 2, 8); px(g, '#B9A46A', x + 15, y - 1, 2, 4);
  }
  // Çıkış: gün ışığı ve merdiven
  x = TILE; y = TILE;
  px(g, '#E8C468', x + 9, y + 3, 26, 38); px(g, '#FFF1B8', x + 13, y + 6, 18, 32);
  px(g, '#5A3517', x + 14, y + 4, 3, 38); px(g, '#5A3517', x + 28, y + 4, 3, 38);
  for (let i = 0; i < 6; i++) px(g, '#8A5A2B', x + 14, y + 8 + i * 6, 17, 2);
  return c;
}

// Girişten yürüme mesafesi (karo): ışık içeri doğru kademeli azalır
function depthMap() {
  const depth = caveGrid.map(row => row.map(() => -1));
  const queue = [[1, 1]];
  depth[1][1] = 0;
  while (queue.length) {
    const [x, y] = queue.shift();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      if (!isWall(nx, ny) && depth[ny][nx] < 0) { depth[ny][nx] = depth[y][x] + 1; queue.push([nx, ny]); }
    });
  }
  return depth;
}
let caveDepth = depthMap();
// Başka mağaraya girilince veya duvar açılınca zemin ve ışık haritası yeniden kurulur
window.magaraDegisti = () => { caveBase = null; caveDepth = depthMap(); };
let caveAmbient = 0.2;
window.magaraKaranligi = () => caveAmbient; // test için

// Işık ışınları duvara çarpınca durur; duvar yüzü aydınlansın diye içine biraz girer
function visibility(x, y, radius) {
  const points = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TAU, dx = Math.cos(a), dy = Math.sin(a);
    let d = 0, inside = 0;
    while (d < radius) {
      d += 6;
      if (isWall(Math.floor((x + dx * d) / TILE), Math.floor((y + dy * d) / TILE))) {
        inside += 6;
        if (inside >= 26) break;
      } else if (inside > 0) break;
    }
    points.push([x + dx * d, y + dy * d]);
  }
  return points;
}

const exploreCanvas = newCanvas(CAVE_W, CAVE_H), exploreCtx = exploreCanvas.getContext('2d');
let dripTimer = 2;
function drawCave(t, dt) {
  const W = canvas.width, H = canvas.height, Z = 1.9, cp = state.cavePlayer, p = state.player;
  if (!caveBase) caveBase = buildCaveBase();
  const sx = (Math.random() - 0.5) * fx.shake, sy = (Math.random() - 0.5) * fx.shake;
  const originX = Math.round(W / 2 - cp.px * Z + sx), originY = Math.round(H / 2 - cp.py * Z + sy);
  const seen = (x, y) => { const row = caveExplored[Math.floor(y / TILE)]; return !!(row && row[Math.floor(x / TILE)]); };
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#05070C'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(originX, originY);
  ctx.scale(Z, Z);
  ctx.drawImage(caveBase, 0, 0);

  const list = [];
  const lights = [{ wx: 1.5 * TILE, wy: 1.5 * TILE, r: 150, glow: '150,200,255', power: 0.18, poly: visibility(1.5 * TILE, 1.5 * TILE, 150) }];
  caveNodes.forEach(n => {
    if (!caveExplored[n.gy][n.gx] || !Sprites[n.kind]) return;
    const cx = (n.gx + 0.5) * TILE, cy = (n.gy + 0.5) * TILE;
    const shaking = shakes.get(n) > t ? Math.sin(t * 70) * 2 : 0;
    list.push({ baseY: cy + 10, draw: () => {
      shadow(cx, cy + 10, 38);
      ctx.drawImage(Sprites[n.kind], cx - 13 + shaking, cy - 11);
      if (Math.sin(t * 2.4 + n.gx) > 0.75) px(ctx, '#FFFFFF', cx - 3 + (n.gy % 5), cy - 5, 2, 2);
      const info = hitInfo.get(n);
      if (info && info.until > t) { px(ctx, '#12100E', cx - 13, cy - 19, 26, 5); px(ctx, '#38BDF8', cx - 12, cy - 18, Math.round(24 * clamp(n.hp / info.max, 0, 1)), 3); }
    } });
    if (n.kind === 'rock_quartz') lights.push({ wx: cx, wy: cy, r: 60 * flicker(t * 0.4, n.gx), glow: '120,220,255', power: 0.22 });
    if (n.kind === 'rock_copper') lights.push({ wx: cx, wy: cy, r: 32, glow: '255,140,60', power: 0.12 });
  });
  caveBats.forEach(b => {
    if (!seen(b.px, b.py)) return;
    const flap = 0.65 + Math.abs(Math.sin(t * 11 + b.px)) * 0.5, hover = Math.sin(t * 3 + b.py) * 4;
    list.push({ baseY: b.py + 8, draw: () => {
      shadow(b.px, b.py + 12, 20);
      ctx.drawImage(Sprites.mob_bat, b.px - 12 * flap, b.py - 12 + hover, 24 * flap, 16);
    } });
  });
  const torch = torchOn();
  list.push({ baseY: cp.py + 8, draw: () => {
    shadow(cp.px, cp.py + 8, 30);
    drawPlayer(ctx, cp.px, cp.py, p.dir, p.walkFrame, p.swingTimer);
    if (torch) drawFlame(cp.px - p.dir * 11, cp.py - 17, t, 5, 0.55);
  } });
  list.sort((a, b) => a.baseY - b.baseY).forEach(o => o.draw());

  // Nemli duvar parıltıları
  for (let i = 0; i < 110; i++) {
    const x = hash(i, 1, 170) * CAVE_W * TILE, y = hash(i, 2, 170) * CAVE_H * TILE;
    const a = Math.sin(t * (1 + hash(i, 3, 170) * 2) + i * 4);
    if (a > 0.82 && isWall(Math.floor(x / TILE), Math.floor(y / TILE)) && seen(x, y)) px(ctx, `rgba(200,235,255,${(a - 0.82) * 5})`, x, y, 2, 2);
  }
  // Damlalar
  dripTimer -= dt;
  if (dripTimer <= 0) {
    dripTimer = 1.2 + Math.random() * 2.8;
    const x = cp.px + (Math.random() - 0.5) * 150, y = cp.py + (Math.random() - 0.5) * 90;
    if (!isWall(Math.floor(x / TILE), Math.floor(y / TILE))) burst(x, y, ['#BAE6FD', '#7DD3FC'], 5, { speed: 18, lift: 12, life: 0.35, size: 1.5 });
    drip();
  }
  drawParticles();
  if (window.drawEffects) window.drawEffects(ctx, true);
  // Yerde süzülen sis
  for (let i = 0; i < 14; i++) {
    const x = (hash(i, 1, 171) * CAVE_W * TILE + Math.sin(t * 0.25 + i) * 40);
    const y = hash(i, 2, 171) * CAVE_H * TILE + Math.cos(t * 0.2 + i) * 14;
    ctx.globalAlpha = 0.13;
    ctx.drawImage(puff, x - 55, y - 25, 110, 50);
  }
  ctx.globalAlpha = 1;
  // Keşfedilmemiş karolar yumuşak kenarlı karanlık
  const img = exploreCtx.createImageData(CAVE_W, CAVE_H);
  for (let gy = 0; gy < CAVE_H; gy++) {
    for (let gx = 0; gx < CAVE_W; gx++) {
      const k = (gy * CAVE_W + gx) * 4;
      img.data[k] = 5; img.data[k + 1] = 7; img.data[k + 2] = 12; img.data[k + 3] = caveExplored[gy][gx] ? 0 : 255;
    }
  }
  exploreCtx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(exploreCanvas, 0, 0, CAVE_W * TILE, CAVE_H * TILE);
  ctx.imageSmoothingEnabled = false;
  state.floatingTexts.forEach(f => { if (Math.hypot(f.x - cp.px, f.y - cp.py) < 200) label(f.txt, f.x, f.y, f.color, 13); });
  ctx.restore();

  // Girişte gün ışığı sürer; derine indikçe ortam yavaşça kararır
  const row = caveDepth[Math.floor(cp.py / TILE)];
  const depthTiles = row ? Math.max(0, row[Math.floor(cp.px / TILE)]) : 0;
  const targetDark = clamp(0.18 + ((depthTiles - 2) / 12) * 0.74, 0.18, 0.92);
  caveAmbient += (targetDark - caveAmbient) * Math.min(1, dt * 2);
  const playerRadius = (torch ? 215 * flicker(t, 2) : 100);
  lights.push({ wx: cp.px, wy: cp.py, r: playerRadius, glow: torch ? '255,140,45' : null, power: 0.15, poly: visibility(cp.px, cp.py, playerRadius) });
  lights.push({ wx: cp.px, wy: cp.py - 6, r: 46, glow: null, power: 0 });
  drawLighting(W, H, '2,4,10', caveAmbient, lights.map(l => ({
    x: originX + l.wx * Z, y: originY + l.wy * Z, r: l.r * Z, glow: l.glow, power: l.power,
    poly: l.poly && l.poly.map(([x, y]) => [originX + x * Z, originY + y * Z])
  })));
}

// =====================================================
// I. DURUM İZLEME: HASAR, UYARILAR, VURUŞ ETKİSİ, ADIM
// =====================================================
let lastHearts = null, lastStep = 0, lastMobs = [], lastScene = '';
const warned = {};
const WARNINGS = [
  { key: 'hunger', el: 'hunger-val', limit: 20, text: '🍖 Çok acıktın! Mantar, böğürtlen veya pişmiş et ye.' },
  { key: 'thirst', el: 'thirst-val', limit: 20, text: '💧 Susuzluk tehlikeli! Kaynak şelalesine git ya da matara kullan.' },
  { key: 'temp', el: 'temp-val', limit: 40, text: '🥶 Üşüyorsun! Kamp ateşine yaklaş.' }
];

function watch(t, dt) {
  if (lastHearts !== null && state.hearts < lastHearts) {
    fx.damage = 1; shakeScreen(9);
    noiseHit('lowpass', 420, 0.25, 0.25, false);
  }
  lastHearts = state.hearts;
  for (const w of WARNINGS) {
    const value = state[w.key], low = value <= w.limit;
    document.getElementById(w.el).parentElement.classList.toggle('gfx-warn', low);
    if (low && !warned[w.key] && state.storyDone) { warned[w.key] = true; showToast(w.text); }
    else if (value > w.limit + 12) warned[w.key] = false;
  }
  document.getElementById('hearts-container').classList.toggle('gfx-warn', state.hearts <= 2);

  // Canlılar ve mağara damarları: can azaldıysa veya yok olduysa efekt
  const scene = state.inCave ? 'cave' : 'island' + state.currentIsland;
  const mobs = state.inCave ? [...caveNodes, ...caveBats] : worldMobs[state.currentIsland];
  const current = mobs.map(m => ({ ref: m, hp: m.hp }));
  if (scene === lastScene) {
    for (const old of lastMobs) {
      const m = old.ref;
      const x = m.gx !== undefined ? (m.gx + 0.5) * TILE : (m.px !== undefined ? m.px : m.x);
      const y = m.gy !== undefined ? (m.gy + 0.5) * TILE : (m.py !== undefined ? m.py : m.y);
      const colors = m.gx !== undefined ? ['#CBD5E1', '#64748B', '#38BDF8'] : ['#EF4444', '#FCA5A5', '#7F1D1D'];
      const gone = !mobs.includes(m);
      if (gone || m.hp < old.hp) {
        burst(x, y - 6, colors, gone ? 22 : 8, { speed: gone ? 80 : 55 });
        shakes.set(m, t + 0.25); shakeScreen(gone ? 6 : 3);
        const info = hitInfo.get(m) || { max: old.hp };
        info.until = t + 2.5; hitInfo.set(m, info);
      }
    }
  } else particles = [];
  lastScene = scene; lastMobs = current;

  const step = Math.floor(state.player.walkFrame / Math.PI);
  if (state.storyDone && state.player.walkFrame > 0 && step !== lastStep && !document.querySelector('.modal-mask.open')) {
    footstep();
    if (!state.inCave) burst(state.player.x - state.player.dir * 4, state.player.y + 8, [ISLANDS[state.currentIsland].cold ? '#FFFFFF' : 'rgba(214,190,140,0.8)'], state.sprinting ? 4 : 2, { speed: 14, lift: 10, life: 0.35, gravity: 40 });
  }
  lastStep = step;
  updateParticles(dt);
  fx.shake = Math.max(0, fx.shake - dt * 28);
  fx.damage = Math.max(0, fx.damage - dt * 1.6);
  fx.flash = Math.max(0, fx.flash - dt * 1.8);
}

// =====================================================
// J. ANA ÇİZİM VE MEVCUT FONKSİYONLARA BAĞLANTI
// =====================================================
const originalRender = render;
let lastFrame = 0, miniTimer = 0;
function frame() {
  const t = nowSec(), dt = clamp(t - lastFrame, 0, 0.05);
  lastFrame = t;
  watch(t, dt);
  if (state.inCave) drawCave(t, dt); else drawWorld(t, dt);

  const W = canvas.width, H = canvas.height;
  drawVignette(W, H);
  if (state.temp <= 40) edgeTint(W, H, '120,190,255', 0.25 + (40 - state.temp) / 90);
  if (state.hearts <= 2) edgeTint(W, H, '150,0,0', 0.28 + Math.sin(t * 5) * 0.1);
  else if (state.hunger <= 20 || state.thirst <= 20) edgeTint(W, H, '170,110,0', 0.22);
  if (fx.damage > 0) edgeTint(W, H, '220,20,20', fx.damage * 0.7);
  if (fx.flash > 0) { ctx.fillStyle = `rgba(225,240,255,${fx.flash})`; ctx.fillRect(0, 0, W, H); }

  // Mini harita her karede değil, saniyede 5 kez çizilir
  miniTimer -= dt;
  if (miniTimer <= 0) { miniTimer = 0.2; if (state.inCave) renderCaveMinimap(); else renderOverworldMinimap(); }
  updateAudio(dt);
}
render = function () {
  try { frame(); } catch (err) {
    console.error('grafik.js devre dışı, eski çizime dönüldü:', err);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    render = originalRender;
  }
};

const baseInitSprites = initSprites;
initSprites = function () { baseInitSprites(); buildSprites(); };

// Dünya nesnelerine vuruş: sallanma, kıymık, hasar çubuğu
const baseHandleEntity = handleWorldEntity;
handleWorldEntity = function (ent, list, idx) {
  const hp = ent.hp, vines = ent.vines, berries = ent.berries, count = list.length;
  baseHandleEntity(ent, list, idx);
  const t = nowSec();
  const changed = ent.hp !== hp || ent.vines !== vines || ent.berries !== berries || list.length < count;
  if (!changed) { shakes.set(ent, t + 0.15); return; } // işlem sesleri ses.js'te
  const gone = list.length < count;
  burst(ent.x, ent.y - 10, PARTICLE_COLORS[ent.kind] || ['#CBD5E1', '#64748B', '#FDE047'], gone ? 22 : 9, { speed: gone ? 85 : 55 });
  if (hp !== undefined) {
    shakes.set(ent, t + 0.28); shakeScreen(gone ? 5 : 2.5);
    const info = hitInfo.get(ent) || { max: hp };
    info.until = t + 2.5; hitInfo.set(ent, info);
  } else shakes.set(ent, t + 0.2);
};

// Yapıların yanında ipucu
const baseContext = updateContextBanner;
updateContextBanner = function () {
  baseContext();
  if (state.nearestTarget) return;
  const p = state.player;
  const b = worldBuildings[state.currentIsland].find(o => Math.hypot(p.x - o.x, p.y - o.y) < 55);
  if (!b) return;
  const info = {
    shelter: ['⛺', '[E / Dokun] Barınağa Gir ve Uyu', 'GİR'],
    furnace: ['🔥', '[E / Dokun] Taş Ocakta Külçe Erit', 'ERİT'],
    campfire: ['🔥', 'Kamp Ateşi: ısınıyorsun, et pişirebilirsin (C)', 'KULLAN']
  }[b.type];
  if (!info) return;
  document.getElementById('interact-banner').style.display = 'flex';
  setText('interact-icon', info[0]);
  setText('interact-text', info[1]);
  setText('main-btn-label', info[2]);
};

// Mağarada duruma göre ipucu
const baseUpdate = update;
update = function (dt) {
  baseUpdate(dt);
  if (!state.inCave || !state.storyDone) return;
  const cp = state.cavePlayer;
  const tile = caveGrid[Math.floor(cp.py / TILE)][Math.floor(cp.px / TILE)];
  const bat = caveBats.some(b => Math.hypot(b.px - cp.px, b.py - cp.py) < 48);
  const node = caveNodes.find(n => Math.hypot((n.gx + 0.5) * TILE - cp.px, (n.gy + 0.5) * TILE - cp.py) < 52);
  const info = tile === 2 ? ['☀️', '[E / Dokun] Mağaradan Çık', 'ÇIK']
    : bat ? ['🦇', '[E / Dokun] Yarasaya Saldır', 'VUR']
    : node ? ['⛏️', `[E / Dokun] ${ITEMS[node.drop].name} Damarını Kaz`, 'KAZ']
    : ['🕯️', torchOn() ? 'Mağarayı Keşfet' : 'Derinler karanlık: meşaleni yak (F)', 'KULLAN'];
  // Saniyede 10 kez yenilenir; metin değişmediyse ekrana yeniden yazılmaz
  if (!state.bannerTick) return;
  setText('interact-icon', info[0]);
  setText('interact-text', info[1]);
  setText('main-btn-label', info[2]);
};

// Üst bar: yalnızca değer değişince yeniden kur, artan eşya yuvasını parlat
const baseHUD = updateHUD;
let hudSignature = '';
const lastQty = {};
updateHUD = function () {
  const signature = JSON.stringify([state.hearts, state.maxHearts, Math.round(state.hunger), Math.round(state.thirst), Math.round(state.temp),
    state.level, state.day, state.seasonIdx, state.weatherState, state.currentIsland, getExploredPercent(state.currentIsland), state.questIdx,
    (state.inv.detector || 0) > 0, state.selectedSlot, state.hotbar, state.hotbar.map(k => state.inv[k] || 0)]);
  if (signature === hudSignature) return;
  hudSignature = signature;
  baseHUD();
  const slots = document.querySelectorAll('#hotbar-5 .h-slot');
  state.hotbar.forEach((k, i) => {
    const qty = state.inv[k] || 0;
    if (slots[i] && lastQty[k] !== undefined && qty > lastQty[k]) slots[i].classList.add('gfx-pulse');
    lastQty[k] = qty;
  });
};

// Üretim penceresi: neden üretilemediğini yaz
const baseDetail = renderDetail;
renderDetail = function (k) {
  baseDetail(k);
  const it = ITEMS[k];
  if (!it || !it.reqs || curCat === 'inv' || canCraft(k)) return;
  const reasons = [];
  if (ownsPermanent(k)) reasons.push('Kalıcı ekipman: zaten sahipsin');
  else if (it.isBuilding && state.built[it.isBuilding]) reasons.push('Zaten inşa edildi');
  else if (it.isRaft && state.hasRaft) reasons.push('Tekne zaten hazır');
  else {
    if (it.reqLevel && state.level < it.reqLevel) reasons.push(`Seviye ${it.reqLevel} gerekli (şu an ${state.level})`);
    if (it.reqFurnace && !state.built.furnace) reasons.push('Önce Taş Ocak kur');
    if (it.reqCampfire && !state.built.campfire) reasons.push('Önce Kamp Ateşi kur');
    const missing = Object.entries(it.reqs).filter(([m, q]) => (state.inv[m] || 0) < q)
      .map(([m, q]) => `${q - (state.inv[m] || 0)} ${ITEMS[m].name}`);
    if (missing.length) reasons.push('Eksik: ' + missing.join(', '));
  }
  document.getElementById('craft-max-note').textContent = reasons.join(' • ');
};

// Üretim geri bildirimi ve yapıların üst üste binmesini önleme
function placeBuilding(b) {
  const isl = state.currentIsland, p = state.player;
  const spots = [[48, 8], [-48, 8], [0, 56], [0, -52], [72, 44], [-72, 44], [72, -40], [-72, -40], [104, 8], [-104, 8]];
  const free = (x, y) => onIslandLand(isl, x, y, 26)
    && !(isl === 0 && y > 780 && Math.abs(x - riverCenterX(y)) < 62)
    && !worldBuildings[isl].some(o => o !== b && Math.hypot(o.x - x, o.y - y) < 50)
    && !worldEntities[isl].some(e => Math.hypot(e.x - x, e.y - y) < 32);
  const spot = spots.find(([dx, dy]) => free(p.x + dx, p.y + dy));
  if (spot) { b.x = p.x + spot[0]; b.y = p.y + spot[1]; }
}
const craftButton = document.getElementById('btn-do-craft');
let craftBefore = null;
const craftSnapshot = () => JSON.stringify([state.inv, state.built, state.hasRaft, state.victory]);
craftButton.addEventListener('click', () => {
  craftBefore = { data: craftSnapshot(), buildings: worldBuildings[state.currentIsland].length };
}, true);
craftButton.addEventListener('click', () => {
  if (!craftBefore || craftBefore.data === craftSnapshot()) return;
  const list = worldBuildings[state.currentIsland];
  if (list.length > craftBefore.buildings) {
    const b = list[list.length - 1];
    placeBuilding(b);
    burst(b.x, b.y - 8, ['#FDE047', '#D7CCC8', '#86EFAC'], 30, { speed: 90, spread: 24 });
    saveGame();
  } else burst(state.player.x, state.player.y - 18, ['#FDE047', '#FFFFFF', '#86EFAC'], 16);
  const icon = document.getElementById('det-icon');
  icon.classList.remove('gfx-pulse'); void icon.offsetWidth; icon.classList.add('gfx-pulse');
});

const style = document.createElement('style');
style.textContent = `
  @keyframes gfxPulse { 0% { transform: scale(1); } 40% { transform: scale(1.18); box-shadow: 0 0 14px #FACC15; } 100% { transform: scale(1); } }
  @keyframes gfxWarn { from { background-color: transparent; } to { background-color: #F87171; } }
  .gfx-pulse { animation: gfxPulse 0.45s ease-out; }
  .gfx-warn { animation: gfxWarn 0.7s infinite alternate; border-radius: 4px; }
  @media (prefers-reduced-motion: reduce) { .gfx-pulse { animation: none; } .gfx-warn { animation: none; background-color: #FCA5A5; } }
`;
document.head.appendChild(style);
})();
