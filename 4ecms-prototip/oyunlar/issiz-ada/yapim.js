/*
 * 4EYAZILIM açılış ekranı ve kurtuluş finali.
 * index.html içindeki ana koddan (ve grafik.js'ten) SONRA yüklenir.
 *
 * Logo: bu dosyanın yanına logo.webp, logo.png veya logo.jpg konursa o görsel gösterilir.
 * Dosya yoksa aşağıdaki çizim (SVG) kullanılır.
 */
(function () {
'use strict';

const BRAND = '4EYAZILIM üretimidir';
const SEEN_KEY = 'survivor_rpg_ending_seen';
const endingSeen = () => { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return false; } };
const setEndingSeen = seen => { try { if (seen) localStorage.setItem(SEEN_KEY, '1'); else localStorage.removeItem(SEEN_KEY); } catch (e) {} };

// =====================================================
// LOGO
// =====================================================
const neon = (d, color, width) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width * 2.8}" opacity="0.18"/>` +
  `<path d="${d}" stroke="${color}" stroke-width="${width}"/>` +
  `<path d="${d}" stroke="#ffffff" stroke-width="${width * 0.22}" opacity="0.75"/>`;
const FALLBACK_LOGO =
  '<svg viewBox="0 0 400 400" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="4EYAZILIM logosu">' +
  '<circle cx="200" cy="200" r="196" fill="#050d1c"/>' +
  '<circle cx="200" cy="200" r="186" stroke="#1d6f8a" stroke-width="2"/>' +
  '<circle cx="200" cy="200" r="172" stroke="#2ad8e0" stroke-width="1" opacity="0.45"/>' +
  '<circle cx="200" cy="200" r="194" stroke="#2ad8e0" stroke-width="1" stroke-dasharray="1 9" opacity="0.6"/>' +
  '<g fill="#6ff4ff"><circle cx="200" cy="14" r="4"/><circle cx="200" cy="386" r="4"/><circle cx="14" cy="200" r="4"/><circle cx="386" cy="200" r="4"/>' +
  '<circle cx="82" cy="104" r="2"/><circle cx="330" cy="86" r="2"/><circle cx="92" cy="308" r="2"/><circle cx="342" cy="292" r="2"/></g>' +
  neon('M188 112 L72 240 H240', '#2ee6f0', 15) +
  neon('M188 112 V292', '#25b8f0', 15) +
  neon('M160 164 L118 212 H160 Z', '#ff9a3c', 6) +
  neon('M326 118 H228 V286 H326', '#2ee6f0', 15) +
  neon('M228 202 H296', '#25b8f0', 15) +
  neon('M312 137 H258 V180 L240 198', '#ff9a3c', 5) +
  neon('M312 268 H262 L248 254 V224', '#ff9a3c', 5) +
  '<g fill="#ffb25c"><circle cx="312" cy="137" r="7"/><circle cx="312" cy="268" r="7"/></g>' +
  '<g fill="#bffcff"><circle cx="296" cy="202" r="7"/><circle cx="188" cy="292" r="7"/></g>' +
  '</svg>';

let logoSrc = null;
function applyLogo(box) {
  if (!logoSrc) return;
  box.innerHTML = '';
  const img = document.createElement('img');
  img.src = logoSrc; img.alt = '4EYAZILIM logosu';
  box.appendChild(img);
}
(function findLogo(candidates) {
  if (!candidates.length) return;
  const img = new Image();
  img.onload = () => { logoSrc = candidates[0]; document.querySelectorAll('.yp-logo').forEach(applyLogo); };
  img.onerror = () => findLogo(candidates.slice(1));
  img.src = candidates[0];
})(['logo.webp', 'logo.png', 'logo.jpg']);

