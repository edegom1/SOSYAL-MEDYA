/*
 * Dünya durumu: doğal kaya/çalı kümeleri, kaynakların süreli yenilenmesi ve
 * eski kayıtların yeni düzene geçişi. engeller.js'ten sonra, grafik.js'ten önce yüklenir.
 *
 * Zaman ölçüsü oyun takvimidir (gün + saat). Uygulama kapalıyken ilerlemez;
 * cihaz saatini değiştirmek yenilenmeyi hızlandırmaz. Barınakta uyumak takvimi ilerletir.
 */
(function () {
'use strict';

const HASAT = Object.keys(ICERIK.yenilenme).filter(k => k !== 'kume');
const kopya = o => JSON.parse(JSON.stringify(o));
const uzaklik = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Metinden sabit tohum ve tekrarlanabilir rastgele sayı üreteci
function tohum(metin) {
  let h = 2166136261;
  for (let i = 0; i < metin.length; i++) h = Math.imul(h ^ metin.charCodeAt(i), 16777619);
  return h >>> 0;
}
function uretec(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function agirlikliSec(turler, rast) {
  const liste = Object.entries(turler);
  let kalan = rast() * liste.reduce((t, [, a]) => t + a, 0);
  for (const [kind, a] of liste) { kalan -= a; if (kalan <= 0) return kind; }
  return liste[0][0];
}

const yaricap = e => (SOLID_RADIUS[e.kind] || 0) * (e.scale || 1);
const simdi = () => (state.day - 1) * 1440 + state.timeMinutes;
const bitik = e => (e.kind === 'berry_bush' && e.berries <= 0) || (e.kind === 'tree_vine' && e.vines <= 0);
const derede = (i, x, y, pay) => i === 0 && y > 740 && Math.abs(x - riverCenterX(y)) < pay;

function bolgeBul(i, x, y) {
  const bolgeler = ISLANDS[i].bolgeler || [];
  const icinde = bolgeler.find(b => x >= b.alan[0] && y >= b.alan[1] && x <= b.alan[2] && y <= b.alan[3]);
  if (icinde) return icinde;
  const ara = b => Math.hypot(x - (b.alan[0] + b.alan[2]) / 2, y - (b.alan[1] + b.alan[3]) / 2);
  return bolgeler.slice().sort((a, b) => ara(a) - ara(b))[0] || null;
}

function parcayaUzaklik(x, y, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - x1 - dx * t, y - y1 - dy * t);
}
// Başlangıç, kamp, görev hedefi, iskele, hikâye işareti ve zorunlu patika üzerinde mi?
function korunan(i, x, y, pay) {
  const ada = ISLANDS[i];
  if ((ada.acik || []).some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r + pay)) return true;
  if ((ada.yollar || []).some(([x1, y1, x2, y2, w]) => parcayaUzaklik(x, y, x1, y1, x2, y2) < w + pay)) return true;
  return ICERIK.hikayeler.some(h => h.adimlar.some(a => a.isaret.ada === i && Math.hypot(x - a.isaret.x, y - a.isaret.y) < 80 + pay));
}

// =====================================================
// 1. DOĞAL KAYA VE ÇALI KÜMELERİ
// Küme, üst üste binen çarpışma dairelerinden oluşan tek bir adadır ve duvara, kıyıya,
// dereye ya da başka nesneye değmez. Değmediği için hiçbir geçişi kapatamaz; etrafından dolaşılır.
// =====================================================
function uyeUygun(i, x, y, r, bolge, digerleri, kendi) {
  const [x1, y1, x2, y2] = bolge.alan;
  if (x < x1 || y < y1 || x > x2 || y > y2) return false;
  if (!onIslandLand(i, x, y, r + 30)) return false;
  if (derede(i, x, y, r + 62)) return false;
  if (korunan(i, x, y, r)) return false;
  if (digerleri.some(o => {
    const ro = yaricap(o);
    return Math.hypot(x - o.x, y - o.y) < (ro ? r + ro + 24 : r + 46);
  })) return false;
  return !kendi.some(o => Math.hypot(x - o.x, y - o.y) < (r + yaricap(o)) * 0.55);
}

function kumeUyesi(kind, x, y, id, rast) {
  const olcek = kind === 'boulder' ? 0.75 + rast() * 0.5 : 0.88 + rast() * 0.28;
  const e = { kind, x: Math.round(x), y: Math.round(y), kume: id, scale: Math.round(olcek * 100) / 100 };
  if (kind === 'boulder') e.fixed = true; // kırılamayan iri kaya
  else e.hp = OBSTACLES[kind].hp;
  return e;
}

function kumeleriEkle(i) {
  const list = worldEntities[i];
  (ISLANDS[i].bolgeler || []).forEach(bolge => {
    (bolge.kumeler || []).forEach((grup, g) => {
      const rast = uretec(tohum(`ada${i}:${bolge.id}:${g}`));
      const [x1, y1, x2, y2] = bolge.alan;
      let kurulan = 0;
      for (let deneme = 0; deneme < grup.adet * 60 && kurulan < grup.adet; deneme++) {
        const id = `${i}:${bolge.id}:${g}:${kurulan}`;
        const hedef = grup.boyut[0] + Math.floor(rast() * (grup.boyut[1] - grup.boyut[0] + 1));
        const kendi = [];
        for (let u = 0; u < hedef * 8 && kendi.length < hedef; u++) {
          const kind = agirlikliSec(grup.turler, rast);
          const aday = kumeUyesi(kind, 0, 0, id, rast);
          let x, y;
          if (!kendi.length) {
            if (u > 0) break; // merkez uygun değilse başka merkez denenir
            x = x1 + rast() * (x2 - x1); y = y1 + rast() * (y2 - y1);
          } else {
            const komsu = kendi[Math.floor(rast() * kendi.length)];
            const aci = rast() * Math.PI * 2, d = (yaricap(aday) + yaricap(komsu)) * (0.65 + rast() * 0.3);
            x = komsu.x + Math.cos(aci) * d; y = komsu.y + Math.sin(aci) * d * 0.85;
          }
          aday.x = Math.round(x); aday.y = Math.round(y);
          if (uyeUygun(i, aday.x, aday.y, yaricap(aday), bolge, list, kendi)) kendi.push(aday);
        }
        if (kendi.length >= grup.boyut[0] - 1) { list.push(...kendi); kurulan++; }
      }
    });
  });
}

// Duvar kayalıklarına düzensiz çıkıntılar: şerit tek sıra dizilmiş gibi görünmez
function duvarlariDogallastir() {
  const list = worldEntities[0];
  // Kümelerin kırılamayan kayaları da sayılır: çıkıntı bir kümeye değip geçidi kapatmamalı
  const engel = list.filter(e => !e.fixed || e.kume);
  list.filter(e => e.fixed && !e.kume && (e.kind === 'cliff' || e.kind === 'hedge')).forEach(w => {
    const rast = uretec(tohum(`kenar:${w.kind}:${w.x}:${w.y}`));
    if (rast() > 0.65) return;
    const sap = (rast() < 0.5 ? -1 : 1) * (14 + rast() * 16);
    const e = {
      kind: w.kind, fixed: true, scale: Math.round((0.72 + rast() * 0.22) * 100) / 100,
      x: Math.round(w.x + (w.kind === 'hedge' ? sap : (rast() - 0.5) * 18)),
      y: Math.round(w.y + (w.kind === 'hedge' ? (rast() - 0.5) * 18 : sap))
    };
    if (!onIslandLand(0, e.x, e.y, 0) || korunan(0, e.x, e.y, yaricap(e) - 20) || derede(0, e.x, e.y, 70)) return;
    if (engel.some(o => uzaklik(o, e) < 74)) return;
    list.push(e);
  });
}

// =====================================================
// 2. KAYNAK KAYITLARI VE YENİLENME
// state.resources[kimlik] = { i: ada, b: bölge, k: tür, item?, kume?, olcek?, x, y (ana yer),
//   s: 'aktif' | 'tuketildi' (süre işliyor) | 'bekliyor' (uygun yer aranıyor),
//   t: tüketildiği oyun dakikası, at: yeniden doğacağı oyun dakikası, n: kaçıncı doğuş }
// =====================================================
const kuralAnahtari = e => e.kume ? (e.kind === 'boulder' ? null : 'kume') : (HASAT.includes(e.kind) ? e.kind : null);
function kural(rec) {
  const anahtar = rec.kume ? 'kume' : rec.k;
  const bolge = (ISLANDS[rec.i].bolgeler || []).find(b => b.id === rec.b);
  return (bolge && bolge.yenilenme && bolge.yenilenme[anahtar]) || ICERIK.yenilenme[anahtar];
}
function gecikme(rid, rec) {
  const [az, cok] = kural(rec).sure;
  return az + uretec(tohum(`${rid}:${rec.n}`))() * (cok - az);
}

function kayitlariKur() {
  state.resources = {};
  worldEntities.forEach((list, i) => list.forEach(e => {
    if (!kuralAnahtari(e)) return;
    const rid = `${i}:${e.item || e.kind}:${e.x}:${e.y}`;
    const bolge = bolgeBul(i, e.x, e.y);
    e.rid = rid;
    const rec = { i, b: bolge ? bolge.id : '', k: e.kind, x: e.x, y: e.y, s: 'aktif', n: 0 };
    if (e.item && e.kind === 'pickup') rec.item = e.item;
    if (e.kume) { rec.kume = e.kume; rec.olcek = e.scale; }
    state.resources[rid] = rec;
  }));
}

function tuket(rid, rec) {
  rec.s = 'tuketildi';
  rec.t = Math.round(simdi());
  rec.at = Math.round(rec.t + gecikme(rid, rec));
}

function yeniNesne(rid, rec, rast) {
  let kind = rec.k;
  if (rec.kume) {
    // Küme üyesi, bölgenin aynı grubundaki kırılabilir türlerden ağırlıkla seçilir
    const bolge = (ISLANDS[rec.i].bolgeler || []).find(b => b.id === rec.b);
    const grup = bolge && bolge.kumeler[Number(rec.kume.split(':')[2])];
    if (grup) {
      const turler = Object.fromEntries(Object.entries(grup.turler).filter(([k]) => OBSTACLES[k]));
      if (Object.keys(turler).length) kind = agirlikliSec(turler, rast);
    }
    return { kind, x: rec.x, y: rec.y, rid, kume: rec.kume, scale: rec.olcek || 1, hp: OBSTACLES[kind].hp };
  }
  return { ...makeResource(kind === 'pickup' ? rec.item : kind, rec.x, rec.y), rid };
}

// Kıyı maskesi ada başına bir kez hesaplanır
const ADIM = 16, SUTUN = Math.ceil(WORLD_W / ADIM), SATIR = Math.ceil(WORLD_H / ADIM);
const karaMaskeleri = [];
function karaMaskesi(i) {
  if (!karaMaskeleri[i]) {
    const m = karaMaskeleri[i] = new Uint8Array(SUTUN * SATIR);
    for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUTUN; c++) m[r * SUTUN + c] = onIslandLand(i, c * ADIM, r * ADIM, 10) ? 1 : 0;
  }
  return karaMaskeleri[i];
}
// Yol taraması ağır bir iştir: bölge başına bir kez yapılır, 60 oyun dakikası (30 sn) saklanır
let alanBellegi = {};
function bellektenAlan(i, rec) {
  const anahtar = `${i}:${rec.b}`, an = simdi(), eski = alanBellegi[anahtar];
  if (eski && Math.abs(an - eski.an) < 60) return eski.alan;
  const alan = ulasilanAlan(i, rec);
  alanBellegi[anahtar] = { an, alan };
  return alan;
}
// Verilen noktadan yürünerek ulaşılan hücreler (engeller, kıyı ve kapalı dere hesaba katılır)
function ulasilanAlan(i, from) {
  const kara = karaMaskesi(i);
  const dolu = new Uint8Array(SUTUN * SATIR);
  worldEntities[i].forEach(e => {
    const r = yaricap(e);
    if (!r) return;
    for (let cy = Math.ceil((e.y - r) / ADIM); cy <= (e.y + r) / ADIM; cy++) {
      for (let cx = Math.ceil((e.x - r) / ADIM); cx <= (e.x + r) / ADIM; cx++) {
        if (Math.hypot(cx * ADIM - e.x, cy * ADIM - e.y) < r) dolu[cy * SUTUN + cx] = 1;
      }
    }
  });
  const acik = (cx, cy) => {
    const k = cy * SUTUN + cx;
    if (cx < 0 || cy < 0 || cx >= SUTUN || cy >= SATIR || !kara[k] || dolu[k]) return false;
    const x = cx * ADIM, y = cy * ADIM;
    return !(i === 0 && y > 810 && Math.abs(x - riverCenterX(y)) < 25 && !riverCrossing(y));
  };
  const gorulen = new Uint8Array(SUTUN * SATIR), kuyruk = [];
  const bx = Math.round(from.x / ADIM), by = Math.round(from.y / ADIM);
  for (let r = 0; r <= 4 && !kuyruk.length; r++) {
    for (let dy = -r; dy <= r && !kuyruk.length; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (!acik(bx + dx, by + dy)) continue;
        kuyruk.push([bx + dx, by + dy]); gorulen[(by + dy) * SUTUN + bx + dx] = 1;
        break;
      }
    }
  }
  for (let bas = 0; bas < kuyruk.length; bas++) {
    const [cx, cy] = kuyruk[bas];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!acik(nx, ny) || gorulen[ny * SUTUN + nx]) continue;
      gorulen[ny * SUTUN + nx] = 1;
      kuyruk.push([nx, ny]);
    }
  }
  return (x, y) => {
    for (let cy = Math.floor(y / ADIM) - 1; cy <= Math.floor(y / ADIM) + 2; cy++) {
      for (let cx = Math.floor(x / ADIM) - 1; cx <= Math.floor(x / ADIM) + 2; cx++) {
        if (cx >= 0 && cy >= 0 && cx < SUTUN && cy < SATIR && gorulen[cy * SUTUN + cx]) return true;
      }
    }
    return false;
  };
}

