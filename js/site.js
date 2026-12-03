/* music per page: home — Debussy, LIGHT SIDE — Satie (both public-domain/free recordings from Wikimedia Commons) */
const MUSIC = (() => {
 const pg = document.body.dataset.page;
 if (pg === 'he') return { src: '/assets/music-he.mp3',
  ru: 'Rolla Coasta', en: 'Rolla Coasta', uz: 'Rolla Coasta', label: 'Rolla Coasta, «Constant Movement»',
  credit: 'Rolla Coasta — <i>Constant Movement</i> (Epidemic Sound)' };
 if (pg === 'lsm') return { src: '/assets/music-ls.mp3',
  ru: 'Pip Mondy', en: 'Pip Mondy', uz: 'Pip Mondy', label: 'Pip Mondy, «Every Father’s Dream»',
  credit: 'Pip Mondy — <i>Every Father’s Dream</i> (Epidemic Sound)' };
 return { src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg.mp3',
  ru: 'Дебюсси', en: 'Debussy', uz: 'Debyussi', label: 'Клод Дебюсси, «Лунный свет»',
  credit: 'C. Debussy — <i>Clair de lune</i>, <a href="https://commons.wikimedia.org/wiki/File:Clair_de_lune_(Claude_Debussy)_Suite_bergamasque.ogg">Laurens Goedhart</a> (<a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>)' };
})();
/* DONA — shared site script: navigation, languages, painted background, music, cart, 3D candy videos */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = document.body.dataset.page || 'home';
let lang = 'ru';
try { lang = localStorage.getItem('dona-lang') || 'ru'; } catch (e) {}
const T = (ru, en, uz) => lang === 'en' ? en : lang === 'uz' ? (uz ?? ru) : ru;

/* ---------- the four HIGH-END flavours and the Light Side box (shared data) ---------- */
const HE = [
 {k: 'macadamia', name: 'Macadamia Caramel', ui: '#d9dde4', kick: 'Milk · Hawaii',
  ru: 'Медленная, тягучая мелодия: макадамия, укрытая мягкой карамелью и нежным молочным шоколадом. Сливочная, маслянистая — она звучит ещё долго после последнего кусочка.',
  en: 'A slow, lingering melody: macadamia wrapped in soft caramel and delicate milk chocolate. Creamy and buttery, it keeps playing long after the last bite.',
  uz: 'Sekin, cho‘ziluvchan kuy: yumshoq karamel va nozik sutli shokoladga o‘ralgan makadamiya. Qaymoqli, moyli — oxirgi tishlamdan keyin ham uzoq yangraydi.'},
 {k: 'walnuts', name: 'Salted Walnuts', ui: '#ff3b46', kick: 'Milk · Uzbekistan',
  ru: 'Контрапункт сладкого и солёного: карамелизованный грецкий орех и морская соль в молочном шоколаде. Два голоса — и ни один не перебивает другой.',
  en: 'A counterpoint of sweet and salt: caramelised walnut and sea salt in milk chocolate. Two voices, and neither drowns out the other.',
  uz: 'Shirin va sho‘r kontrapunkti: karamellangan yong‘oq va dengiz tuzi sutli shokoladda. Ikki ovoz — biri ikkinchisini bosib ketmaydi.'},
 {k: 'chamoq', name: 'Chamoq Mayiz', ui: '#f0a640', kick: 'Milk · Uzbekistan',
  ru: 'Народная песня в золотой раме: обжаренные семена и вяленый изюм в молочном шоколаде. Вкус, который в Узбекистане узнают с первой ноты.',
  en: 'A folk song in a golden frame: roasted seeds and sun-dried raisins in milk chocolate. A taste Uzbekistan recognises from the very first note.',
  uz: 'Oltin ramkadagi xalq qo‘shig‘i: sutli shokoladdagi qovurilgan urug‘lar va mayiz. O‘zbekistonda birinchi notasidanoq taniladigan ta’m.'},
 {k: 'pistachio', name: 'Pistachio Pate', ui: '#a8d86e', kick: 'Milk · Iran',
  ru: 'Самый смелый мазок на холсте: тонко перемолотая фисташковая паста в молочном шоколаде. Насыщенный цвет, глубокий бархатный вкус.',
  en: 'The boldest stroke on the canvas: finely ground pistachio paste in milk chocolate. Saturated colour, a deep, velvety taste.',
  uz: 'Kartinadagi eng dadil chiziq: sutli shokoladdagi mayin maydalangan pista pastasi. To‘yingan rang, chuqur baxmaldek ta’m.'}
];
const BOXC = {white: ['Белая', 'White', 'Oq'], black: ['Чёрная', 'Black', 'Qora'], red: ['Красная', 'Red', 'Qizil']};

