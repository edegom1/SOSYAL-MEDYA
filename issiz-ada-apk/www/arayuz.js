/*
 * Piksel kontrol simgeleri, meşale göstergesi, MAXIMUM (kalıcı ekipman) bölümü,
 * devrilme / parçalanma / kaynak toplama animasyonları.
 * grafik.js'ten SONRA yüklenir.
 */
(function () {
'use strict';

// =====================================================
// 1. KARE PİKSEL SİMGELER
// =====================================================
const COLORS = {
  k: '#2C1A0E', s: '#FDBA74', d: '#E08F52', w: '#8D5A2B', m: '#E2E8F0', M: '#64748B',
  r: '#DC2626', f: '#F97316', y: '#FDE047', g: '#9CA3AF'
};
const ICONS = {
  hand: [
    '.....kk.....', '..kkksskk...', '.kssksskkk..', '.kssksskssk.', '.kssksskssk.', '.ksssssssssk',
    'kkssssssssk.', 'kdkssssssdk.', '.kdssssssdk.', '..kdsssssk..', '...kdddddk..', '...kkkkkkk..'],
  axe: [
    '.......kk...', '......kmmk..', '.....kmmmmk.', '....kmmwmmmk', '.....kwwmmMk', '.....wwkMMk.',
    '....wwk.kk..', '...wwk......', '..wwk.......', '.wwk........', 'wwk.........', 'kk..........'],
  pick: [
    '...kkkkk....', '..kmmmmmkk..', '...kkkkmmmk.', '.......wmmmk', '......wwkmmk', '.....wwk.kmk',
    '....wwk..kMk', '...wwk....k.', '..wwk.......', '.wwk........', 'wwk.........', 'kk..........'],
  weapon: [
    '.........kkk', '........kmmk', '.......kmmMk', '......kmmMk.', '......krMk..', '.....wwrk...',
    '....wwk.....', '...wwk......', '..wwk.......', '.wwk........', 'wwk.........', 'kk..........'],
  foot: [
    '.kk.kk......', '.ss.ss.kk...', '.......ss.kk', '..kkkkk...ss', '.ksssssk....', 'ksssssssk...',
    'ksssssssk...', '.kssssdk....', '..ksssk.....', '..kssdk.....', '.kssssk.....', '..kkkk......'],
  torchOn: [
    '.....yy.....', '....yfy.....', '...yfffy....', '...ffrff.y..', '....frrf....', '....kkkk....',
    '....kMMk....', '.....ww.....', '.....ww.....', '.....ww.....', '.....ww.....', '.....kk.....'],
  torchOff: [
    '......g.....', '.....g......', '......g.....', '............', '.....kk.....', '....kkkk....',
    '....kMMk....', '.....ww.....', '.....ww.....', '.....ww.....', '.....ww.....', '.....kk.....']
};

function drawIcon(canvasEl, name) {
  const g = canvasEl.getContext('2d');
  g.clearRect(0, 0, 12, 12);
  ICONS[name].forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!COLORS[row[x]]) continue;
      g.fillStyle = COLORS[row[x]];
      g.fillRect(x, y, 1, 1);
    }
  });
}

const mainIcon = document.getElementById('main-icon');
const torchIcon = document.getElementById('torch-icon');
const torchButton = document.getElementById('btn-torch');
const fuelBar = document.querySelector('#torch-fuel-bar i');
const fuelCount = document.getElementById('torch-count');
drawIcon(document.getElementById('sprint-icon'), 'foot');
drawIcon(mainIcon, 'hand');
drawIcon(torchIcon, 'torchOff');