// Oyuncunun, yapının, tuzağın veya canlının üstü doldurulmaz
function mesgul(i, x, y, r) {
  const p = state.player;
  if (i === state.currentIsland && !state.atSea && Math.hypot(x - p.x, y - p.y) < 130) return true;
  if (worldBuildings[i].some(b => Math.hypot(x - b.x, y - b.y) < r + 45)) return true;
  if (state.traps.some(t => t.island === i && Math.hypot(x - t.x, y - t.y) < r + 30)) return true;
  return worldMobs[i].some(m => Math.hypot(x - m.x, y - m.y) < r + 14);
}

// Ana yer: oyunun doğrulanmış düzeni. Yalnızca üstüne bir şey gelmişse reddedilir.
function anaYerUygun(i, ent) {
  const r = yaricap(ent);
  if (mesgul(i, ent.x, ent.y, r)) return false;
  return !worldEntities[i].some(o => {
    if (ent.kume && o.kume === ent.kume) return false;
    return uzaklik(o, ent) < Math.max(14, (yaricap(o) + r) * (r ? 0.5 : 1));
  });
}
// Rastgele yer: başka engellere değmez, patikayı kapatmaz, ana yerden yürünerek ulaşılır
function rastgeleUygun(i, ent, ulasilir, bosKumeler, aralik) {
  const r = yaricap(ent), { x, y } = ent;
  const bosluk = Math.max(18, aralik || 0); // 18'in altı geçiş bırakmayabilir
  if (!onIslandLand(i, x, y, r ? r + 26 : 20) || derede(i, x, y, r + 50)) return false;
  if (r && korunan(i, x, y, r)) return false;
  if (mesgul(i, x, y, r)) return false;
  if (worldEntities[i].some(o => {
    const ro = yaricap(o);
    return uzaklik(o, ent) < (r ? r + (ro ? ro + bosluk : bosluk + 16) : (ro ? ro + 14 : Math.max(26, aralik || 0)));
  })) return false;
  if (bosKumeler.some(k => Math.hypot(k.x - x, k.y - y) < r + 44)) return false;
  return ulasilir(x, y);
}