/* ---------- navigation + footer, the same on every page ---------- */
const NAV = `<nav class="top" aria-label="Главное меню">
 <a class="home" href="/" aria-label="DONA — главная"><img src="/assets/logo-word.webp" alt="DONA"></a>
 <div class="pg">
  <a href="/high-end" data-p="he">HIGH-END</a>
  <a href="/light-side" data-p="lsm">LIGHT SIDE</a>
  <a href="/cart" data-p="cart" class="cart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.3 11.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5 8zM9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span data-en="Cart" data-uz="Savat">Корзина</span><span class="badge" id="badge"></span></a>
 </div>
 <div class="tools">
  <button type="button" class="mus" id="mus" aria-pressed="false" aria-label="Музыка: ${MUSIC.label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="16.5" cy="16" r="2.6" fill="currentColor"/></svg><span data-en="${MUSIC.en}" data-uz="${MUSIC.uz}">${MUSIC.ru}</span></button>
  <div class="lang" role="group" aria-label="Язык"><button type="button" data-l="ru">RU</button><button type="button" data-l="uz">UZ</button><button type="button" data-l="en">EN</button></div>
  <a class="mcart" href="/cart" aria-label="Корзина"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.3 11.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5 8zM9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span class="badge" id="badge2"></span></a>
  <button type="button" class="burger" id="burger" aria-label="Меню" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
 </div>
</nav>`;
const FOOT = `<footer>
 <img src="/assets/logo-word.webp" alt="DONA">
 <span>© 2026 DONA · <span data-en="Samarkand" data-uz="Samarqand">Самарканд</span></span>
 <a href="https://instagram.com/donachocolab">Instagram</a>
 <a href="https://t.me/dona_chocolate">Telegram</a>
 <a href="https://t.me/dona_sales" data-en="Orders" data-uz="Buyurtmalar">Заказы</a>
 <p class="credit"><span data-en="Music" data-uz="Musiqa">Музыка</span>: ${MUSIC.credit}</p>
</footer>`;
document.body.insertAdjacentHTML('afterbegin', '<canvas id="paint" aria-hidden="true"></canvas>' + NAV);
document.body.insertAdjacentHTML('beforeend', FOOT + '<div class="toast" id="toast" role="status" aria-live="polite"></div>');
$$('nav.top .pg a').forEach(a => { if (a.dataset.p === page) a.setAttribute('aria-current', 'page'); });
const nav = $('nav.top'), burger = $('#burger');
burger.onclick = () => { const o = !nav.classList.contains('open'); nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };

/* ---------- languages: Russian is written in the page, English/Uzbek in data attributes ---------- */
let tx = [];
function collect() { $$('[data-en]').forEach(e => { if (e.dataset.ru == null) e.dataset.ru = e.innerHTML; }); tx = $$('[data-en]'); }
function setLang(l) {
 lang = l; collect();
 tx.forEach(e => { const v = e.dataset[l] ?? e.dataset.ru; if (e.innerHTML !== v) e.innerHTML = v; });
 $$('[data-ph-en]').forEach(e => { if (e.dataset.phRu == null) e.dataset.phRu = e.placeholder; e.placeholder = l === 'en' ? e.dataset.phEn : l === 'uz' ? e.dataset.phUz : e.dataset.phRu; });
 document.documentElement.lang = l;
 $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
 try { localStorage.setItem('dona-lang', l); } catch (e) {}
 document.dispatchEvent(new CustomEvent('dona:lang', {detail: l}));
}
$$('.lang button').forEach(b => b.onclick = () => setLang(b.dataset.l));