// Karakterin yanındaki hedefe göre yapılacak iş: [buton simgesi, eldeki alet]
function currentAction() {
  const p = state.player;
  const first = (...keysList) => keysList.find(k => ownsPermanent(k)) || null;
  const axe = first('iron_axe', 'stone_axe'), pick = first('iron_pick', 'stone_pick'), weapon = first('spear') || axe;
  if (state.inCave) {
    const cp = state.cavePlayer;
    if (caveBats.some(b => Math.hypot(b.px - cp.px, b.py - cp.py) < 48)) return ['weapon', weapon];
    if (caveNodes.some(n => Math.hypot((n.gx + 0.5) * TILE - cp.px, (n.gy + 0.5) * TILE - cp.py) < 52)) return ['pick', pick];
    return ['hand', null];
  }
  const isl = state.currentIsland, near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
  if (isl === 0 && (near(1788, 790, 72) || near(640, 360, 58))) return ['hand', null];
  if (near(ISLANDS[isl].iskele.x, ISLANDS[isl].iskele.y, 68)) return ['hand', null];
  if (worldBuildings[isl].some(b => near(b.x, b.y, 55))) return ['hand', null];
  if (worldMobs[isl].some(m => near(m.x, m.y, 58))) return ['weapon', weapon];
  let target = null, best = 66;
  for (const e of worldEntities[isl]) {
    if (e.fixed) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < best) { best = d; target = e; }
  }
  if (!target) return ['hand', null];
  const kind = target.kind;
  if (['tree_wood', 'thorn_barrier', 'fallen_log', 'big_trunk', 'tree_root'].includes(kind)) return ['axe', kind === 'big_trunk' ? first('iron_axe') : axe];
  if (kind === 'bush_block') return axe ? ['axe', axe] : ['hand', null];
  if (kind === 'ford_rock') return ['pick', first('sledge')];
  if (kind === 'pebble_pile') return pick ? ['pick', pick] : ['hand', null];
  if (kind.startsWith('rock_') || ['granite_blocker', 'big_rock', 'rockfall', 'rich_iron', 'rock_heap', 'buried_wreck', 'wreck_part'].includes(kind)) return ['pick', pick];
  return ['hand', null];
}

let shownAction = 'hand', shownTorch = '';
function refreshControls() {
  const [icon, tool] = currentAction();
  state.heldTool = tool;
  state.actionIcon = icon;
  if (icon !== shownAction) {
    shownAction = icon;
    drawIcon(mainIcon, icon);
    mainIcon.classList.remove('pop'); void mainIcon.offsetWidth; mainIcon.classList.add('pop');
  }
  const owned = ownsPermanent('torch'), spare = state.inv.torch_fuel || 0;
  const status = !owned ? 'none' : state.torchLit ? (state.torchFuel <= 30 ? 'lit low' : 'lit') : (state.torchFuel <= 0 && !spare ? 'empty' : 'off');
  if (status !== shownTorch) {
    shownTorch = status;
    torchButton.classList.remove('none', 'lit', 'low', 'empty', 'off');
    torchButton.classList.add(...status.split(' '));
    drawIcon(torchIcon, state.torchLit ? 'torchOn' : 'torchOff');
  }
  const fuel = `${owned ? Math.round((state.torchFuel / TORCH_BURN_SECONDS) * 100) : 0}%`;
  if (fuelBar.style.width !== fuel) fuelBar.style.width = fuel;
  const badge = spare ? `+${spare}` : '';
  if (fuelCount.textContent !== badge) fuelCount.textContent = badge;
}

// =====================================================
// 2. MAXIMUM - KALICI EKİPMANLAR
// =====================================================
const UPGRADABLE = ['stone_axe', 'stone_pick', 'iron_pick', 'iron_axe', 'sledge', 'spear'];
const UPGRADE_COST = { 2: { wood: 3, stone: 3 }, 3: { wood: 3, iron_ingot: 1 } };

const section = document.createElement('div');
section.id = 'max-equip';
section.innerHTML = '<div class="max-title">MAXIMUM – KALICI EKİPMANLAR</div><div id="max-list"></div>';
document.querySelector('#craft-modal .p-modal').appendChild(section);

function equip(k) {
  state.equipped = k;
  const slot = state.hotbar.indexOf(k);
  if (slot >= 0) state.selectedSlot = slot; else state.hotbar[state.selectedSlot] = k;
  if (k === 'torch') toggleTorch(); else showToast(`🛠️ ${ITEMS[k].name} kuşanıldı.`);
  updateHUD();
  saveGame();
  renderEquipment();
}

function upgrade(k) {
  const next = upgradeLevel(k) + 1, cost = UPGRADE_COST[next];
  if (!cost || Object.entries(cost).some(([m, q]) => (state.inv[m] || 0) < q)) return;
  Object.entries(cost).forEach(([m, q]) => { state.inv[m] -= q; });
  state.upgrades[k] = next;
  playSfx(760, 'triangle', 0.2);
  showToast(`⬆️ ${ITEMS[k].name} Seviye ${next} oldu!`);
  saveGame();
  updateHUD();
  renderCraftGrid();
}