const style = document.createElement('style');
style.textContent = `
  .yp-screen { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 14px; padding: 12px; background: #030812; color: #E0FBFF; text-align: center; overflow: auto; }
  #yp-splash { z-index: 800; cursor: pointer; transition: opacity 0.45s; }
  #yp-splash.yp-out { opacity: 0; }
  #yp-final { z-index: 750; justify-content: flex-start; }
  .yp-logo { width: min(58vmin, 360px); aspect-ratio: 1; flex: 0 0 auto; border-radius: 50%; overflow: hidden;
    box-shadow: 0 0 44px rgba(46,230,240,0.28); animation: ypIn 0.9s ease-out both; }
  .yp-logo svg, .yp-logo img { display: block; width: 100%; height: 100%; object-fit: cover; image-rendering: auto; }
  .yp-logo.small { width: min(30vmin, 170px); }
  .yp-brand { font-family: 'Press Start 2P', monospace; font-size: clamp(11px, 2.6vw, 20px); letter-spacing: 0.06em;
    color: #7DF4FF; text-shadow: 0 0 10px rgba(46,230,240,0.8), 2px 2px 0 #000; }
  .yp-hint { font-family: 'VT323', monospace; font-size: 18px; color: #7C93A8; }
  #yp-canvas { width: min(94vw, 106vh);max-width: 960px; aspect-ratio: 16 / 9; image-rendering: pixelated;
    border: 3px solid #5C4033; border-radius: 8px; flex: 0 1 auto; min-height: 0; }
  .yp-card { width: min(94vw, 780px); background: #E8D5A7; color: #2C1A0E; border: 3px solid #5C4033; border-radius: 8px; padding: 8px 14px; }
  .yp-text { font-family: 'VT323', monospace; font-size: clamp(18px, 2.6vw, 24px); line-height: 1.25; margin-bottom: 8px; }
  .yp-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
  .yp-actions button { padding: 9px 14px; }
  .yp-actions button.yp-key { min-width: 132px; padding: 13px 14px; font-size: 12px; }
  .yp-title { font-family: 'Press Start 2P', monospace; font-size: clamp(16px, 4vw, 30px); color: #FDE047; text-shadow: 3px 3px 0 #000; }
  .yp-stats { font-family: 'VT323', monospace; font-size: 22px; color: #CBEAF2; }
  @keyframes ypIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
  @media (prefers-reduced-motion: reduce) { .yp-logo { animation: none; } }
`;
document.head.appendChild(style);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function logoBox(extra) {
  const box = el('div', 'yp-logo' + (extra ? ' ' + extra : ''));
  box.innerHTML = FALLBACK_LOGO;
  applyLogo(box);
  return box;
}

// =====================================================
// AÇILIŞ EKRANI
// =====================================================
let splash = el('div', 'yp-screen');
splash.id = 'yp-splash';
splash.append(logoBox(), el('div', 'yp-brand', BRAND), el('div', 'yp-hint', 'Devam etmek için dokun'));
document.body.appendChild(splash);

let splashClosing = false;
const afterSplash = [];
function closeSplash() {
  if (!splash || splashClosing) return;
  splashClosing = true;
  splash.classList.add('yp-out');
  setTimeout(() => {
    splash.remove(); splash = null;
    afterSplash.forEach(fn => fn());
  }, 450);
}
splash.addEventListener('click', closeSplash);
setTimeout(closeSplash, 4500);

// =====================================================
// KURTULUŞ FİNALİ: izotop -> SOS -> gemi -> kurtuluş
// =====================================================
const W = 320, H = 180;
let finale = null; // { root, canvas, g, text, actions, stage, start, typed, soundUntil, wrongUntil, raf }

const STAGES = [
  { text: 'Telsiz kuruldu. Son adım elinde parlıyor: Radyant İzotop. Onu güç yuvasına yerleştir.', button: '☢ İZOTOPU YERLEŞTİR' },
  { text: 'İzotop yerine oturdu, telsiz yeşil ışıkla uğulduyor. Frekans açık!', button: '📡 SOS KODUNU GÖNDER', before: 1.6 },
  { manual: true },
  { text: 'Ufukta bir ışık! Kurtarma gemisi sinyalini aldı ve kıyıya yaklaşıyor.', auto: 7.5 },
  { text: 'Güneş doğarken ada geride kalıyor. Güvertedesin, sağ salim kurtuldun!', auto: 7.5 }
];

// Mors kodu: S O S (false = kısa, true = uzun). Oyuncu elle gönderir.
const SOS = [false, false, false, true, true, true, false, false, false];
const LETTERS = [
  'S harfi: üç KISA sinyal ( · · · )',
  'O harfi: üç UZUN sinyal ( — — — )',
  'Son S harfi: üç KISA sinyal ( · · · )'
];