/* ---------- painted night behind every page: swirling chocolate brush strokes ---------- */
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const paint = $('#paint');
function paintBG() {
 const d = Math.min(1.5, devicePixelRatio || 1), W = Math.round(innerWidth * d), Hh = Math.round(Math.max(innerHeight, 500) * d);
 paint.width = W; paint.height = Hh;
 const ctx = paint.getContext('2d'), r = rng(4242); ctx.fillStyle = '#1e0e06'; ctx.fillRect(0, 0, W, Hh); ctx.lineCap = 'round';
 const V = [[.82, .2, .17], [.16, .72, .2], [.58, .9, .14], [.34, .18, .1]].map(([x, y, R]) => [x * W, y * Hh, R * Math.max(W, Hh)]);
 const browns = ['#1f0d05', '#2d150a', '#3d1d0e', '#552a14', '#6e3a1d', '#8a4d27', '#a5643a'], golds = ['#c98a4b', '#dfa96a', '#f0d3a8', '#fbefdc'];
 const field = (x, y) => { let a = Math.sin(x * .0021 / d + y * .0013 / d) * 1.3 + Math.cos(y * .0027 / d - x * .0009 / d) * 1.1, wt = 0;
  for (const [vx, vy, R] of V) { const dx = x - vx, dy = y - vy, w = Math.exp(-(dx * dx + dy * dy) / (R * R)); if (w > .02) { const sw = Math.atan2(dy, dx) + Math.PI / 2 + .25; a = a * (1 - w) + sw * w; wt = Math.max(wt, w); } } return [a, wt]; };
 const step = 11 * d;
 for (let gy = 0; gy < Hh + step; gy += step) for (let gx = 0; gx < W + step; gx += step) {
  let x = gx + (r() - .5) * step, y = gy + (r() - .5) * step; const [, wt] = field(x, y);
  const gold = r() < wt * .55, col = gold ? golds[Math.floor(r() * golds.length)] : browns[Math.min(browns.length - 1, Math.floor(r() * 4 + wt * 3.2))];
  ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { const [a] = field(x, y); x += Math.cos(a) * 5 * d; y += Math.sin(a) * 5 * d; ctx.lineTo(x, y); }
  ctx.strokeStyle = col; ctx.lineWidth = (2.6 + r() * 1.8) * d; ctx.stroke(); }
 const gr = ctx.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, 'rgba(18,8,3,.42)'); gr.addColorStop(1, 'rgba(18,8,3,.62)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, Hh);
}
const CHOCO = document.documentElement.classList.contains('has-choco');
if (!CHOCO) { paintBG(); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(paintBG, 250); }); }
/* flowing brushstrokes over the painted night (as in the first sketches) */
if (!CHOCO && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
 const LOWP = (navigator.hardwareConcurrency || 4) <= 4 || innerWidth < 700;
 const cv = document.createElement('canvas'); cv.id = 'flow'; cv.setAttribute('aria-hidden', 'true'); paint.after(cv);
 const ctx = cv.getContext('2d'); let W, Hh, d, P = [], VV;
 const V = () => [[.82,.2,.17],[.16,.72,.2],[.58,.9,.14],[.34,.18,.1]].map(([x,y,R]) => [x*W, y*Hh, R*Math.max(W,Hh)]);
 const field = (x,y) => { let a = Math.sin(x*.0021/d + y*.0013/d)*1.3 + Math.cos(y*.0027/d - x*.0009/d)*1.1; for (const [vx,vy,R] of VV) { const dx=x-vx, dy=y-vy, w=Math.exp(-(dx*dx+dy*dy)/(R*R)); if (w>.02) a = a*(1-w) + (Math.atan2(dy,dx)+Math.PI/2+.25)*w } return a };
 const cols = ['#fbefdc','#f0d3a8','#dfa96a','#b06d3a','#7b4422'];
 const spawn = p => { p.x=Math.random()*W; p.y=Math.random()*Hh; p.life=60+Math.random()*120; p.c=cols[Math.floor(Math.random()*cols.length)]; p.w=(1.5+Math.random()*2.2)*d; return p };
 /* drawn at reduced resolution and upscaled by the GPU: same look, a fraction of the pixel work */
 const size = () => { d=LOWP?.5:.6; W=cv.width=Math.round(innerWidth*d); Hh=cv.height=Math.round(innerHeight*d); VV=V(); P=Array.from({length:Math.min(LOWP?140:260,Math.round(innerWidth*innerHeight/(LOWP?9000:5200)))},()=>spawn({})) };
 size(); addEventListener('resize', size);
 let vis = true; document.addEventListener('visibilitychange', () => vis = !document.hidden);
 let lastT = 0, scrolling = 0; addEventListener('scroll', () => { scrolling = performance.now(); }, {passive: true});
 /* 30 fps is plenty for slow strokes; drawing pauses while the page scrolls so scrolling stays smooth */
 (function tick(t){ if (vis && t - lastT > 32 && t - scrolling > 120) { lastT = t; ctx.globalCompositeOperation='destination-out'; ctx.fillStyle='rgba(0,0,0,.075)'; ctx.fillRect(0,0,W,Hh); ctx.globalCompositeOperation='source-over'; ctx.lineCap='round';
  for (const p of P) { const a=field(p.x,p.y), nx=p.x+Math.cos(a)*3.2*d, ny=p.y+Math.sin(a)*3.2*d; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(nx,ny); ctx.strokeStyle=p.c; ctx.globalAlpha=Math.min(1,p.life/40)*.75; ctx.lineWidth=p.w; ctx.stroke(); p.x=nx; p.y=ny; if ((p.life-=2)<0||nx<0||ny<0||nx>W||ny>Hh) spawn(p) } ctx.globalAlpha=1 }
  requestAnimationFrame(tick) })();
}

