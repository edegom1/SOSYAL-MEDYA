/* 4E Yazılım — ön yüz etkileşimleri (bağımlılıksız, defer ile yüklenir) */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer:fine)').matches;

/* nav, ilerleme çubuğu, yukarı çık */
const nav = $('#nav'), prog = $('#progress'), toTop = $('#toTop');
const onScroll = () => {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  nav && nav.classList.toggle('scrolled', y > 30);
  prog && (prog.style.width = (h > 0 ? y / h * 100 : 0) + '%');
  toTop && toTop.classList.toggle('show', y > 800);
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();
toTop && (toTop.onclick = () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

/* mobil menü */
const burger = $('#burger'), menu = $('#menu');
if (burger && menu) {
  burger.onclick = () => { const o = menu.classList.toggle('open'); burger.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
  $$('.mi.has-sub > a', menu).forEach(a => a.addEventListener('click', e => {
    if (innerWidth > 860) return;
    const mi = a.parentElement; if (!mi.classList.contains('open')) { e.preventDefault(); mi.classList.add('open'); }
  }));
}

/* spot ışığı */
document.addEventListener('pointermove', e => {
  const c = e.target.closest && e.target.closest('.spot'); if (!c) return;
  const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px');
}, { passive: true });

/* mıknatıs butonlar + 3B eğim */
if (!reduce && fine) {
  $$('.magnetic').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
    b.addEventListener('pointerleave', () => b.style.transform = '');
  });
  const stage = $('#stage'), phone = $('#phone');
  if (stage && phone) {
    stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; phone.style.transform = `translateX(-50%) rotateY(${-14 + x * 22}deg) rotateX(${6 - y * 16}deg)`; });
    stage.addEventListener('pointerleave', () => phone.style.transform = '');
  }
}

/* yazı makinesi: <span id="typed" data-words='["a","b"]'> */
const tEl = $('#typed');
if (tEl && !reduce) {
  let words; try { words = JSON.parse(tEl.dataset.words || '[]'); } catch { words = []; }
  if (words.length > 1) {
    let wi = 0, ci = words[0].length, del = true;
    (function tick() {
      if (del) { ci--; if (ci <= 0) { del = false; wi = (wi + 1) % words.length; } }
      else { ci++; if (ci >= words[wi].length) { del = true; tEl.textContent = words[wi]; return setTimeout(tick, 1800); } }
      tEl.textContent = words[wi].slice(0, ci); setTimeout(tick, del ? 40 : 75);
    })();
  }
}

/* kayan teknoloji şeridi */
const tr = $('#track'); if (tr) tr.innerHTML += tr.innerHTML;

/* görünür olunca beliren öğeler, sayaçlar, süreç çizgisi */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const t = e.target; t.classList.add('in');
  if (t.classList.contains('count')) { const to = +t.dataset.to, st = performance.now(); (function f(n) { const p = Math.min((n - st) / 1400, 1); t.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(st); }
  if (t.classList.contains('steps')) { const l = $('.steps-line i', t); l && (l.style.width = '100%'); $$('.step', t).forEach((s, i) => setTimeout(() => s.classList.add('in'), i * 320)); }
  io.unobserve(t);
}), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
$$('.rv, .count, .steps').forEach(el => io.observe(el));
if (reduce) $$('.rv').forEach(el => el.classList.add('in'));

/* filtre: <div class="filters" data-target="#works"><button data-f="all"> … ; kartlarda data-k="app game" */
$$('.filters').forEach(fb => {
  const box = $(fb.dataset.target || '#works'); if (!box) return;
  $$('button', fb).forEach(b => b.onclick = () => {
    $$('button', fb).forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
    b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
    const f = b.dataset.f;
    $$('[data-k]', box).forEach(w => { const show = f === 'all' || w.dataset.k.split(' ').includes(f); w.classList.toggle('hide', !show); if (show) w.classList.add('in'); });
  });
});