function yerBul(rid, rec, ent) {
  const i = rec.i;
  if (!rec.kume) {
    const bolge = (ISLANDS[i].bolgeler || []).find(b => b.id === rec.b);
    const alanlar = bolge && ((bolge.dogma && bolge.dogma[rec.k]) || [bolge.alan]);
    if (alanlar) {
      const rast = uretec(tohum(`${rid}:${rec.n}:${rec.d || 0}`));
      const ulasilir = bellektenAlan(i, rec);
      const bosKumeler = Object.values(state.resources).filter(o => o.i === i && o.kume && o.s !== 'aktif');
      for (let t = 0; t < 40; t++) {
        const [x1, y1, x2, y2] = alanlar[Math.floor(rast() * alanlar.length)];
        ent.x = Math.round(x1 + rast() * (x2 - x1));
        ent.y = Math.round(y1 + rast() * (y2 - y1));
        if (rastgeleUygun(i, ent, ulasilir, bosKumeler, kural(rec).aralik)) return true;
      }
    }
  }
  ent.x = rec.x; ent.y = rec.y;
  return anaYerUygun(i, ent);
}

function dogur(rid, rec) {
  const list = worldEntities[rec.i];
  const ayar = kural(rec);
  const mevcut = list.find(e => e.rid === rid);
  if (mevcut) {
    if (mevcut.kind === 'berry_bush') mevcut.berries = 3;
    if (mevcut.kind === 'tree_vine') mevcut.vines = 3;
    rec.s = 'aktif'; delete rec.at;
    return true;
  }
  const dolu = ayar.azami && Object.values(state.resources)
    .filter(o => o.i === rec.i && o.b === rec.b && o.k === rec.k && o.s === 'aktif').length >= ayar.azami;
  const ent = yeniNesne(rid, rec, uretec(tohum(`${rid}:tur:${rec.n}`)));
  if (dolu || !yerBul(rid, rec, ent)) {
    rec.s = 'bekliyor';
    rec.d = (rec.d || 0) + 1;
    rec.at = Math.round(simdi() + ICERIK.yenidenDeneme);
    return false;
  }
  list.push(ent);
  rec.s = 'aktif'; rec.n++; delete rec.at; delete rec.d;
  const p = state.player;
  if (rec.i === state.currentIsland && uzaklik(ent, p) < 330) addFloatText(ent.x, ent.y - 20, '🌱 yenilendi', '#86EFAC');
  return true;
}

