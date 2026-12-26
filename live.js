/* Живой первый экран: глубина от курсора и прокрутки, шар на орбите, поле точек со словом.
   Двигаем только transform и opacity, цикл стоит, пока первый экран не виден. */
(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const manual = window.__clock != null; // запись экрана шагает часы сама
  const now = () => (window.__clock != null ? window.__clock : performance.now());
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, u) => a + (b - a) * u;
  const tasks = [];

  /* ---------- глубина: слои с data-d едут за курсором, при прокрутке расходятся (data-s: вверх плюс, вниз минус) */
  const layers = [...document.querySelectorAll('[data-d]')].map((el) => ({ el, d: +el.dataset.d, s: el.dataset.s != null ? +el.dataset.s : +el.dataset.d }));
  let mx = 0, my = 0, sx = 0, sy = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }
  }, { passive: true });
  if (layers.length && !calm) tasks.push(() => {
    sx += (mx - sx) * 0.07; sy += (my - sy) * 0.07;
    const sc = scrollY;
    for (const l of layers) {
      l.el.style.setProperty('--px', (-sx * 28 * l.d).toFixed(1) + 'px');
      l.el.style.setProperty('--py', (-sy * 28 * l.d - sc * 0.11 * l.s).toFixed(1) + 'px');
    }
  });

  /* ---------- шар на орбите: кольцо в CSS, шар считаем сами, чтобы он уходил за текст и возвращался */
  const orbits = [...document.querySelectorAll('.orb')].map((ring) => ({ ring, b: ring.nextElementSibling }));
  function readOrbits() {
    for (const o of orbits) {
      const cs = getComputedStyle(o.ring);
      o.rx = parseFloat(cs.getPropertyValue('--rx')); o.ry = parseFloat(cs.getPropertyValue('--ry'));
      o.tilt = parseFloat(cs.getPropertyValue('--tilt')) * Math.PI / 180;
      o.T = parseFloat(cs.getPropertyValue('--T') || '14') * 1000;
    }
  }
  readOrbits();
  function orbit(t) {
    for (const o of orbits) {
      const th = (t / o.T) * Math.PI * 2 + 0.9, x = o.rx * Math.cos(th), y = o.ry * Math.sin(th);
      const X = x * Math.cos(o.tilt) - y * Math.sin(o.tilt), Y = x * Math.sin(o.tilt) + y * Math.cos(o.tilt);
      const k = (Math.sin(th) + 1) / 2; // 1 ближе к нам, 0 дальняя сторона
      o.b.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${(0.6 + 0.55 * k).toFixed(3)})`;
      o.b.style.opacity = (0.4 + 0.6 * k).toFixed(2);
    }
  }
  if (orbits.length) { if (calm) orbit(2500); else tasks.push(orbit); }

  /* ---------- вещи: по касанию или клику пружинят */
  document.querySelectorAll('.ob').forEach((o) => o.addEventListener('pointerdown', () => {
    o.classList.remove('hit'); void o.offsetWidth; o.classList.add('hit');
  }));

  /* ---------- поле точек: шар прыгает по буквам и зажигает слово */
  const cv = document.getElementById('field');
  let relayout = () => {};
  if (cv) {
    const ctx = cv.getContext('2d'), slot = document.querySelector('.slot'), ballEl = document.getElementById('hop');
    const GL = {
      'С': ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
      'М': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
      'О': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
      'Н': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
      'Т': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
      'И': ['#...#', '#...#', '#..##', '#.#.#', '##..#', '#...#', '#...#'],
      'Р': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
      'У': ['#...#', '#...#', '#...#', '.####', '....#', '#...#', '.###.'],
      'Й': ['.#.#.', '..#..', '#...#', '#...#', '#..##', '#.#.#', '##..#', '#...#', '#...#'], // две строки сверху под кратку
    };
    const WORD = 'СМОНТИРУЙ', N = WORD.length;
    const T = 8400, A0 = 800, HOP = 390, OUT = 6500; // цикл, первое приземление, шаг прыжка, начало угасания
    let W = 0, H = 0, dpr = 1, p = 8, wl = 0, wt = 0, rb = 20, dots = [], lands = [], tops = [], base = null;
    let ptr = null; const taps = [];

    relayout = function () {
      const hr = hero.getBoundingClientRect(), sr = slot.getBoundingClientRect();
      W = hr.width; H = hr.height; dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const cx = sr.left - hr.left + sr.width / 2, cy = sr.top - hr.top + sr.height / 2;
      p = Math.min(sr.width / 57, 10.5);
      wl = cx - 26 * p; wt = cy - 1.5 * p; // слово чуть ниже середины: над ним место для прыжка
      rb = ballEl.offsetWidth / 2;
      const RX = Math.max(sr.width * 0.66, 250), RY = Math.max(sr.height * 0.78, 200);
      const map = new Map(); dots = [];
      const c0 = -Math.ceil(wl / p) - 1, c1 = Math.ceil((W - wl) / p) + 1, r0 = -Math.ceil(wt / p) - 1, r1 = Math.ceil((H - wt) / p) + 1;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const x = wl + c * p, y = wt + r * p, dx = (x - cx) / RX, dy = (y - cy) / RY, f = 1 - Math.sqrt(dx * dx + dy * dy);
        if (f <= 0) continue;
        const d = { x, y, a: 0.045 + 0.2 * f * f, w: -1, h: ((c * 73856093) ^ (r * 19349663)) & 1023 };
        dots.push(d); map.set(c + ',' + r, d);
      }
      lands = []; tops = [];
      for (let i = 0; i < N; i++) {
        const g = GL[WORD[i]], off = g.length - 7;
        for (let r = 0; r < g.length; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '#') {
          const key = (i * 6 + c) + ',' + (r - off); let d = map.get(key);
          if (!d) { d = { x: wl + (i * 6 + c) * p, y: wt + (r - off) * p, a: 0.05, w: -1, h: (i * 97 + r * 31 + c * 7) & 1023 }; dots.push(d); map.set(key, d); }
          d.w = i;
        }
        const top = wt - off * p;
        tops.push({ x: wl + (i * 6 + 2) * p, y: top });
        lands.push({ x: wl + (i * 6 + 2) * p, y: top - p * 0.55 - rb });
      }
      base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height;
      const b = base.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0); b.fillStyle = '#fff';
      for (const d of dots) { b.globalAlpha = d.w >= 0 ? d.a + 0.13 : d.a; b.beginPath(); b.arc(d.x, d.y, p * 0.16, 0, 6.2832); b.fill(); }
      if (calm) draw(5200);
    };

    function ballAt(tt) {
      const hopH = p * 5.2;
      if (tt < A0) { // вход слева сверху
        const u = tt / A0, sx0 = lands[0].x - p * 9, sy0 = lands[0].y - p * 11;
        return { x: lerp(sx0, lands[0].x, u), y: sy0 + (lands[0].y - sy0) * u * u, sq: 0, o: clamp(u * 3) };
      }
      const k = Math.floor((tt - A0) / HOP), u = ((tt - A0) % HOP) / HOP, ms = (tt - A0) % HOP;
      const sq = ms < 120 ? Math.sin(Math.PI * ms / 120) : 0;
      if (k < N - 1) return { x: lerp(lands[k].x, lands[k + 1].x, u), y: lerp(lands[k].y, lands[k + 1].y, u) - hopH * 4 * u * (1 - u), sq, o: 1 };
      const v = (tt - A0 - (N - 1) * HOP) / 950; // последний большой отскок вправо за край
      if (v > 1) return null;
      const l = lands[N - 1];
      return { x: lerp(l.x, l.x + p * 13 + rb * 2, v), y: l.y - p * 12 * 4 * v * (1 - v) + v * v * p * 9, sq: v * 950 < 120 ? Math.sin(Math.PI * v * 950 / 120) : 0, o: clamp((1 - v) * 4) };
    }

    function dot(x, y, r, a, col) { ctx.globalAlpha = a > 1 ? 1 : a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }

    function draw(t) {
      const tt = t % T, PINK = '#ff62ab';
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const L = [], pop = [], waves = [];
      for (let i = 0; i < N; i++) {
        const a = A0 + i * HOP;
        L.push(calm ? 1 : clamp((tt - a) / 150) * (1 - clamp((tt - OUT - i * 70) / 320)));
        pop.push(!calm && tt > a ? Math.exp(-(tt - a) / 140) : 0);
        if (!calm && tt > a && tt - a < 800) waves.push({ x: tops[i].x, y: tops[i].y + 3 * p, R: (tt - a) * 0.21, k: 1 - (tt - a) / 800 });
      }
      for (let i = taps.length - 1; i >= 0; i--) { const age = t - taps[i].t; if (age > 900 || age < 0) taps.splice(i, 1); else waves.push({ x: taps[i].x, y: taps[i].y, R: age * 0.24, k: 1 - age / 900 }); }
      const b = calm ? null : ballAt(tt);
      const lr = rb * 3.1, pr = 86, band = p * 1.7;
      for (const d of dots) {
        let white = 0, pink = 0, grow = 0;
        if (d.w >= 0) {
          const l = L[d.w];
          if (l > 0) {
            const sh = 0.86 + 0.14 * Math.sin(t / 260 + d.h);
            const r = p * (0.33 + 0.24 * pop[d.w]) * (0.6 + 0.4 * l);
            dot(d.x, d.y, r * 2.5, 0.13 * l, PINK);
            dot(d.x, d.y, r, l * sh, pop[d.w] > 0.35 ? '#ffd3e7' : PINK);
            continue;
          }
        }
        for (const w of waves) { const ds = Math.abs(Math.hypot(d.x - w.x, d.y - w.y) - w.R); if (ds < band) { const f = (1 - ds / band) * w.k; white += 0.5 * f; grow += 0.5 * f; } }
        if (b) { const ds = Math.hypot(d.x - b.x, d.y - b.y); if (ds < lr) { const f = 1 - ds / lr; pink += 0.75 * f * f * b.o; grow += 0.35 * f; } }
        if (ptr) { const ds = Math.hypot(d.x - ptr.x, d.y - ptr.y); if (ds < pr) { const f = 1 - ds / pr; pink += 0.6 * f * f; white += 0.25 * f; grow += 0.7 * f; } }
        if (pink > 0.02) dot(d.x, d.y, p * (0.17 + 0.16 * grow), pink, PINK);
        if (white > 0.02) dot(d.x, d.y, p * (0.16 + 0.14 * grow), white, '#fff');
      }
      ctx.globalAlpha = 1;
      if (b) {
        ballEl.style.opacity = b.o.toFixed(2);
        ballEl.style.transform = `translate3d(${(b.x - rb).toFixed(1)}px,${(b.y - rb).toFixed(1)}px,0) scale(${(1 + 0.13 * b.sq).toFixed(3)},${(1 - 0.17 * b.sq).toFixed(3)})`;
      } else ballEl.style.opacity = 0;
    }

    hero.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; }, { passive: true });
    hero.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); taps.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: now() }); }, { passive: true });
    for (const ev of ['pointerleave', 'pointercancel', 'pointerup']) hero.addEventListener(ev, (e) => { if (ev !== 'pointerup' || e.pointerType !== 'mouse') ptr = null; }, { passive: true });
    relayout();
    if (!calm) tasks.push(draw);
  }

  /* ---------- общий цикл */
  let seen = true, raf = 0;
  function tick() {
    const t = now();
    for (const f of tasks) f(t);
    raf = (!manual && seen && tasks.length) ? requestAnimationFrame(tick) : 0;
  }
  window.__tick = tick;
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen && !raf && !manual) raf = requestAnimationFrame(tick); }).observe(hero);
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { readOrbits(); relayout(); }, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => relayout());
  addEventListener('load', () => relayout());
  if (!manual) raf = requestAnimationFrame(tick);
})();