function renderEquipment() {
  const list = document.getElementById('max-list');
  list.innerHTML = '';
  const owned = PERMANENT.filter(ownsPermanent);
  if (!owned.length) {
    list.textContent = 'Henüz kalıcı ekipmanın yok. Bir alet ürettiğinde burada görünür.';
    return;
  }
  owned.forEach(k => {
    const card = document.createElement('div');
    card.className = 'max-card' + (state.equipped === k ? ' equipped' : '');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    const sprite = Sprites['icon_' + k] || Sprites.icon_stone;
    card.appendChild(makePx(28, 28, g => g.drawImage(sprite, 0, 0, 28, 28)));
    const info = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = ITEMS[k].name;
    const status = document.createElement('span');
    status.textContent = '✓ Sahip' + (UPGRADABLE.includes(k) ? ` • Sv.${upgradeLevel(k)}` : '') + (state.equipped === k ? ' • Elde' : '');
    info.append(name, status);
    card.appendChild(info);
    const cost = UPGRADABLE.includes(k) && UPGRADE_COST[upgradeLevel(k) + 1];
    if (cost) {
      const button = document.createElement('button');
      button.className = 'p-btn';
      button.textContent = 'YÜKSELT: ' + Object.entries(cost).map(([m, q]) => `${q} ${ITEMS[m].name}`).join(', ');
      button.disabled = Object.entries(cost).some(([m, q]) => (state.inv[m] || 0) < q);
      button.addEventListener('click', e => { e.stopPropagation(); upgrade(k); });
      card.appendChild(button);
    }
    card.addEventListener('click', () => equip(k));
    list.appendChild(card);
  });
}

const baseGrid = renderCraftGrid;
renderCraftGrid = function () { baseGrid(); renderEquipment(); };

// =====================================================
// 3. ANİMASYONLAR: DEVRİLME, PARÇALANMA, DÜŞEN KAYNAK
// =====================================================
let effects = [];
let lastTime = performance.now() / 1000;

function shatter(sprite, x, y, cave) {
  const cols = 4, rows = 3, w = sprite.width / cols, h = sprite.height / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      effects.push({
        type: 'shard', cave, sprite, sx: c * w, sy: r * h, sw: w, sh: h,
        x: x - sprite.width / 2 + c * w + w / 2, y: y + 10 - sprite.height + r * h + h / 2,
        vx: (c - 1.5) * 28 + (Math.random() - 0.5) * 40, vy: -70 - Math.random() * 60 + r * 18,
        angle: 0, spin: (Math.random() - 0.5) * 9, floor: y + 6 + Math.random() * 8, t: 0, dur: 1.1
      });
    }
  }
}
function dropGains(before, x, y, cave) {
  let order = 0;
  Object.keys(state.inv).forEach(k => {
    const gain = (state.inv[k] || 0) - (before[k] || 0);
    const icon = Sprites['icon_' + k];
    if (gain <= 0 || !icon) return;
    for (let i = 0; i < Math.min(gain, 4); i++, order++) {
      effects.push({
        type: 'drop', cave, icon, x, y: y - 14,
        gx: x + (Math.random() - 0.5) * 46, gy: y + 4 + Math.random() * 14, t: -order * 0.07, dur: 1.2
      });
    }
  });
  if (effects.length > 120) effects = effects.slice(-120);
}

