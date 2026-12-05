/*
 * Performans: kare hızını izler, cihaz yavaşsa ağır efektleri azaltır ve istenirse
 * ekranda FPS göstergesi açar (saate üç kez dokun veya klavyede P).
 * gorev.js'ten sonra, yapim.js'ten önce yüklenir.
 */
(function () {
'use strict';

const kareler = [];
const sure = { oyun: 0, cizim: 0, kayit: 0 };
let onceki = 0, sonDegerlendirme = 0, yavas = 0, hizli = 0;
let deneme = null, faydasiz = false;
let mod = 'oto'; // 'oto' | 'az' (efektler azaltılmış) | 'tam'
window.dusukEfekt = false;

const ortalama = () => (kareler.length ? kareler.reduce((a, b) => a + b, 0) / kareler.length : 0);

function degerlendir(an) {
  if (an - sonDegerlendirme < 2000) return;
  sonDegerlendirme = an;
  if (mod !== 'oto' || an < 6000 || kareler.length < 30) return; // açılıştaki hazırlık sayılmaz
  const ms = ortalama();
  yavas = ms > 26 ? yavas + 1 : 0;   // yaklaşık 38 FPS altı
  hizli = ms < 18 ? hizli + 1 : 0;
  if (window.dusukEfekt && deneme && an - deneme.an > 8000) {
    // Efektleri azaltmak hızı artırmadıysa (ör. ekran 30 FPS'e sabitlenmiş) görüntü geri verilir
    if (ms > deneme.ms * 0.9) { window.dusukEfekt = false; faydasiz = true; }
    deneme = null;
  } else if (!window.dusukEfekt && !faydasiz && yavas >= 2) {
    window.dusukEfekt = true;
    deneme = { an, ms };
  } else if (hizli >= 10) window.dusukEfekt = false;
}

function kare(an) {
  if (onceki && !document.hidden && an - onceki < 1000) {
    kareler.push(an - onceki);
    if (kareler.length > 120) kareler.shift();
  }
  onceki = an;
  degerlendir(an);
  requestAnimationFrame(kare);
}
requestAnimationFrame(kare);

// Süre ölçümü: son değerlerin yumuşatılmış ortalaması
const olc = (ad, is) => function (...args) {
  const bas = performance.now();
  const sonuc = is.apply(this, args);
  const ms = performance.now() - bas;
  sure[ad] = ad === 'kayit' ? ms : sure[ad] * 0.9 + ms * 0.1;
  return sonuc;
};
update = olc('oyun', update);
render = olc('cizim', render);
if (window.denizCiz) window.denizCiz = olc('cizim', window.denizCiz);
saveGame = olc('kayit', saveGame);

// =====================================================
// GÖSTERGE
// =====================================================
let kutu = null, zamanlayici = 0;
function yaz() {
  const ms = ortalama(), enYavas = kareler.length ? Math.max(...kareler) : 0;
  kutu.textContent = `FPS ${ms ? Math.round(1000 / ms) : 0} • en yavaş kare ${Math.round(enYavas)} ms • oyun ${sure.oyun.toFixed(1)} ms • çizim ${sure.cizim.toFixed(1)} ms • son kayıt ${Math.round(sure.kayit)} ms • `
    + `nesne ${worldEntities[state.currentIsland].length} • ekran ${canvas.width}x${canvas.height} • efekt: ${mod === 'oto' ? (window.dusukEfekt ? 'oto (az)' : 'oto (tam)') : mod === 'az' ? 'az' : 'tam'}`;
}
function gosterge() {
  if (kutu) { clearInterval(zamanlayici); kutu.remove(); kutu = null; return; }
  kutu = document.createElement('button');
  kutu.id = 'perf-box';
  kutu.title = 'Efekt ayarını değiştirmek için dokun';
  kutu.style.cssText = 'position:fixed;left:50%;top:72px;transform:translateX(-50%);z-index:320;max-width:70vw;background:rgba(10,15,25,0.86);color:#A7F3D0;border:2px solid #14532D;border-radius:6px;padding:3px 9px;font:16px VT323,monospace;cursor:pointer;';
  kutu.addEventListener('click', () => {
    mod = mod === 'oto' ? 'az' : mod === 'az' ? 'tam' : 'oto';
    window.dusukEfekt = mod === 'az';
    kutu.blur();
    yaz();
  });
  document.body.appendChild(kutu);
  yaz();
  zamanlayici = setInterval(yaz, 500);
}
let dokunma = [];
document.querySelector('.clock-pill').addEventListener('click', () => {
  const an = performance.now();
  dokunma = dokunma.filter(t => an - t < 1500).concat(an);
  if (dokunma.length >= 3) { dokunma = []; gosterge(); }
});
window.addEventListener('keydown', e => {
  if (e.key.toLowerCase() === 'p' && !e.repeat && !e.ctrlKey && !e.metaKey) gosterge();
});

window.PERF = { gosterge, sure, ortalama };
})();