/* sekmeler: <div class="ptabs" data-target="#planWrap"><button data-p="web">; paneller: <div class="plans" data-panel="web"> */
$$('.ptabs').forEach(tb => {
  const wrap = $(tb.dataset.target || '#planWrap'); if (!wrap) return;
  const show = k => {
    $$('button', tb).forEach(x => { const on = x.dataset.p === k; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    $$('[data-panel]', wrap).forEach(p => p.hidden = p.dataset.panel !== k);
  };
  $$('button', tb).forEach(b => b.onclick = () => { show(b.dataset.p); history.replaceState(null, '', '#' + b.dataset.p); });
  const h = location.hash.slice(1); if (h && $(`[data-panel="${h}"]`, wrap)) show(h);
});

/* SSS akordeon: .qa > button + .ans */
document.addEventListener('click', e => {
  const b = e.target.closest('.qa > button'); if (!b) return;
  const qa = b.parentElement, o = qa.classList.toggle('open'); b.setAttribute('aria-expanded', o);
});

/* paket "Teklif Al" butonları: data-pick="Paket adı" → iletişim/teklif sayfasına konu ile git */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-pick]'); if (!a) return;
  const form = $('#cform');
  if (form) { e.preventDefault(); fillForm(form, a.dataset.subject || 'Web Sitesi', `Merhaba, "${a.dataset.pick}" paketi için teklif almak istiyorum.`); form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
});

function fillForm(form, subject, msg) {
  const s = $('[name=subject]', form), m = $('[name=message]', form);
  if (s && subject) { const o = [...s.options].find(o => o.value === subject || o.text === subject); if (o) s.value = o.value; }
  if (m && !m.value.trim()) m.value = msg; else if (m && msg) m.value = msg;
  m && m.focus({ preventScroll: true });
}

/* teklif sihirbazı: #hesapla; sonuç #cform'a aktarılır (aynı sayfa) */
const wiz = $('#hesapla');
if (wiz) {
  const pages = $('#cPages', wiz), pOut = $('#cPagesOut', wiz);
  const times = { landing: ['1–2 hafta', false], kurumsal: ['2–4 hafta', true], eticaret: ['4–6 hafta', true], mobil: ['4–12 hafta', true], oyun: ['4–12 hafta', true] };
  const subj = { landing: 'Web Sitesi', kurumsal: 'Web Sitesi', eticaret: 'E-Ticaret', mobil: 'Mobil Uygulama', oyun: 'Oyun' };
  const state = () => {
    const inp = $('input[name=t]:checked', wiz), t = inp.value, [time, multi] = times[t] || ['—', true];
    if (!multi) pages.value = 1; else if (pages.disabled) pages.value = 5;
    pages.disabled = !multi;
    const feats = $$('#cFeat input:checked', wiz).map(c => c.nextElementSibling.textContent.trim());
    const fast = $('input[name=s]:checked', wiz).value !== '1';
    return { t, label: inp.nextElementSibling.textContent.trim(), pg: +pages.value, feats, fast, time };
  };
  const calc = () => {
    const s = state();
    pOut.textContent = s.pg; pages.style.setProperty('--p', (s.pg - 1) / 29 * 100 + '%');
    const el = $('#cTotal', wiz); el.textContent = s.label;
    if (!reduce && el.animate) el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
    $('#cSum', wiz).innerHTML = [`${s.pg} sayfa / ekran`, ...(s.feats.length ? s.feats : ['Ek özellik seçilmedi']), s.fast ? 'Acil teslim' : 'Standart teslim'].map(x => `<li>${x.replace(/</g, '&lt;')}</li>`).join('');
    $('#cTime', wiz).textContent = s.fast ? 'öncelikli planlama' : s.time;
  };
  wiz.addEventListener('input', calc); calc();
  const cta = $('#cCta', wiz);
  cta && cta.addEventListener('click', e => {
    const s = state(), form = $('#cform');
    const msg = `Teklif sihirbazından: ${s.label}, ${s.pg} sayfa/ekran${s.feats.length ? ', özellikler: ' + s.feats.join(', ') : ''}${s.fast ? ', acil teslim' : ''}. Teklif almak istiyorum.`;
    if (form) { e.preventDefault(); fillForm(form, subj[s.t], msg); form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
    else { cta.href = '/teklif-al?mesaj=' + encodeURIComponent(msg) + '&konu=' + encodeURIComponent(subj[s.t]) + '#form'; }
  });
}

/* form: URL'den ön doldurma (?konu=&mesaj=) + istemci doğrulaması */
const form = $('#cform');
if (form) {
  const q = new URLSearchParams(location.search);
  if (q.get('mesaj') || q.get('konu')) fillForm(form, q.get('konu'), q.get('mesaj') || '');
  form.addEventListener('submit', e => {
    let bad = null;
    $$('[required]', form).forEach(i => {
      const ok = i.type === 'checkbox' ? i.checked : i.value.trim() !== '' && (i.type !== 'email' || /^\S+@\S+\.\S+$/.test(i.value));
      i.classList.toggle('invalid', !ok); if (!ok && !bad) bad = i;
    });
    if (bad) { e.preventDefault(); bad.focus(); }
    else { const b = $('button[type=submit]', form); b && (b.disabled = true, b.textContent = 'Gönderiliyor…'); }
  });
}

/* ana sayfa ağ animasyonu: <canvas id="net"> */
const cv = $('#net');
if (cv && !reduce) {
  const cx = cv.getContext('2d'); let W, H, pts = [], mouse = { x: -999, y: -999 }, visible = true;
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.min(80, Math.floor(W * H / 18000)); pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, c: Math.random() < .6 ? '212,175,55' : '200,150,30' })); };
  size(); addEventListener('resize', size);
  cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  cv.parentElement.addEventListener('pointerleave', () => mouse.x = mouse.y = -999);
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(cv);
  (function draw() {
    requestAnimationFrame(draw); if (!visible || document.hidden) return; cx.clearRect(0, 0, W, H);
    for (const p of pts) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, dm = Math.hypot(dx, dy); if (dm < 140) { p.x += dx / dm * 1.2; p.y += dy / dm * 1.2; }
      cx.fillStyle = `rgba(${p.c},.9)`; cx.beginPath(); cx.arc(p.x, p.y, 1.6, 0, 7); cx.fill(); }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 130) { cx.strokeStyle = `rgba(${a.c},${(1 - d / 130) * .3})`; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); } }
  })();
}