// Yalnızca bulunulan ada işlenir; diğer adaların süresi takvimde işlemeye devam eder
function yenile(i = state.currentIsland, sinir = 4) {
  const an = simdi();
  const sirada = Object.entries(state.resources)
    .filter(([, r]) => r.i === i && r.s !== 'aktif' && r.at <= an)
    .sort((a, b) => a[1].at - b[1].at)
    .slice(0, sinir);
  return sirada.filter(([rid, rec]) => dogur(rid, rec)).length;
}

// Kayıtlar ile haritadaki nesneleri eşitler: kopya olmaz, kaybolan kaynak süreye alınır
function eslestir() {
  Object.keys(state.resources).forEach(rid => {
    const r = state.resources[rid];
    if (!r || !ISLANDS[r.i] || !Number.isFinite(r.x) || !Number.isFinite(r.y) || !kural(r)) delete state.resources[rid];
    else if (r.s !== 'aktif' && !Number.isFinite(r.at)) tuket(rid, r);
  });
  worldEntities.forEach((list, i) => {
    const gorulen = new Map();
    for (let k = list.length - 1; k >= 0; k--) {
      const e = list[k];
      if (!e.rid) continue;
      if (gorulen.has(e.rid)) { list.splice(k, 1); continue; }
      gorulen.set(e.rid, e);
    }
    Object.entries(state.resources).forEach(([rid, r]) => {
      if (r.i !== i) return;
      const e = gorulen.get(rid);
      if (r.s === 'aktif') { if (!e || bitik(e)) tuket(rid, r); }
      else if (e && !bitik(e)) { r.s = 'aktif'; delete r.at; }
    });
  });
}