/* ---------- music: its own piece on each collection page, faded in and out ---------- */
const TRACK = MUSIC.src;
let EL = null, fadeT = 0, waiting = false, unhook = () => {};
/* the track starts loading right away, so it can begin the moment the browser allows sound */
function mkEL() { if (!EL) { EL = new Audio(); EL.preload = 'auto'; EL.loop = true; EL.volume = 0; EL.src = TRACK; EL.load(); } }
let pref0 = '1'; try { pref0 = sessionStorage.getItem('dona-music') || '1'; } catch (e) {}
if (pref0 === '1') mkEL();
const mus = $('#mus');
function fade(v, ms, done) { clearInterval(fadeT); const a = EL.volume, t0 = performance.now(); fadeT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); EL.volume = Math.max(0, Math.min(1, a + (v - a) * k)); if (k >= 1) { clearInterval(fadeT); done && done(); } }, 40); }
function music(on) {
 mus.setAttribute('aria-pressed', on);
 try { sessionStorage.setItem('dona-music', on ? '1' : '0'); } catch (e) {}
 if (on) { mkEL(); EL.play().then(() => { waiting = false; unhook(); fade(.55, 1500); }).catch(() => { waiting = true; }); }
 else { waiting = false; if (EL) fade(0, 600, () => EL.pause()); }
}
mus.onclick = () => { const on = mus.getAttribute('aria-pressed') === 'true'; music(on && waiting ? true : !on); };   /* a tap while sound is still blocked starts it, not stops it */