/* bağlantıya yakın gelindiğinde sayfayı önceden yükle (hızlı geçiş) */
const pre = new Set();
document.addEventListener('pointerover', e => {
  const a = e.target.closest && e.target.closest('a[href^="/"]');
  if (!a || pre.has(a.href) || a.target || a.hasAttribute('download') || a.href.includes('/yonetim')) return;
  pre.add(a.href); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l);
}, { passive: true });
})();

/* oynanabilir oyun: tıklayınca yükle (sayfa hızını korur) + tam ekran */
document.addEventListener('click', e => {
  const s = e.target.closest('[data-game-start]');
  if (s) {
    const box = s.closest('.game-frame'), f = document.createElement('iframe');
    f.src = box.dataset.src; f.title = 'Oyun'; f.allow = 'fullscreen; autoplay; gamepad; accelerometer; gyroscope';
    f.setAttribute('allowfullscreen', ''); box.innerHTML = ''; box.appendChild(f); f.focus();
    return;
  }
  const fs = e.target.closest('[data-game-fs]');
  if (fs) {
    const box = fs.closest('.game-box').querySelector('.game-frame');
    const st = box.querySelector('[data-game-start]'); if (st) st.click();
    const el = box.querySelector('iframe') || box;
    (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
  }
});

/* YouTube hafif oynatıcı: küçük resme basılınca gömülü video açılır (sayfa yüklenirken YouTube betiği çekilmez) */
document.addEventListener('click', e => {
  const c = e.target.closest('[data-yt]'); if (!c) return;
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(c.dataset.yt) + '?autoplay=1&rel=0&playsinline=1';
  f.title = c.getAttribute('aria-label') || 'YouTube videosu'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.className = 'yt-frame';
  c.replaceWith(f);
});