window.drawEffects = function (g, inCave) {
  const now = performance.now() / 1000, dt = Math.min(0.05, Math.max(0, now - lastTime));
  lastTime = now;
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.t += dt;
    if (e.t >= e.dur) {
      if (e.type === 'drop') sound('collect'); // kaynak envantere ulaştı
      effects.splice(i, 1);
      continue;
    }
    if (e.cave !== inCave || e.t < 0) continue;
    g.save();
    if (e.type === 'impact') {
      // Darbe yıldızı
      const k = e.t / e.dur, r = 4 + k * 12;
      g.globalAlpha = 1 - k;
      g.strokeStyle = e.color; g.lineWidth = 2; g.beginPath();
      for (let a = 0; a < 6; a++) {
        const angle = (a / 6) * Math.PI * 2 + 0.4;
        g.moveTo(e.x + Math.cos(angle) * r * 0.4, e.y + Math.sin(angle) * r * 0.4);
        g.lineTo(e.x + Math.cos(angle) * r, e.y + Math.sin(angle) * r);
      }
      g.stroke();
    } else if (e.type === 'ring') {
      // İşlem tamamlandı halkası
      const k = e.t / e.dur;
      g.globalAlpha = 1 - k;
      g.strokeStyle = '#FDE047'; g.lineWidth = 2.5; g.beginPath();
      g.ellipse(e.x, e.y + 6, 8 + k * 30, 4 + k * 13, 0, 0, Math.PI * 2);
      g.stroke();
    } else if (e.type === 'fall') {
      const k = Math.min(1, e.t / 0.85);
      g.globalAlpha = e.t > 0.95 ? Math.max(0, 1 - (e.t - 0.95) / 0.45) : 1;
      g.translate(e.x, e.y + 9);
      g.rotate(e.dir * k * k * 1.5);
      g.drawImage(e.sprite, -e.sprite.width / 2, -e.sprite.height + 2);
    } else if (e.type === 'shard') {
      e.vy += 300 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.angle += e.spin * dt;
      if (e.y > e.floor) { e.y = e.floor; e.vy *= -0.35; e.vx *= 0.7; e.spin *= 0.6; }
      g.globalAlpha = Math.min(1, (e.dur - e.t) / 0.4);
      g.translate(e.x, e.y);
      g.rotate(e.angle);
      g.drawImage(e.sprite, e.sx, e.sy, e.sw, e.sh, -e.sw / 2, -e.sh / 2, e.sw, e.sh);
    } else {
      // Kaynak yere düşer, kısa süre bekler, karaktere uçar
      let x = e.gx, y = e.gy, size = 14;
      if (e.t < 0.38) {
        const k = e.t / 0.38;
        x = e.x + (e.gx - e.x) * k; y = e.y + (e.gy - e.y) * k - Math.sin(Math.PI * k) * 24;
      } else if (e.t > 0.75) {
        const k = Math.min(1, (e.t - 0.75) / 0.42);
        const tx = inCave ? state.cavePlayer.px : state.player.x, ty = (inCave ? state.cavePlayer.py : state.player.y) - 8;
        x = e.gx + (tx - e.gx) * k * k; y = e.gy + (ty - e.gy) * k * k; size = 14 - 8 * k;
      }
      g.drawImage(e.icon, x - size / 2, y - size / 2, size, size);
    }
    g.restore();
  }
};

const sound = name => { if (window.SES) window.SES.play(name); };
const MATERIAL = {
  wood: ['tree_wood', 'fallen_log', 'big_trunk', 'tree_root', 'thorn_barrier'],
  metal: ['rock_iron', 'rock_copper', 'rich_iron', 'rock_titanium', 'rock_quartz', 'rock_uranium', 'rock_sulfur', 'rock_obsidian', 'wreck_part', 'buried_wreck'],
  stone: ['rock_stone', 'big_rock', 'pebble_pile', 'rockfall', 'ford_rock', 'granite_blocker', 'rock_heap'],
  branch: ['branches', 'bush_block'],
  leaves: ['tree_vine', 'berry_bush']
};
const materialOf = kind => Object.keys(MATERIAL).find(m => MATERIAL[m].includes(kind));

