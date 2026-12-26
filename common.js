'use strict';
/* Куда ведёт кнопка покупки: Telegram-бот с оплатой. Меняется здесь, в одном месте. */
const BUY = 'https://t.me/montivod_bot?start=dl-6b2fa0680002';

document.querySelectorAll('[data-buy]').forEach((a) => { a.href = BUY; a.target = '_blank'; a.rel = 'noopener'; });

/* Ролики играют без звука, пока видны на экране */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new IntersectionObserver((list) => {
  for (const e of list) {
    const v = e.target;
    if (e.isIntersecting && !calm && v.dataset.hold !== '1') v.play().catch(() => {});
    else v.pause();
  }
}, { threshold: 0.35 });
document.querySelectorAll('video[data-auto]').forEach((v) => { v.muted = true; seen.observe(v); });

/* Кнопка звука: включает звук у ролика из своего блока */
document.querySelectorAll('[data-snd]').forEach((b) => {
  const label = b.querySelector('span');
  b.addEventListener('click', () => {
    const box = b.closest('[data-stage]');
    const v = box && (box.querySelector('video.on') || box.querySelector('video'));
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted) v.play().catch(() => {});
    b.setAttribute('aria-pressed', String(!v.muted));
    if (label) label.textContent = v.muted ? (b.dataset.off || 'Включить звук') : (b.dataset.on || 'Выключить звук');
  });
});

/* Цифры точками, сетка 5×7 */
const G = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '/': ['001', '001', '010', '010', '010', '100', '100'],
  ' ': ['00', '00', '00', '00', '00', '00', '00'],
};
function dots(text) {
  let x = 0; let c = '';
  for (const ch of String(text)) {
    const g = G[ch]; if (!g) continue;
    g.forEach((row, r) => [...row].forEach((bit, k) => { if (bit === '1') c += `<circle cx="${x + k + 0.5}" cy="${r + 0.5}" r=".42"/>`; }));
    x += g[0].length + 1;
  }
  return `<svg class="dots" viewBox="0 0 ${Math.max(x - 1, 1)} 7" aria-hidden="true">${c}</svg>`;
}
document.querySelectorAll('[data-dots]').forEach((el) => { el.innerHTML = dots(el.dataset.dots) + `<span class="sr">${el.dataset.dots}</span>`; });
window.monti = { dots };
