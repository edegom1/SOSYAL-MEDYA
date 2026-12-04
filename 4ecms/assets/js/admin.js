/* 4E Panel — yönetim paneli etkileşimleri (bağımlılıksız) */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const A = window.ADMIN || { base: '/yonetim', csrf: '' };

/* kenar menü (mobil) */
const side = $('#side'), tg = $('#sideToggle');
tg && tg.addEventListener('click', () => side.classList.toggle('open'));
document.addEventListener('click', e => { if (side && side.classList.contains('open') && !side.contains(e.target) && e.target !== tg) side.classList.remove('open'); });

/* onaylı formlar */
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-confirm]');
  if (f && !confirm(f.dataset.confirm)) e.preventDefault();
});

/* URL kopyala */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const u = new URL(b.dataset.copy, location.origin).href;
  try { await navigator.clipboard.writeText(u); b.textContent = 'Kopyalandı ✓'; } catch { prompt('URL:', u); }
  setTimeout(() => b.textContent = 'URL kopyala', 1500);
});

/* panel: SEO sağlığı → tür seçimi */
$$('[data-seo]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const box = $('#seoLinks'); if (!box) return;
  box.hidden = false;
  $$('a', box).forEach(c => c.href = `${A.base}/icerik/${c.dataset.type}?seo=${a.dataset.seo}`);
}));

/* Türkçe uyumlu slug */
const slugify = s => s.replace(/['’`]/g, '').replace(/[çÇ]/g, 'c').replace(/[ğĞ]/g, 'g').replace(/[ıIİ]/g, 'i').replace(/[öÖ]/g, 'o').replace(/[şŞ]/g, 's').replace(/[üÜ]/g, 'u')
  .replace(/[âÂ]/g, 'a').replace(/[îÎ]/g, 'i').replace(/[ûÛ]/g, 'u').replace(/&/g, ' ve ')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
const trLower = s => (s || '').replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr-TR');

/* menü: içerik seçince URL ve etiket doldur */
const up = $('#urlPick');
up && up.addEventListener('change', () => {
  const o = up.selectedOptions[0]; if (!o || !o.value) return;
  $('#menuUrl').value = o.value;
  const l = $('#menuLabel'); if (!l.value.trim()) l.value = o.dataset.title || '';
});

/* medya: sürükle-bırak */
const drop = $('#drop');
if (drop) {
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { $('#upFiles').files = e.dataTransfer.files; $('#uploadForm').requestSubmit ? $('#uploadForm').requestSubmit() : $('#uploadForm').submit(); });
}

/* ---------- medya seçici modal ---------- */
const modal = $('#mediaModal');
let pickCb = null;
async function loadMedia() {
  const g = $('#mmGrid'); g.innerHTML = '<p class="muted">Yükleniyor…</p>';
  try {
    const rows = await (await fetch(A.base + '/medya/json', { credentials: 'same-origin' })).json();
    g.innerHTML = rows.length ? '' : '<p class="muted">Kütüphane boş. Sağ üstten görsel yükleyin.</p>';
    rows.forEach(r => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mpick'; b.title = r.alt || r.file;
      b.innerHTML = `<img src="${r.url}" alt="" loading="lazy">`;
      b.onclick = () => { pickCb && pickCb(r); closeModal(); };
      g.appendChild(b);
    });
  } catch { g.innerHTML = '<p class="muted">Liste alınamadı.</p>'; }
}
function openModal(cb) { if (!modal) return; pickCb = cb; modal.hidden = false; loadMedia(); }
function closeModal() { modal && (modal.hidden = true); pickCb = null; }
modal && modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
const mmUp = $('#mmUpload');
mmUp && mmUp.addEventListener('change', async () => {
  if (!mmUp.files.length) return;
  const fd = new FormData(); fd.append('_csrf', A.csrf); fd.append('_ajax', '1');
  [...mmUp.files].forEach(f => fd.append('files[]', f));
  $('#mmGrid').innerHTML = '<p class="muted">Yükleniyor…</p>';
  try {
    const r = await (await fetch(A.base + '/medya', { method: 'POST', body: fd, credentials: 'same-origin' })).json();
    if (r.errors && r.errors.length) alert(r.errors.join('\n'));
  } catch { alert('Yükleme başarısız.'); }
  mmUp.value = ''; loadMedia();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pick-media]'); if (!b) return;
  const inp = document.getElementById(b.dataset.pickMedia);
  openModal(r => {
    inp.value = b.dataset.full ? r.url : r.file;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });
});