// =====================================================
// 3. KAYIT GEÇİŞİ (layoutV < 4)
// Toplanmış/kırılmış her şey öyle kalır; yeni duvar biçimi ve kümeler bir kez eklenir.
// =====================================================
let varsayilan = null;

function gecis(kayit) {
  const adaSayisi = Array.isArray(kayit.worldEntities) ? kayit.worldEntities.length : 0;
  state.resources = kopya(varsayilan.kayitlar);
  for (let i = 0; i < Math.min(adaSayisi, ISLANDS.length); i++) {
    const list = worldEntities[i];
    list.forEach(e => { delete e.respawnTimer; });
    if (i === 0) {
      for (let k = list.length - 1; k >= 0; k--) if (list[k].fixed) list.splice(k, 1);
      list.push(...kopya(varsayilan.duvarlar).filter(w => !worldBuildings[0].some(b => uzaklik(w, b) < 44)));
    }
    // Kayıtlı nesneler ana yerlerine göre kimliklenir
    const bosta = [];
    Object.entries(state.resources).filter(([, r]) => r.i === i && !r.kume).forEach(([rid, r]) => {
      const e = list.find(o => !o.rid && o.kind === r.k && o.item === (r.k === 'pickup' ? r.item : o.item) && uzaklik(o, r) < 3);
      if (e) { e.rid = rid; if (bitik(e)) tuket(rid, r); } else bosta.push([rid, r]);
    });
    // Eski sistemin başka yere doğurduğu çubuk/taşlar boş yuvaları devralır (sayı artmaz)
    list.filter(e => e.kind === 'pickup' && !e.rid).forEach(e => {
      const k = bosta.findIndex(([, r]) => r.k === 'pickup' && r.item === e.item);
      if (k >= 0) e.rid = bosta.splice(k, 1)[0][0];
    });
    bosta.forEach(([rid, r]) => tuket(rid, r));
    // Kümeler: oyuncuya, yapıya, tuzağa veya kayıtlı nesneye değen küme eklenmez
    const kumeler = new Map();
    varsayilan.kumeler[i].forEach(e => { if (!kumeler.has(e.kume)) kumeler.set(e.kume, []); kumeler.get(e.kume).push(e); });
    kumeler.forEach((uyeler, id) => {
      const carpisir = uyeler.some(u => {
        const p = state.player, r = yaricap(u);
        return (i === state.currentIsland && uzaklik(u, p) < r + 80)
          || worldBuildings[i].some(b => uzaklik(u, b) < r + 50)
          || state.traps.some(t => t.island === i && uzaklik(u, t) < r + 30)
          || list.some(o => o.kume !== id && uzaklik(u, o) < r + yaricap(o) + 10);
      });
      if (carpisir) {
        Object.keys(state.resources).forEach(rid => { if (state.resources[rid].kume === id) delete state.resources[rid]; });
      } else list.push(...kopya(uyeler));
    });
  }
  state.resourceRespawns = [];
}