const baseHandle = handleWorldEntity;
handleWorldEntity = function (ent, list, idx) {
  const before = { ...state.inv };
  const hp = ent.hp, vines = ent.vines, berries = ent.berries;
  baseHandle(ent, list, idx);
  const removed = !list.includes(ent);
  const changed = removed || ent.hp !== hp || ent.vines !== vines || ent.berries !== berries;
  const material = materialOf(ent.kind);
  if (!changed) { sound('blocked'); return; }
  if (material && material !== 'leaves') {
    effects.push({ type: 'impact', cave: false, x: ent.x, y: ent.y - 8, color: material === 'wood' ? '#FDBA74' : material === 'branch' ? '#A3E635' : '#E0F2FE', t: 0, dur: 0.22 });
  }
  if (removed) {
    const sprite = Sprites[ent.kind];
    if (ent.kind === 'tree_wood') {
      effects.push({ type: 'fall', cave: false, sprite, x: ent.x, y: ent.y, dir: ent.x >= state.player.x ? 1 : -1, t: 0, dur: 1.4 });
      sound('treeFall');
    } else {
      if (sprite && !['mushroom_world', 'broken_bridge'].includes(ent.kind)) shatter(sprite, ent.x, ent.y, false);
      if (material === 'stone' || material === 'metal') sound('rockBreak');
      else if (material === 'wood' || material === 'branch') sound('branch');
      else if (!material) sound(ent.kind === 'pickup' || ent.kind === 'mushroom_world' ? 'collect' : 'done');
    }
    if (material) effects.push({ type: 'ring', cave: false, x: ent.x, y: ent.y, t: 0, dur: 0.5 });
  } else if (material) sound(material);
  dropGains(before, ent.x, ent.y, false);
};
window.efektSayisi = type => effects.filter(e => !type || e.type === type).length; // test için
window.oyunEylemi = currentAction;

// Mağara damarları kırıldığında parçalanma ve düşen cevher
let seenNodes = null;
let seenInventory = {};
let seenCave = 0;
function watchCave() {
  const cave = window.aktifMagara ? window.aktifMagara() : 0;
  if (cave !== seenCave) { seenCave = cave; seenNodes = null; } // başka mağaraya geçiş kırılma sayılmaz
  if (seenNodes && state.inCave) {
    seenNodes.forEach(({ node: n, hp }) => {
      const x = (n.gx + 0.5) * TILE, y = (n.gy + 0.5) * TILE;
      if (!caveNodes.includes(n)) {
        if (Sprites[n.kind]) shatter(Sprites[n.kind], x, y, true);
        effects.push({ type: 'ring', cave: true, x, y, t: 0, dur: 0.5 });
        dropGains(seenInventory, x, y, true);
        sound('rockBreak');
      } else if (n.hp < hp) {
        effects.push({ type: 'impact', cave: true, x, y: y - 6, color: '#E0F2FE', t: 0, dur: 0.22 });
        sound('metal');
      }
    });
  }
  seenNodes = caveNodes.map(node => ({ node, hp: node.hp }));
  seenInventory = { ...state.inv };
}

const baseUpdate = update;
update = function (dt) {
  baseUpdate(dt);
  if (!state.storyDone) return;
  refreshControls();
  watchCave();
};

const style = document.createElement('style');
style.textContent = `
  #craft-modal .p-modal { height: min(490px, 95vh); }
  #craft-modal .p-modal-body { min-height: 0; }
  #max-equip { flex: 0 0 auto; border-top: 3px solid #5C4033; background: #DFC79A; padding: 5px 8px; }
  .max-title { font-family: 'Press Start 2P', monospace; font-size: 7px; margin-bottom: 4px; color: #7C2D12; }
  #max-list { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 3px; font-size: 16px; }
  .max-card { flex: 0 0 auto; display: grid; grid-template-columns: 30px auto; column-gap: 6px; row-gap: 3px; align-items: center;
    background: #F5E9D0; border: 2px solid #5C4033; border-radius: 6px; padding: 4px 7px; cursor: pointer; line-height: 1.05; }
  .max-card canvas { width: 28px; height: 28px; }
  .max-card strong, .max-card span { display: block; white-space: nowrap; }
  .max-card span { color: #166534; font-size: 14px; }
  .max-card.equipped { border-color: #D97706; background: #FEF3C7; box-shadow: 0 0 7px rgba(245, 158, 11, 0.7); }
  .max-card .p-btn { grid-column: 1 / -1; font-size: 6px; padding: 4px 5px; }
  @media (max-height: 440px) {
    #craft-modal .p-modal { height: 97vh; }
    #max-equip { padding: 2px 6px; }
    .max-card { padding: 2px 5px; font-size: 13px; }
    .max-card .p-btn { padding: 2px 4px; font-size: 5px; }
    .max-card span { font-size: 12px; }
  }
`;
document.head.appendChild(style);
})();