/* ---------- içerik düzenleme ---------- */
const form = $('#editForm');
if (!form) return;

/* sekmeler */
$$('.edit-main .tabs button').forEach(b => b.addEventListener('click', () => {
  $$('.edit-main .tabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('.edit-main .tab-panel').forEach(p => p.hidden = p.id !== b.dataset.tab);
}));

/* slug */
const title = $('#fTitle'), slug = $('#fSlug'), parent = $('#fParent'), slugBase = $('#slugBase');
let autoSlug = slug && slug.dataset.auto === '1';
title && slug && title.addEventListener('input', () => { if (autoSlug) slug.value = slugify(title.value); update(); });
slug && slug.addEventListener('input', () => { autoSlug = false; const p = slug.selectionStart; slug.value = slugify(slug.value).slice(0, 120) + (slug.value.endsWith('-') ? '-' : ''); slug.setSelectionRange(p, p); update(); });
slug && slug.addEventListener('blur', () => { slug.value = slugify(slug.value); update(); });
const basePath = () => { const o = parent && parent.selectedOptions[0]; return o && o.value ? (o.dataset.path || '') : form.dataset.base; };
parent && parent.addEventListener('change', () => { slugBase.textContent = basePath(); update(); });
if (parent && slugBase) slugBase.textContent = basePath();

/* görsel */
const fImage = $('#fImage'), prev = $('#imgPrev'), clr = $('#imgClear'), fFile = $('#fImageFile');
const showImg = src => { if (!prev) return; prev.hidden = !src; prev.src = src || ''; clr && (clr.hidden = !src); };
fImage && fImage.addEventListener('change', () => { showImg(fImage.value ? '/uploads/' + fImage.value : ''); fFile && (fFile.value = ''); update(); });
fFile && fFile.addEventListener('change', () => { const f = fFile.files[0]; if (f) showImg(URL.createObjectURL(f)); update(); });
clr && clr.addEventListener('click', () => { fImage.value = ''; fFile && (fFile.value = ''); showImg(''); update(); });

/* zengin metin editörü */
const ed = $('[data-editor]');
const area = ed && $('.ed-area', ed), src = ed && $('.ed-src', ed);
let htmlMode = false;
const clean = h => h.replace(/<p>\s*(<(ul|ol|h[1-6]|blockquote|div)[\s>][\s\S]*?<\/\2>)\s*<\/p>/gi, '$1').replace(/<(\w+)([^>]*)\sstyle="[^"]*"/gi, '<$1$2').replace(/<span>([\s\S]*?)<\/span>/gi, '$1').replace(/<p><br><\/p>/gi, '').replace(/&nbsp;/g, ' ').trim();
const sync = () => { if (!htmlMode) src.value = clean(area.innerHTML); update(); };
if (ed) {
  area.innerHTML = src.value.trim() || '<p><br></p>';
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch {}
  let lastRange = null;
  document.addEventListener('selectionchange', () => {
    const sel = window.getSelection();
    if (sel.rangeCount && area.contains(sel.anchorNode)) lastRange = sel.getRangeAt(0).cloneRange();
  });
  const restore = () => {
    area.focus();
    const sel = window.getSelection();
    if (lastRange && !(sel.rangeCount && area.contains(sel.anchorNode))) { sel.removeAllRanges(); sel.addRange(lastRange); }
  };
  area.addEventListener('input', sync);
  /* Chrome bazen listeyi <p> içine sarar ve imleci başa atar: düzelt */
  const fixList = () => {
    const sel = window.getSelection(); if (!sel.rangeCount) return;
    let n = sel.anchorNode; n = n && n.nodeType === 3 ? n.parentNode : n;
    const li = n && n.closest ? n.closest('li') : null; if (!li) return;
    const list = li.parentNode;
    if (list.parentNode && list.parentNode.nodeName === 'P' && area.contains(list.parentNode)) {
      const p = list.parentNode; p.parentNode.insertBefore(list, p); if (!p.textContent.trim()) p.remove();
    }
    const r = document.createRange(); r.selectNodeContents(li); r.collapse(false);
    sel.removeAllRanges(); sel.addRange(r);
  };
  area.addEventListener('paste', e => {
    // yapıştırılan içeriği sadeleştir: düz metin veya temel HTML
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    e.preventDefault();
    if (html) {
      const d = document.createElement('div'); d.innerHTML = html;
      d.querySelectorAll('script,style,meta,link,iframe,object').forEach(n => n.remove());
      d.querySelectorAll('*').forEach(n => { [...n.attributes].forEach(a => { if (!['href', 'src', 'alt'].includes(a.name)) n.removeAttribute(a.name); }); });
      document.execCommand('insertHTML', false, d.innerHTML.replace(/<\/?(span|font|div)[^>]*>/gi, ''));
    } else document.execCommand('insertText', false, text);
  });
  $('.ed-bar', ed).addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
  $('.ed-bar', ed).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.html !== undefined) {
      htmlMode = !htmlMode;
      if (htmlMode) { src.value = clean(area.innerHTML); src.hidden = false; area.hidden = true; }
      else { area.innerHTML = src.value.trim() || '<p><br></p>'; src.hidden = true; area.hidden = false; }
      b.classList.toggle('on', htmlMode);
      $$('.ed-bar button', ed).forEach(x => { if (x !== b) x.disabled = htmlMode; });
      return;
    }
    restore();
    if (b.dataset.cmd) {
      document.execCommand(b.dataset.cmd, false, null);
      if (/List$/.test(b.dataset.cmd)) fixList();
    }
    if (b.dataset.block) {
      const cur = (document.queryCommandValue('formatBlock') || '').toLowerCase();
      document.execCommand('formatBlock', false, '<' + (cur === b.dataset.block ? 'p' : b.dataset.block) + '>');
    }
    if (b.dataset.link !== undefined) {
      const keep = lastRange ? lastRange.cloneRange() : null;
      const u = prompt('Bağlantı adresi (site içi için /hizmetler gibi):', '/');
      if (keep) { const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(keep); }
      if (u) document.execCommand('createLink', false, u.trim());
    }
    if (b.dataset.img !== undefined) {
      const range = lastRange ? lastRange.cloneRange() : null;
      openModal(r => {
        area.focus();
        const sel = window.getSelection();
        if (range) { sel.removeAllRanges(); sel.addRange(range); }
        const alt = (prompt('Görsel alt metni (SEO ve erişilebilirlik):', r.alt || '') || '').replace(/"/g, '&quot;');
        document.execCommand('insertHTML', false, `<img src="${r.url}" alt="${alt}" loading="lazy"${r.width ? ` width="${r.width}" height="${r.height}"` : ''}>`);
        sync();
      });
      return;
    }
    sync();
  });
  src.addEventListener('input', update);
  form.addEventListener('submit', () => { if (!htmlMode) src.value = clean(area.innerHTML); });
}