function morseText(prefix) {
  finale.text.textContent = `${prefix}${LETTERS[Math.floor(finale.typed / 3)]}`;
}

function pressMorse(long) {
  if (!finale || !STAGES[finale.stage].manual || finale.typed >= SOS.length) return;
  const now = performance.now() / 1000;
  if (long !== SOS[finale.typed]) {
    // Yanlış tuş yalnızca o harfi baştan başlatır
    finale.typed -= finale.typed % 3;
    finale.wrongUntil = now + 0.7;
    playSfx(150, 'square', 0.25, 0.08);
    morseText('Parazit! Harfi baştan gönder. ');
    return;
  }
  const dur = long ? 0.4 : 0.13;
  finale.soundUntil = now + dur;
  playSfx(760, 'sine', dur, 0.1);
  finale.typed++;
  if (finale.typed < SOS.length) {
    morseText(finale.typed % 3 === 0 ? 'Harf gitti! Sıradaki, ' : 'SOS gönder. ');
    return;
  }
  finale.text.textContent = 'SOS gönderildi! Sesin okyanusun ötesine ulaşıyor...';
  finale.actions.querySelectorAll('button').forEach(b => { b.disabled = true; });
  const current = finale;
  setTimeout(() => { if (finale === current) setStage(current.stage + 1); }, 1800);
}

function setStage(index) {
  finale.stage = index;
  finale.start = performance.now() / 1000;
  finale.typed = 0;
  finale.soundUntil = 0;
  finale.wrongUntil = 0;
  if (index >= STAGES.length) { showEndCard(); return; }
  const stage = STAGES[index];
  finale.actions.innerHTML = '';
  if (stage.manual) {
    morseText('SOS gönder. ');
    [['· KISA', false], ['— UZUN', true]].forEach(([title, long]) => {
      const key = el('button', 'p-btn yp-key ' + (long ? 'gold' : 'green'), title);
      key.addEventListener('click', () => pressMorse(long));
      finale.actions.appendChild(key);
    });
    return;
  }
  finale.text.textContent = stage.text;
  const button = el('button', 'p-btn ' + (stage.button ? 'green' : 'gold'), stage.button || 'İLERİ ▶');
  button.addEventListener('click', () => {
    if (index === 0) playSfx(520, 'triangle', 0.5, 0.09);
    setStage(index + 1);
  });
  // İzotop yerleşme animasyonu bitmeden SOS düğmesi açılmaz
  if (stage.before) {
    button.disabled = true;
    setTimeout(() => { button.disabled = false; playSfx(780, 'sine', 0.4, 0.09); }, stage.before * 1000);
  }
  finale.actions.appendChild(button);
  if (index === 3) playSfx(98, 'sawtooth', 1.6, 0.09); // gemi düdüğü
  if (index === 4) { playSfx(523, 'triangle', 0.4, 0.08); setTimeout(() => playSfx(784, 'triangle', 0.8, 0.08), 260); }
}

