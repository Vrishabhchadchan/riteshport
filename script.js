const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Mobile menu
const btn = $('.menu-btn'), links = $('.links');
btn.addEventListener('click', () => btn.setAttribute('aria-expanded', links.classList.toggle('open')));
$$('.links a').forEach(a => a.addEventListener('click', () => { links.classList.remove('open'); btn.setAttribute('aria-expanded', false); }));

// Scroll: progress bar, sticky nav, process fill
const bar = $('.progress'), nav = $('.nav'), steps = $('.steps');
const lis = steps ? $$('li', steps) : [];
let ticking = false;
function requestUpdate() {
  // at most one update per screen frame
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { ticking = false; onScroll(); });
}
function onScroll() {
  const h = document.documentElement;
  bar.style.transform = `scaleX(${h.scrollTop / (h.scrollHeight - h.clientHeight || 1)})`;
  nav.classList.toggle('stuck', h.scrollTop > 20);
  if (steps) {
    const r = steps.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height + vh * 0.2)));
    steps.style.setProperty('--p', p.toFixed(3));
    lis.forEach((li, i) => li.classList.toggle('on', p >= i / (lis.length - 1) - 0.001 && p > 0));
  }
}
addEventListener('scroll', requestUpdate, { passive: true });
onScroll();

// Active nav link
const secs = $$('main section[id]');
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) $$('.links a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
secs.forEach(s => spy.observe(s));

// Reveal on scroll (staggered inside grids)
const groups = '.bento,.crew,.gear,.brands,.trio,.steps,.hero-stats';
$$(groups).forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--d', i * 0.08 + 's')));
const rvTargets = $$('.sec-head,.logo-card,.prog,.count,.flow,.wk,.card,.crew-item,.gear-item,.brand-tile,.profile,.site-card,.main-cam,.steps li,.trio div,.footer .wrap > *');
rvTargets.forEach(t => t.classList.add('rv'));
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.12 });
rvTargets.forEach(t => io.observe(t));

// Count-up numbers
const co = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  co.unobserve(e.target);
  const el = e.target, n = +el.dataset.count, suf = el.dataset.suffix || '';
  if (reduce) return;
  const t0 = performance.now();
  (function tick(t) {
    const k = Math.min(1, (t - t0) / 1200);
    el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))) + suf;
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}), { threshold: 0.6 });
$$('[data-count]').forEach(el => co.observe(el));

// Card spotlight
addEventListener('pointermove', e => {
  const s = e.target.closest && e.target.closest('.spot');
  if (s) { const r = s.getBoundingClientRect(); s.style.setProperty('--mx', e.clientX - r.left + 'px'); s.style.setProperty('--my', e.clientY - r.top + 'px'); }
}, { passive: true });

$('#yr').textContent = new Date().getFullYear();

// Brand videos: click a logo to see only that brand's videos
const VIDEOS = {
  'gurukul': { name: 'Vishwashanti Gurukul', files: ['gurukul1.mp4', 'gurukul2.mp4'] },
  'oats-crush': { name: 'Oats Crush', files: ['oatscrush1.mp4', 'oatscrush2.mp4'] },
  'finearkiton': { name: 'Finearkiton', files: ['finearticon1.mp4', 'finearticon2.mp4'] },
  'kubota': { name: 'Kubota', files: ['kubota1.mp4', 'kubota2.mp4'] },
  'dada-kunjeer': { name: 'Dada Kunjeer', files: ['kunjeer1.mp4', 'kunjeer2.mp4'] }
};
const player = $('.player'), list = $('.player-list'), tabs = $('.player-tabs');

function showBrand(key) {
  const { name, files } = VIDEOS[key];
  $$('video', list).forEach(v => v.pause());
  $('#player-title').textContent = name;
  $$('button', tabs).forEach(b => b.setAttribute('aria-pressed', b.dataset.key === key));
  list.replaceChildren(...files.map((file, i) => {
    const item = document.createElement('div');
    item.innerHTML = `<p>${name} · Video ${i + 1} of ${files.length}</p><video src="${file}" controls playsinline preload="metadata"></video>`;
    return item;
  }));
  list.scrollTop = 0;
  $('video', list).play().catch(() => {});
}

Object.entries(VIDEOS).forEach(([key, { name }]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.dataset.key = key;
  b.addEventListener('click', () => showBrand(key));
  tabs.append(b);
});
$$('[data-brand]').forEach(t => t.addEventListener('click', () => { player.showModal(); showBrand(t.dataset.brand); }));

// only one video plays at a time ("play" does not bubble, so listen in the capture phase)
list.addEventListener('play', e => $$('video', list).forEach(v => { if (v !== e.target) v.pause(); }), true);
$('.player-close').addEventListener('click', () => player.close());
player.addEventListener('click', e => { if (e.target === player) player.close(); });
player.addEventListener('close', () => { $$('video', list).forEach(v => v.pause()); list.replaceChildren(); });

// Programme tree: open / close branches
const toggles = $$('[data-toggle]'), all = $('[data-all]');
function setBranch(t, open) {
  t.closest('.branch').classList.toggle('closed', !open);
  t.setAttribute('aria-expanded', open);
}
toggles.forEach(t => t.addEventListener('click', () => {
  setBranch(t, t.getAttribute('aria-expanded') !== 'true');
  all.setAttribute('aria-expanded', toggles.some(x => x.getAttribute('aria-expanded') === 'true'));
}));
all.addEventListener('click', () => {
  const open = all.getAttribute('aria-expanded') !== 'true';
  toggles.forEach(t => setBranch(t, open));
  all.setAttribute('aria-expanded', open);
});
