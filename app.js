(() => {
const NS = 'http://www.w3.org/2000/svg';
const rnd = (a, b) => a + Math.random() * (b - a);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- dry-brush filter (shared) ---------- */
const defs = document.createElementNS(NS, 'svg');
defs.setAttribute('width', 0); defs.setAttribute('height', 0);
defs.style.position = 'absolute';
defs.innerHTML = `<defs>
 <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.008 0.09" numOctaves="2" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G"/>
 </filter></defs>`;
document.body.prepend(defs);

/* ---------- hero: black ink on the left, painted in with a brush edge ---------- */
const hero = document.getElementById('heroBrush');
function paintHero() {
  const w = hero.clientWidth, h = hero.clientHeight;
  hero.setAttribute('viewBox', `0 0 ${w} ${h}`);
  hero.innerHTML = '';
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('filter', 'url(#rough)');
  g.setAttribute('fill', '#0a0a0a');
  // measure the real text so the ink always sits behind every word
  let right = 0;
  document.querySelectorAll('.hero-text .eyebrow, .hero-text .line span, .hero-text .sub, .hero-text .btn').forEach(el => {
    const r = document.createRange(); r.selectNodeContents(el);
    right = Math.max(right, [...r.getClientRects()].reduce((m, q) => Math.max(m, q.right), 0));
  });
  const edge = Math.min(w * 0.97, (right + w * (w < 760 ? 0.08 : 0.04)) / 0.75);
  const base = document.createElementNS(NS, 'rect');
  base.setAttribute('x', -80); base.setAttribute('y', -80); base.setAttribute('width', edge * 0.75 + 80); base.setAttribute('height', h + 160);
  g.appendChild(base);
  // diagonal bias: streaks reach further at the top, like the hoodie
  const n = Math.round(h / 7);
  const streaks = [];
  for (let i = 0; i < n + 8; i++) {
    const y = (i / n) * h;
    const lean = Math.max(0, 1 - y / h) * w * 0.12;
    const len = edge * 0.75 + lean * (w < 760 ? .3 : 1) + rnd(-w * 0.01, w * (w < 760 ? .04 : .13)) * (Math.random() < .2 ? 1.7 : 1);
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', -80); r.setAttribute('y', y);
    r.setAttribute('height', rnd(10, 20)); r.setAttribute('width', Math.max(len, edge * .72) + 80);
    r.style.transformOrigin = '0 0';
    streaks.push(r); g.appendChild(r);
  }
  hero.appendChild(g);
  if (reduce) return;
  base.style.transformOrigin = '0 0';
  [base, ...streaks].forEach((r, i) => {
    r.style.transform = 'scaleX(0)';
    r.style.transition = `transform 1.4s cubic-bezier(.2,.8,.2,1) ${(i / n) * 0.9 + 0.1}s`;
    requestAnimationFrame(() => requestAnimationFrame(() => (r.style.transform = 'scaleX(1)')));
  });
  // breathe: streaks drift in and out
  setTimeout(() => {
    streaks.forEach(r => { r.style.transition = 'transform 3s ease-in-out'; });
    setInterval(() => {
      streaks.forEach(r => { if (Math.random() < .3) r.style.transform = `scaleX(${rnd(.88, 1.06)})`; });
    }, 1800);
  }, 3500);
}
paintHero();
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { paintHero(); edges(); }, 250); });

/* ---------- section edges: paint dripping down from the section above ---------- */
function edges() {
  document.querySelectorAll('.edge').forEach(svg => {
    const w = svg.parentElement.clientWidth, h = 110;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML = '';
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('filter', 'url(#rough)');
    // edge sits above the section and uses the section's colour; it is shaped as vertical brush strokes
    const base = document.createElementNS(NS, 'rect');
    base.setAttribute('y', h * .6); base.setAttribute('width', w); base.setAttribute('height', h);
    g.appendChild(base);
    const n = Math.round(w / 11);
    for (let i = 0; i < n; i++) {
      const r = document.createElementNS(NS, 'rect');
      const top = rnd(0, h * .55);
      r.setAttribute('x', (i / n) * w); r.setAttribute('width', rnd(4, 14));
      r.setAttribute('y', top); r.setAttribute('height', h - top);
      g.appendChild(r);
    }
    svg.appendChild(g);
  });
}
edges();

/* ---------- cursor paint trail ---------- */
const cv = document.getElementById('trail'), cx = cv.getContext('2d');
const touch = matchMedia('(hover: none), (max-width: 860px)').matches;
let dabs = [], px = null, py = null;
const fit = () => { cv.width = innerWidth; cv.height = innerHeight; };
fit(); addEventListener('resize', fit);
addEventListener('pointermove', e => {
  if (touch) return;
  if (px !== null) {
    const d = Math.hypot(e.clientX - px, e.clientY - py), steps = Math.max(1, d / 6 | 0);
    const ang = Math.atan2(e.clientY - py, e.clientX - px);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      // bristles: several thin parallel marks across the stroke
      for (let b = -2; b <= 2; b++) {
        dabs.push({ x: px + (e.clientX - px) * t - Math.sin(ang) * b * 4, y: py + (e.clientY - py) * t + Math.cos(ang) * b * 4,
          r: rnd(1, 3), a: rnd(.5, .95), ang });
      }
    }
  }
  px = e.clientX; py = e.clientY;
});
(function loop() {
  if (touch) return;
  cx.clearRect(0, 0, cv.width, cv.height);
  cx.fillStyle = '#fff';
  dabs = dabs.filter(d => (d.a -= 0.018) > 0);
  for (const d of dabs) { cx.globalAlpha = d.a; cx.fillRect(d.x, d.y, d.r * 5, d.r); }
  requestAnimationFrame(loop);
})();

/* ---------- reveal on scroll, progress, counters ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
  e.target.querySelectorAll('[data-count]').forEach(count);
}), { threshold: .15 });
document.querySelectorAll('.reveal:not(.hero .reveal)').forEach(el => io.observe(el));
function count(el) {
  const to = +el.dataset.count; let t0;
  const step = t => { t0 ??= t; const p = Math.min((t - t0) / 1200, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const prog = document.getElementById('progress');
addEventListener('scroll', () => { prog.style.width = scrollY / (document.documentElement.scrollHeight - innerHeight) * 100 + '%'; }, { passive: true });

/* ---------- 3D tilt on preview cards, parallax numbers ---------- */
document.querySelectorAll('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => {
    if (touch) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) scale(1.02)`;
  });
  el.addEventListener('pointerleave', () => (el.style.transform = ''));
});
addEventListener('scroll', () => {
  document.querySelectorAll('.num').forEach(n => {
    const r = n.parentElement.getBoundingClientRect();
    n.style.transform = `translateY(${(r.top - innerHeight / 2) * -.12}px)`;
  });
}, { passive: true });

/* ---------- live preview modal ---------- */
const modal = document.getElementById('modal'), frame = document.getElementById('modalFrame');
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => {
  const a = b.closest('.entry');
  frame.src = a.dataset.live;
  document.getElementById('modalTitle').textContent = a.querySelector('h3').textContent;
  document.getElementById('modalLink').href = a.dataset.live;
  modal.hidden = false;
}));
const close = () => { modal.hidden = true; frame.src = 'about:blank'; };
document.getElementById('modalClose').onclick = close;
modal.addEventListener('click', e => { if (e.target === modal) close(); });
addEventListener('keydown', e => e.key === 'Escape' && close());
})();
