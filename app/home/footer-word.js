// Connected Systems · lab · the footer's big wordmark, drawn in dots on a 2D canvas.
// Three behaviours (mode): 1 · dots give way to the cursor and spring back
//                          2 · wave: the letters near the cursor rise and a ripple runs along the word
//                          3 · loop: dots near the cursor each trace a small ∞, the mark's own path
// Desktop answers the pointer; on touch screens a virtual cursor crosses the word by itself,
// every `every` seconds (0 = it wanders through it without a rest).
// Module → FooterWord.init(el, () => mode) returns a stop() function. Ported from public/hero-lab/footer-word.js.
//
// ---- DOT SIZE: the two numbers to change ----
// FooterWord.SIZE.step   distance between dots, in CSS px (desktop / phone). Smaller = more, finer dots.
// FooterWord.SIZE.dot    dot radius as a share of that distance (0.5 = dots touch). Smaller = more space between dots.
// FooterWord.SIZE.alpha  opacity of the dots at rest (0–1). Dots the cursor touches rise to full opacity.
// Change them here, or live: FooterWord.set({ step: [6, 4], dot: 0.4, alpha: 0.8 })
import { sharp } from '../touch';
export const FooterWord = {
  SIZE: { step: [3, 3], dot: 0.4, alpha: 1 }, // 3px apart, dots 0.4 of that (was 0.6, where they overlapped), full opacity
  set(o) { Object.assign(this.SIZE, o); this._rebuild && this._rebuild(); },
  init(el, getMode, { every = 0 } = {}) {
    const SIZE = this.SIZE;
    const cv = document.createElement('canvas'); cv.className = 'ft-word-cv'; cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv); el.classList.add('is-dots');
    const ctx = cv.getContext('2d');
    const touch = !matchMedia('(hover: hover) and (pointer: fine)').matches;
    let W = 0, H = 0, dpr = 1, P = [], step = 5, visible = false, t0 = performance.now();
    const ptr = { x: -999, y: -999, on: 0, tx: -999, ty: -999 };
    const INDIGO = [21, 30, 137], TINT = [205, 208, 239], SIGNAL = [86, 207, 242];

    function build() {
      const r = el.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height);
      dpr = sharp(); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      const cs = getComputedStyle(el), off = document.createElement('canvas'); off.width = W; off.height = H;
      const o = off.getContext('2d', { willReadFrequently: true });
      o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; o.letterSpacing = cs.letterSpacing; o.textAlign = 'center'; o.textBaseline = 'alphabetic';
      // one line, centred, on the same baseline as the other sites' word (.05em above the bottom edge)
      const fs = parseFloat(cs.fontSize);
      o.fillText(el.dataset.text, W / 2, H - fs * 0.05);
      const px = o.getImageData(0, 0, W, H).data;
      step = W < 700 ? SIZE.step[1] : SIZE.step[0]; P = [];
      for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) {
        if (px[((y | 0) * W + (x | 0)) * 4 + 3] < 128) continue;
        P.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, h: 0, r: Math.random() });
      }
    }
    const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;

    function draw(now) {
      const mode = +getMode(), t = (now - t0) / 1000;
      if (touch && every) { // one pass from left to right in 3s at most, then a rest
        const k = (t % every) / Math.min(3, every * 0.8); ptr.on = k < 1 ? 1 : 0;
        if (k < 1) { ptr.tx = W * (-0.05 + 1.1 * k); ptr.ty = H * (0.55 + 0.25 * Math.sin(k * 9)); if (k < 0.02) { ptr.x = ptr.tx; ptr.y = ptr.ty; } }
      } else if (touch) { // a cursor that wanders through the word by itself
        ptr.tx = W * (0.5 + 0.44 * Math.sin(t * 0.42)); ptr.ty = H * (0.55 + 0.3 * Math.sin(t * 1.1 + 1)); ptr.on = 1;
      }
      ptr.x += (ptr.tx - ptr.x) * 0.18; ptr.y += (ptr.ty - ptr.y) * 0.18;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
      const R = Math.max(70, Math.min(150, W * 0.09)) * (mode === 2 ? 1.1 : 1);
      for (const p of P) {
        const dx = p.hx - ptr.x, dy = p.hy - ptr.y, d = Math.hypot(dx, dy);
        const k = ptr.on * Math.max(0, 1 - d / R);
        p.h += (k - p.h) * 0.12; // heat: how lit this dot is, eased
        if (mode === 1) { // give way, then spring home
          if (k > 0) { const f = k * k * 1.4; p.vx += (dx / (d || 1)) * f; p.vy += (dy / (d || 1)) * f; }
          p.vx += (p.hx - p.x) * 0.09; p.vy += (p.hy - p.y) * 0.09; p.vx *= 0.82; p.vy *= 0.82; p.x += p.vx; p.y += p.vy;
          const s = step * (SIZE.dot + p.h * 0.25);
          ctx.globalAlpha = SIZE.alpha + (1 - SIZE.alpha) * Math.min(1, p.h * 1.6);
          ctx.fillStyle = p.h > 0.02 ? mix(TINT, INDIGO, Math.min(1, p.h * 1.6)) : 'rgb(205,208,239)';
          ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, 6.283); ctx.fill();
        } else if (mode === 2) { // wave: a swell under the cursor, ripples running out along the word
          const sig = R * 0.9, ax = Math.abs(dx);
          const swell = ptr.on * Math.exp(-((ax / sig) ** 2)) * Math.max(0, 1 - Math.abs(dy) / (H * 1.4));
          const ripple = ptr.on * Math.sin(ax * 0.045 - t * 6) * Math.exp(-ax / (R * 3)) * 0.35;
          const ty = p.hy - (swell * 0.55 + ripple * 0.25) * H * 0.35;
          p.y += (ty - p.y) * 0.2; p.x = p.hx;
          const lit = Math.min(1, swell * 1.3 + Math.max(0, ripple) * 0.8);
          ctx.fillStyle = lit > 0.02 ? mix(TINT, INDIGO, lit) : 'rgb(205,208,239)';
          ctx.globalAlpha = SIZE.alpha + (1 - SIZE.alpha) * lit;
          ctx.beginPath(); ctx.arc(p.x, p.y, step * (SIZE.dot + lit * 0.18), 0, 6.283); ctx.fill();
        } else { // loop: near the cursor each dot runs a small figure-eight around its home, like the mark
          const a = step * 1.5 * p.h, ph = t * 2.4 + p.r * 6.283;
          const lx = p.hx + Math.sin(ph) * a * 1.6, ly = p.hy + Math.sin(ph * 2) * a * 0.6;
          ctx.fillStyle = p.h > 0.02 ? (p.r > 0.9 ? mix(TINT, SIGNAL, Math.min(1, p.h * 2)) : mix(TINT, INDIGO, Math.min(1, p.h * 1.6))) : 'rgb(205,208,239)';
          ctx.globalAlpha = SIZE.alpha + (1 - SIZE.alpha) * Math.min(1, p.h * 1.6);
          ctx.beginPath(); ctx.arc(lx, ly, step * (SIZE.dot + p.h * 0.12), 0, 6.283); ctx.fill();
        }
        if (mode === 3) { p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0; }
      }
    }
    let raf = 0, alive = true;
    function loop(now) { if (!alive) return; if (visible) draw(now); raf = requestAnimationFrame(loop); }

    if (!touch) {
      el.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); ptr.tx = e.clientX - r.left; ptr.ty = e.clientY - r.top;
        if (ptr.on === 0) { ptr.x = ptr.tx; ptr.y = ptr.ty; } ptr.on = 1; });
      el.addEventListener('pointerleave', () => { ptr.on = 0; });
    }
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(document.querySelector('.ft-line') || el); // the page's end: with the footer reveal the word itself is always "on screen", under the page
    const rebuild = () => { build(); draw(performance.now()); };
    this._rebuild = rebuild;
    let lastW = innerWidth; const onResize = () => { if (innerWidth !== lastW) { lastW = innerWidth; rebuild(); } }; // a phone's address bar only changes the height
    document.fonts.ready.then(() => alive && rebuild()); addEventListener('resize', onResize);
    raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', onResize); cv.remove(); el.classList.remove('is-dots'); this._rebuild = null; };
  },
};