/* karakter sayaçları */
$$('.counter').forEach(c => {
  const inp = document.getElementById(c.dataset.for), mn = +c.dataset.min, mx = +c.dataset.max;
  const f = () => { const n = inp.value.length; c.textContent = n + ' / ' + mx; c.className = 'counter ' + (n === 0 ? '' : n > mx ? 'bad' : n >= mn ? 'good' : 'mid'); };
  inp.addEventListener('input', f); f();
});

/* SERP önizleme + canlı SEO kontrol listesi (sunucudaki seo_score ile aynı kurallar) */
function update() {
  const body = src ? src.value : '';
  const tmp = document.createElement('div'); tmp.innerHTML = body;
  const text = tmp.textContent.replace(/\s+/g, ' ').trim();
  const words = text ? text.split(' ').length : 0;
  const wc = $('#wordCount'); wc && (wc.textContent = words + ' kelime');
  if (form.dataset.routable !== '1') return;

  const t = title.value.trim(), mt = ($('#fMetaTitle').value.trim() || t), md = ($('#fMetaDesc').value.trim() || $('#fSummary').value.trim());
  const sl = slug ? slug.value.trim() : '';
  const path = form.dataset.home === '1' ? '/' : (basePath() + '/' + sl).replace(/\/+/g, '/');
  $('#serpTitle').textContent = (mt + (form.dataset.home === '1' ? '' : ' | ' + A.siteName)).slice(0, 70) + ((mt + ' | ' + A.siteName).length > 70 ? '…' : '');
  $('#serpDesc').textContent = md ? (md.length > 158 ? md.slice(0, 157) + '…' : md) : 'Meta açıklama boş — Google sayfadan bir parça seçecek.';
  $('#serpUrl').textContent = (A.site + path).replace(/^https?:\/\//, '').replace(/\//g, ' › ').replace(/ › $/, '');

  const kw = trLower($('#fKw').value.trim());
  const firstP = (tmp.querySelector('p') || {}).textContent || text.slice(0, 300);
  const h2s = [...tmp.querySelectorAll('h2')].map(h => trLower(h.textContent));
  const internal = [...tmp.querySelectorAll('a[href]')].filter(a => { const h = a.getAttribute('href'); return h.startsWith('/') || h.includes(location.host); }).length;
  const hasImg = !!($('#fImage').value || ($('#fImageFile') && $('#fImageFile').files.length));
  const imgOk = (!hasImg || $('#fImgAlt').value.trim() !== '') && ![...tmp.querySelectorAll('img')].some(i => !(i.getAttribute('alt') || '').trim());
  const kwSlug = kw ? slugify(kw) : '';
  const checks = [
    ['Meta başlık uzunluğu (30–60)', mt.length >= 30 && mt.length <= 60, mt.length + ' karakter'],
    ['Meta açıklama uzunluğu (120–158)', md.length >= 120 && md.length <= 158, md.length + ' karakter'],
    ['Odak anahtar kelime belirlendi', !!kw, ''],
    ['Anahtar kelime başlıkta', !!kw && (trLower(mt).includes(kw) || trLower(t).includes(kw)), ''],
    ["Anahtar kelime URL'de (slug)", !!kwSlug && sl.includes(kwSlug), ''],
    ['Anahtar kelime meta açıklamada', !!kw && trLower(md).includes(kw), ''],
    ['Anahtar kelime ilk paragrafta', !!kw && trLower(firstP).includes(kw), ''],
    ["Anahtar kelime en az bir H2'de", !!kw && h2s.some(h => h.includes(kw)), h2s.length + ' H2'],
    ['İçerik en az 300 kelime', words >= 300, words + ' kelime'],
    ['Görsellerde alt metin var', imgOk, hasImg ? '' : 'öne çıkan görsel yok'],
    ['En az 1 iç bağlantı', internal >= 1, internal + ' iç bağlantı'],
  ];
  const ok = checks.filter(c => c[1]).length, score = Math.round(ok / checks.length * 100);
  $('#seoChecks').innerHTML = checks.map(([l, o, h]) => `<li class="${o ? 'ok' : 'no'}">${l}${h ? ` <small class="muted">(${h})</small>` : ''}</li>`).join('');
  const cls = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'bad';
  $$('.edit .score').forEach(s => { s.className = 'score ' + cls; s.textContent = score; });
}
['input', 'change'].forEach(ev => form.addEventListener(ev, e => { if (!e.target.closest('[data-editor]')) update(); }));
update();

/* kaydedilmemiş değişiklik uyarısı */
let dirty = false;
form.addEventListener('input', () => dirty = true);
form.addEventListener('submit', () => dirty = false);
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
})();