/* ---------- cart (kept in this browser) ---------- */
const CK = 'dona-cart2';
const cart = {
 get() { try { return JSON.parse(localStorage.getItem(CK) || '[]') || []; } catch (e) { return []; } },
 set(a) { try { localStorage.setItem(CK, JSON.stringify(a)); } catch (e) {} badge(); document.dispatchEvent(new CustomEvent('dona:cart')); },
 add(it) { const a = cart.get(); if (it.type === 'lsm') { const ex = a.find(x => x.type === 'lsm'); if (ex) { ex.qty = Math.min(50, ex.qty + (it.qty || 1)); cart.set(a); return; } } it.id = it.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6); it.qty = it.qty || 1; a.push(it); cart.set(a); },
 remove(id) { cart.set(cart.get().filter(x => x.id !== id)); },
 qty(id, q) { const a = cart.get(), x = a.find(x => x.id === id); if (x) { x.qty = Math.max(1, Math.min(50, q)); cart.set(a); } },
 count() { return cart.get().reduce((s, x) => s + (x.qty || 1), 0); },
 clear() { cart.set([]); }
};
function badge() { const n = cart.count(); ['#badge', '#badge2'].forEach(q => { const b = $(q); if (!b) return; b.textContent = n || ''; b.dataset.n = n; b.classList.add('bump'); setTimeout(() => b.classList.remove('bump'), 250); }); }
badge();
let toastT;
function toast(html) { const t = $('#toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3600); collect(); setLang(lang); }

/* ---------- 3D candy loops rendered from the brand's own models ---------- */
const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
function spins() {
 $$('.spin[data-k]').forEach(el => {
  if (el._v) return; el._v = 1;
  const k = el.dataset.k, s = el.dataset.size === 'l' ? '' : '-s';
  el.innerHTML = `<img src="/media/still-${k}.webp?v=3" alt="" decoding="async">`;
  if (reduce) return;
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none'; v.setAttribute('aria-hidden', 'true');
  if (isSafari) { el.classList.add('mp4'); v.src = `/media/spin-${k}${s}.mp4`; }
  else v.innerHTML = `<source src="/media/spin-${k}${s}.webm" type='video/webm; codecs="vp9"'><source src="/media/spin-${k}${s}.mp4" type="video/mp4">`;
  v.addEventListener('playing', () => el.classList.add('playing'));
  el.prepend(v); el._video = v;
  if (el.dataset.offset) v.addEventListener('loadedmetadata', () => { try { v.currentTime = +el.dataset.offset; } catch (e) {} }, {once: true});
 });
 const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target._video; if (!v) return; if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }), {rootMargin: '200px'});
 $$('.spin[data-k]').forEach(el => io.observe(el));
}

/* ---------- reveal on scroll ---------- */
function reveal() {
 const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .12});
 $$('.rv').forEach(e => io.observe(e));
}