// ---------- Piksel sahne çizimi ----------
const R = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); };
function glow(g, x, y, r, rgb, a) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${rgb},${a})`); grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function sky(g, t, dawn) {
  const bands = dawn ? ['#2B3A6B', '#6B4A86', '#C25E72', '#F08A5D', '#FFC56E'] : ['#050A18', '#07102A', '#0A1838', '#0E2148', '#132B58'];
  bands.forEach((c, i) => R(g, c, 0, i * 20, W, 21));
  if (!dawn) {
    for (let i = 0; i < 55; i++) {
      if (Math.sin(t * 2 + i * 3) > -0.6) R(g, '#DDF4FF', (i * 83) % W, (i * 37) % 82, 1, 1);
    }
    R(g, '#E8F0D8', 262, 14, 12, 12); R(g, '#C9D4C0', 266, 17, 4, 3);
  }
}
function sea(g, t, top, colors) {
  colors.forEach((c, layer) => {
    const base = top + layer * 14;
    for (let x = 0; x < W; x += 4) {
      const y = base + Math.sin(x * 0.07 + t * (1.5 + layer * 0.6)) * 2;
      R(g, c, x, y, 4, H - y);
    }
  });
}
function survivor(g, x, y, wave) {
  R(g, '#7F1D1D', x, y + 14, 4, 8); R(g, '#7F1D1D', x + 6, y + 14, 4, 8);
  R(g, '#E5E7EB', x, y + 4, 10, 11); R(g, '#78350F', x, y + 13, 10, 2);
  R(g, '#FDBA74', x + 1, y - 5, 8, 9); R(g, '#292524', x + 1, y - 7, 8, 3); R(g, '#DC2626', x + 1, y - 4, 8, 2);
  if (wave === undefined) R(g, '#FDBA74', x + 10, y + 6, 6, 3);
  else { const lift = Math.sin(wave * 7) * 3; R(g, '#FDBA74', x + 10, y + 2, 3, 3); R(g, '#FDBA74', x + 12, y - 6 + lift, 3, 9); }
}
function isotope(g, x, y, t) {
  glow(g, x + 4, y + 7, 22 + Math.sin(t * 8) * 3, '74,222,128', 0.65);
  R(g, '#14532D', x, y, 8, 14); R(g, '#4ADE80', x + 1, y + 2, 6, 10); R(g, '#FEF08A', x + 3, y + 4, 2, 6);
  R(g, '#94A3B8', x, y, 8, 2); R(g, '#94A3B8', x, y + 12, 8, 2);
}
function radio(g, x, y, t, powered) {
  R(g, '#5C3A1E', x - 6, y + 34, 62, 8); R(g, '#3E2723', x - 2, y + 42, 5, 14); R(g, '#3E2723', x + 47, y + 42, 5, 14);
  R(g, '#1F2937', x, y, 50, 34); R(g, '#475569', x + 2, y + 2, 46, 30);
  R(g, powered ? '#22D3EE' : '#0F172A', x + 6, y + 6, 22, 11);
  if (powered) for (let i = 0; i < 20; i++) R(g, '#062A33', x + 7 + i, y + 11 + Math.sin(t * 14 + i * 0.8) * 3, 1, 1);
  R(g, '#0F172A', x + 32, y + 6, 12, 18); R(g, powered ? '#4ADE80' : '#14301F', x + 34, y + 9, 8, 12);
  R(g, powered && Math.sin(t * 9) > 0 ? '#EF4444' : '#5B1A1A', x + 8, y + 23, 4, 4); R(g, '#CBD5E1', x + 16, y + 22, 6, 6);
  R(g, '#CBD5E1', x + 40, y - 34, 2, 34); R(g, powered ? '#FDE047' : '#64748B', x + 39, y - 37, 4, 4);
}
function palm(g, x, y, t) {
  for (let i = 0; i < 9; i++) R(g, '#3E2A18', x + Math.round(i * i * 0.1), y - i * 6, 5, 7);
  const s = Math.sin(t * 1.4) * 2;
  [[-22, 0], [-16, -7], [4, -9], [14, -2], [-4, 4]].forEach(([dx, dy]) => R(g, '#14532D', x + 8 + dx + s, y - 56 + dy, 20, 5));
}
function ship(g, x, y, t, night) {
  const bob = Math.sin(t * 2) * 1.5;
  y += bob;
  R(g, '#7F1D1D', x, y + 18, 96, 9); R(g, '#1E293B', x + 6, y + 27, 84, 6);
  R(g, '#E2E8F0', x - 6, y + 12, 108, 7); R(g, '#F8FAFC', x + 24, y - 4, 44, 16); R(g, '#CBD5E1', x + 34, y - 14, 22, 10);
  for (let i = 0; i < 5; i++) R(g, night ? '#FDE047' : '#38BDF8', x + 28 + i * 8, y + 1, 4, 4);
  R(g, '#94A3B8', x + 78, y - 22, 2, 34); R(g, '#DC2626', x + 80, y - 22, 12, 8);
  R(g, '#DC2626', x + 42, y - 22, 8, 8); R(g, '#F8FAFC', x + 45, y - 21, 2, 6); R(g, '#F8FAFC', x + 43, y - 19, 6, 2);
  if (night) glow(g, x + 45, y - 22, 14, '255,80,60', Math.sin(t * 6) > 0 ? 0.7 : 0.15);
}

function drawScene(stage, e, t) {
  const g = finale.g;
  if (stage <= 2) {
    sky(g, t, false);
    sea(g, t, 96, ['#0B2340', '#0F2F55']);
    R(g, '#8C6B3F', 0, 128, W, 52); R(g, '#A9844F', 0, 128, W, 3);
    for (let i = 0; i < 30; i++) R(g, '#6E522F', (i * 59) % W, 134 + (i * 17) % 42, 3, 1);
    palm(g, 24, 140, t);
    const powered = stage === 2 || (stage === 1 && e > 1.5);
    radio(g, 150, 92, t, powered);
    survivor(g, 118, 122);
    if (stage === 0) isotope(g, 132, 118 + Math.sin(t * 3) * 2, t);
    if (stage === 1 && e <= 1.5) {
      const k = Math.min(1, e / 1.4);
      isotope(g, 132 + (184 - 132) * k, 118 - Math.sin(k * Math.PI) * 38 - (118 - 101) * k, t);
    }
    if (powered) glow(g, 188, 108, 46, '74,222,128', 0.28 + Math.sin(t * 6) * 0.06);
    if (stage === 2) {
      const sounding = t < finale.soundUntil, wrong = t < finale.wrongUntil;
      g.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const r = ((e * 42 + i * 28) % 140) + 6;
        g.strokeStyle = `rgba(125,244,255,${Math.max(0, 1 - r / 146) * (sounding ? 1 : 0.5)})`;
        g.beginPath(); g.arc(191, 56, r, 0, Math.PI * 2); g.stroke();
      }
      // Gönderilen sinyaller sarı, sıradaki yanıp söner, hata anında harf kırmızı olur
      let x = 62;
      SOS.forEach((long, i) => {
        const width = long ? 22 : 8;
        const inLetter = Math.floor(i / 3) === Math.floor(finale.typed / 3);
        let color = i < finale.typed ? '#FDE047' : '#334155';
        if (i === finale.typed && Math.sin(t * 9) > 0) color = '#F8FAFC';
        if (wrong && inLetter) color = '#EF4444';
        R(g, color, x, 14, width, 7);
        x += width + (i % 3 === 2 ? 14 : 5);
      });
    }
  } else if (stage === 3) {
    sky(g, t, false);
    sea(g, t, 92, ['#0B2340']);
    const k = Math.min(1, e / 6.5);
    const sx = 330 - 190 * (1 - Math.pow(1 - k, 2));
    ship(g, sx, 80, t, true);
    g.fillStyle = 'rgba(255,244,180,0.17)';
    g.beginPath(); g.moveTo(sx + 36, 70); g.lineTo(34, 124 + Math.sin(t) * 8); g.lineTo(80, 150 + Math.sin(t) * 8); g.closePath(); g.fill();
    sea(g, t + 2, 116, ['#10335C', '#174675']);
    R(g, '#8C6B3F', 0, 142, 122, 38); R(g, '#A9844F', 0, 142, 122, 3);
    palm(g, 12, 154, t);
    survivor(g, 58, 128, t);
    radio(g, 84, 104, t, true);
  } else {
    sky(g, t, true);
    const sun = 92 - Math.min(1, e / 6) * 34;
    glow(g, 236, sun, 62, '255,214,120', 0.8);
    R(g, '#FFF1B8', 224, sun - 12, 24, 24);
    sea(g, t, 96, ['#7A5C86', '#3F5F93']);
    // Uzaklaşan ada
    const drift = Math.min(1, e / 7);
    const ix = 36 - drift * 26, size = 1 - drift * 0.45;
    R(g, '#2E3B4E', ix, 98 - 10 * size, Math.round(66 * size), Math.round(12 * size));
    R(g, '#1F2A3A', ix + 14 * size, 98 - 24 * size, Math.round(30 * size), Math.round(16 * size));
    const sx = 70 + drift * 90;
    ship(g, sx, 112, t, false);
    survivor(g, sx + 6, 103, t);
    sea(g, t + 4, 144, ['#2C527F', '#244368']);
    for (let i = 0; i < 12; i++) R(g, '#E0F2FE', sx - 8 - i * 9 - ((t * 24) % 9), 143 + Math.sin(i + t * 3) * 2, 6, 1);
  }
}

function tick() {
  if (!finale || !finale.canvas.isConnected) return;
  const t = performance.now() / 1000, e = t - finale.start;
  drawScene(finale.stage, e, t);
  const stage = STAGES[finale.stage];
  if (stage.auto && e >= stage.auto) setStage(finale.stage + 1);
  if (finale && finale.canvas.isConnected) finale.raf = requestAnimationFrame(tick);
}

function showEndCard() {
  setEndingSeen(true);
  cancelAnimationFrame(finale.raf);
  finale.root.innerHTML = '';
  finale.root.style.justifyContent = 'center';
  const actions = el('div', 'yp-actions');
  const again = el('button', 'p-btn green', '🔄 YENİ OYUN');
  again.addEventListener('click', startNewGame);
  const stay = el('button', 'p-btn', 'ADADA GEZMEYE DEVAM ET');
  stay.addEventListener('click', closeFinale);
  actions.append(again, stay);
  finale.root.append(
    logoBox('small'),
    el('div', 'yp-title', 'KURTULDUN!'),
    el('div', 'yp-stats', `Adada geçen süre: ${state.day} gün • Seviye ${state.level}`),
    el('div', 'yp-brand', BRAND),
    actions
  );
}

function closeFinale() {
  if (!finale) return;
  setEndingSeen(true);
  cancelAnimationFrame(finale.raf);
  finale.root.remove();
  finale = null;
}

function startFinale() {
  if (finale) return;
  document.querySelectorAll('.modal-mask.open').forEach(m => m.classList.remove('open'));
  document.getElementById('story-chapter-popup').style.display = 'none';
  Object.keys(keys).forEach(k => { keys[k] = false; });
  resetJoy();
  const root = el('div', 'yp-screen');
  root.id = 'yp-final';
  const canvasEl = el('canvas');
  canvasEl.id = 'yp-canvas'; canvasEl.width = W; canvasEl.height = H;
  const card = el('div', 'yp-card'), text = el('div', 'yp-text'), actions = el('div', 'yp-actions');
  card.append(text, actions);
  root.append(canvasEl, card);
  document.body.appendChild(root);
  finale = { root, canvas: canvasEl, g: canvasEl.getContext('2d'), text, actions, stage: 0, start: 0, typed: 0, soundUntil: 0, wrongUntil: 0, raf: 0 };
  setStage(0);
  finale.raf = requestAnimationFrame(tick);
}

// =====================================================
// OYUNLA BAĞLANTI
// =====================================================
// Açılış ekranı ve final sürerken oyun duraklar
const baseUpdate = update;
update = function (dt) {
  if (splash || finale) return;
  baseUpdate(dt);
};
// Tuşlar oyuna geçmez
window.addEventListener('keydown', e => {
  if (!splash && !finale) return;
  if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key)) return;
  e.stopImmediatePropagation();
  const confirmKey = e.key === 'Enter' || e.code === 'Space' || e.key.toLowerCase() === 'e';
  if (splash) { e.preventDefault(); if (!e.repeat) closeSplash(); return; }
  if (STAGES[finale.stage] && STAGES[finale.stage].manual) {
    // Klavye: nokta / K / sol ok = kısa, tire / U / sağ ok = uzun
    const key = e.key.toLowerCase();
    const short = key === '.' || key === 'k' || key === 'arrowleft';
    const long = key === '-' || key === 'u' || key === 'arrowright';
    if (short || long) { e.preventDefault(); if (!e.repeat) pressMorse(long); }
    return;
  }
  if (confirmKey) {
    e.preventDefault();
    const button = finale.root.querySelector('button');
    if (button && !e.repeat) button.click();
  }
}, true);

// SOS telsizi üretildiği anda final başlar
const craftButton = document.getElementById('btn-do-craft');
let wonBefore = false;
craftButton.addEventListener('click', () => { wonBefore = state.victory; }, true);
craftButton.addEventListener('click', () => { if (!wonBefore && state.victory) startFinale(); });

// Telsizi daha önce üretmiş ama finali görmemiş kayıtlar için
window.addEventListener('load', () => {
  if (!state.victory) { setEndingSeen(false); return; }
  if (endingSeen()) return;
  if (splash) afterSplash.push(startFinale); else startFinale();
});
})();