// layoutV < 5: yeni kaynaklar eklenir, mağaraya taşınan damarlar kaldırılır,
// duvarlar ve daha kalabalık kümeler yenilenir. Tüketilmiş kaynaklar tüketilmiş kalır.
const TASINAN = ['rock_obsidian', 'rock_titanium', 'rock_quartz', 'rock_uranium'];
const DUVAR = ['cliff', 'cliff_big', 'hedge', 'water_block'];
function esitle(kayit) {
  const adaSayisi = Math.min(Array.isArray(kayit.worldEntities) ? kayit.worldEntities.length : 0, ISLANDS.length);
  for (let i = 0; i < adaSayisi; i++) {
    const list = worldEntities[i], p = state.player;
    Object.keys(state.resources).forEach(rid => {
      const r = state.resources[rid];
      if (r.i === i && (r.kume || !varsayilan.kayitlar[rid])) delete state.resources[rid];
    });
    for (let k = list.length - 1; k >= 0; k--) {
      const e = list[k], tanimli = e.rid && varsayilan.kayitlar[e.rid];
      if (e.kume || (e.rid && !tanimli) || (i > 0 && TASINAN.includes(e.kind) && !tanimli) || (i === 0 && e.fixed && DUVAR.includes(e.kind))) list.splice(k, 1);
    }
    const dolu = (e, pay) => (i === state.currentIsland && uzaklik(e, p) < pay) || worldBuildings[i].some(b => uzaklik(e, b) < pay);
    if (i === 0) list.push(...kopya(varsayilan.duvarlar).filter(w => !dolu(w, 44)));
    Object.entries(varsayilan.kayitlar).forEach(([rid, r]) => {
      if (r.i !== i || r.kume || state.resources[rid]) return;
      const e = varsayilan.nesneler[rid];
      state.resources[rid] = kopya(r);
      if (e && !dolu(e, 55)) list.push(kopya(e)); else tuket(rid, state.resources[rid]);
    });
    const kumeler = new Map();
    varsayilan.kumeler[i].forEach(e => { if (!kumeler.has(e.kume)) kumeler.set(e.kume, []); kumeler.get(e.kume).push(e); });
    kumeler.forEach((uyeler, id) => {
      if (uyeler.some(u => dolu(u, yaricap(u) + 70) || list.some(o => o.kume !== id && uzaklik(u, o) < yaricap(u) + yaricap(o) + 10))) return;
      list.push(...kopya(uyeler));
      uyeler.forEach(u => { if (u.rid) state.resources[u.rid] = kopya(varsayilan.kayitlar[u.rid]); });
    });
    (ISLANDS[i].canlilar || []).filter(m => m.kind === 'mob_bear' && !worldMobs[i].some(o => o.kind === 'mob_bear'))
      .forEach(m => worldMobs[i].push({ ...m, homeX: m.x, drop: 'raw_meat', timer: 0 }));
  }
}