/* pause decorative animation for blocks that are off screen */
const offIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), {rootMargin: '120px'}) : null;
function watchOff() { if (offIO) document.querySelectorAll('.lsset,.vstage').forEach(el => offIO.observe(el)); }
/* soft 3D tilt for the collection cards, driven by the pointer, one rAF per move */
function tilt() {
 if (reduce || !matchMedia('(hover:hover)').matches) return;
 document.querySelectorAll('.lines-sec .line').forEach(c => {
  let raf = 0, x = .5, y = .5;
  const draw = () => { raf = 0; c.style.transform = `perspective(900px) rotateX(${(.5 - y) * 7}deg) rotateY(${(x - .5) * 9}deg) translateY(-3px)`; c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%'); };
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); x = (e.clientX - r.left) / r.width; y = (e.clientY - r.top) / r.height; if (!raf) raf = requestAnimationFrame(draw); });
  c.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); raf = 0; c.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)'; c.style.transform = ''; setTimeout(() => c.style.transition = '', 600); });
 });
}
/* prices, sum (UZS) */
const PRICE = { candy: 25000, magnet: 550000, transport: 400000, lsm: 250000 };
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0' + T('сум', 'so‘m', 'so‘m');
const itemPrice = it => it.type === 'lsm' ? PRICE.lsm : (it.pack === 'transport' ? PRICE.transport : PRICE.magnet);
/* home: the two collections as a soft 3D carousel — swipe, drag, arrows, dots; springs back like a flexible ribbon */
function carousel() {
 const wrap = document.querySelector('.lines-sec .lines'); if (!wrap) return;
 const cards = [...wrap.querySelectorAll('.line')]; if (cards.length < 2) return;
 wrap.classList.add('car');
 const nav = document.createElement('div'); nav.className = 'car-nav';
 nav.innerHTML = `<button type="button" class="car-a" data-d="-1" aria-label="${T('Предыдущая коллекция','Previous collection','Oldingi to‘plam')}">‹</button>` + cards.map((c, i) => `<button type="button" class="car-dot" data-i="${i}" aria-label="${c.querySelector('h3').textContent}"></button>`).join('') + `<button type="button" class="car-a" data-d="1" aria-label="${T('Следующая коллекция','Next collection','Keyingi to‘plam')}">›</button>`;
 wrap.after(nav);
 let cur = 0, drag = 0, x0 = 0, dx = 0, moved = false, timer = 0;
 const n = cards.length, W = () => wrap.clientWidth;
 const place = (live) => {
  cards.forEach((c, i) => {
   let o = i - cur; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
   const p = o + (live ? dx / (W() * .55) : 0), a = Math.abs(p);
   c.style.transition = live ? 'none' : '';
   c.style.transform = `translateX(${p * 108}%) translateZ(${-a * 120}px) rotateY(${-p * 24}deg) scale(${1 - Math.min(a, 1) * .2})`;
   c.style.opacity = String(1 - Math.min(a, 1) * .35);
   c.style.zIndex = String(10 - Math.round(a * 5));
   c.classList.toggle('on', o === 0 && !live);
   c.setAttribute('aria-hidden', o !== 0); c.tabIndex = o === 0 ? 0 : -1;
  });
  nav.querySelectorAll('.car-dot').forEach((d, i) => d.setAttribute('aria-current', i === cur));
 };
 const emerge = () => { if (window.DONA_CHOCO && seen) window.DONA_CHOCO.emerge(cards[cur].querySelectorAll('.lp'), cards.filter((c, i) => i !== cur).flatMap(c => [...c.querySelectorAll('.lp')])); };
 let seen = false;
 if (window.DONA_CHOCO) cards[cur].querySelectorAll('.lp').forEach(el => el.classList.add('sunk'));
 const go = i => { const was = cur; cur = (i + n) % n; dx = 0; place(false); if (cur !== was) emerge(); };
 const auto = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => go(cur + 1), 7500); };
 nav.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.dataset.d ? go(cur + +b.dataset.d) : go(+b.dataset.i); auto(); });
 wrap.addEventListener('pointerdown', e => { drag = 1; moved = false; x0 = e.clientX; dx = 0; clearInterval(timer); });
 addEventListener('pointermove', e => { if (!drag) return; dx = e.clientX - x0; if (Math.abs(dx) > 6) moved = true; if (moved) place(true); }, { passive: true });
 addEventListener('pointerup', () => { if (!drag) return; drag = 0; if (Math.abs(dx) > W() * .12) go(cur + (dx < 0 ? 1 : -1)); else go(cur); auto(); });
 /* a tap on the side card brings it forward instead of opening it; a drag never opens a link */
 cards.forEach((c, i) => c.addEventListener('click', e => { if (moved || i !== cur) { e.preventDefault(); if (!moved) { go(i); auto(); } } }));
 wrap.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { go(cur + 1); auto(); } if (e.key === 'ArrowLeft') { go(cur - 1); auto(); } });
 wrap.addEventListener('mouseenter', () => clearInterval(timer)); wrap.addEventListener('mouseleave', auto);
 place(false); auto();
 /* the candies of the front collection rise out of the chocolate the first time the section comes into view */
 if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting && !seen) { seen = true; emerge(); io.disconnect(); } }, { threshold: .35 }); io.observe(wrap); }
}
window.DONA = { PRICE, fmt, itemPrice,$, $$, T, HE, BOXC, cart, toast, reduce, spins, get lang() { return lang; }, setLang, collect};
document.addEventListener('DOMContentLoaded', () => {
 spins(); reveal(); collect(); setLang(lang); watchOff(); carousel();
 if (document.querySelector('.lines-sec') && !reduce) { document.body.classList.add('home-in'); document.querySelectorAll('.lines-sec .rv').forEach(el => el.classList.add('in')); }
 /* music starts by itself; if the browser blocks sound until the first touch, it starts on the first touch, click, key or scroll */
 let pref = '1'; try { pref = sessionStorage.getItem('dona-music') || '1'; } catch (e) {}
 if (pref === '1') {
  /* browsers allow sound only after the first tap, click or key; keep trying on every such gesture until it plays */
  const evs = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown', 'wheel', 'scroll'];
  const go = e => { if (e && e.target && e.target.closest && e.target.closest('#mus')) return; if (waiting && mus.getAttribute('aria-pressed') === 'true') music(true); };
  unhook = () => evs.forEach(v => removeEventListener(v, go, true));
  evs.forEach(v => addEventListener(v, go, {capture: true, passive: true}));
  music(true);
 }
});
})();