function bildir(ent, list) {
  const rec = ent.rid && state.resources[ent.rid];
  if (rec && rec.s === 'aktif' && !list.includes(ent)) tuket(ent.rid, rec);
}

function bosMu(i, x, y) {
  return onIslandLand(i, x, y, 12)
    && !(i === 0 && y > 810 && Math.abs(x - riverCenterX(y)) < 25 && !riverCrossing(y))
    && !worldEntities[i].some(e => { const r = yaricap(e); return r && Math.hypot(x - e.x, y - e.y) < r; })
    && !worldBuildings[i].some(b => Math.hypot(x - b.x, y - b.y) < (b.type === 'shelter' ? 27 : 16));
}
// Kayıttaki konum bir engelin içinde veya ada dışında kaldıysa en yakın boş noktaya alınır
function oyuncuyuKurtar() {
  if (state.inCave || state.atSea) return;
  const i = state.currentIsland, p = state.player;
  if (bosMu(i, p.x, p.y)) return;
  for (let r = 8; r <= 240; r += 8) {
    for (let a = 0; a < 16; a++) {
      const x = p.x + Math.cos(a * Math.PI / 8) * r, y = p.y + Math.sin(a * Math.PI / 8) * r;
      if (bosMu(i, x, y)) { p.x = x; p.y = y; return; }
    }
  }
  p.x = ISLANDS[i].iskele.x; p.y = ISLANDS[i].iskele.y;
}

// =====================================================
// 4. OYUNLA BAĞLANTI
// =====================================================
const baseBuild = buildWorldData;
buildWorldData = function () {
  baseBuild();
  alanBellegi = {};
  ISLANDS.forEach((_, i) => kumeleriEkle(i));
  duvarlariDogallastir();
  kayitlariKur();
  varsayilan = kopya({
    kayitlar: state.resources,
    duvarlar: worldEntities[0].filter(e => e.fixed && !e.kume),
    kumeler: worldEntities.map(list => list.filter(e => e.kume)),
    nesneler: Object.fromEntries(worldEntities.flatMap(list => list.filter(e => e.rid && !e.kume)).map(e => [e.rid, e]))
  });
};

const baseLoad = loadGame;
loadGame = function () {
  let kayit = null;
  try {
    const raw = localStorage.getItem('survivor_rpg_v11_save') || localStorage.getItem('survivor_rpg_v10_save');
    if (raw) kayit = JSON.parse(raw);
  } catch (e) {}
  const ok = baseLoad();
  alanBellegi = {};
  if (!ok || !kayit) return ok;
  if ((kayit.layoutV || 1) < 4) gecis(kayit);
  if ((kayit.layoutV || 1) < 5) esitle(kayit);
  eslestir();
  oyuncuyuKurtar();
  return ok;
};

const baseHandle = handleWorldEntity;
handleWorldEntity = function (ent, list, idx) {
  baseHandle(ent, list, idx);
  const rec = ent.rid && state.resources[ent.rid];
  if (rec && rec.s === 'aktif' && (!list.includes(ent) || bitik(ent))) tuket(ent.rid, rec);
};

let sayac = 0;
const baseUpdate = update;
update = function (dt) {
  baseUpdate(dt);
  if (!state.storyDone || state.inCave) return;
  sayac += dt;
  if (sayac < 2) return;
  sayac = 0;
  yenile(state.currentIsland, 1); // kare başına yük olmaması için iki saniyede tek kaynak
};

window.DUNYA = { bildir, yenile,simdi, eslestir, yaricap, korunan, bosMu, ulasilanAlan, bolgeBul };
})();
