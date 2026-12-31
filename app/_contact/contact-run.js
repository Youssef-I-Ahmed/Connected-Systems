// Connect page · the emblem drawn in its own dots: they gather on load and give way around the cursor; loose dots keep
// circling the emblem along its own ∞ in wide loops, fading in and out, and dust drifts slowly up over the blue (on
// touch screens an unseen finger traces the ∞ now and then). The heading, the lines and the form come in one after
// another. Tuned in public/connect-lab/b1-aura.html and f1-box-line.html.
import { gsap } from 'gsap';
import { STANDARD as STD } from '../standard';
import { EVERY, hasMouse, iphoneLight, pass, sharp } from '../touch';

export async function startContact(root, cancelled = () => false) {
  const aside = root.querySelector('aside'), img = aside.querySelector('.emb img'), cv = aside.querySelector('.dc'), form = root.querySelector('form');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  if (!img.complete) await new Promise((ok) => { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', ok, { once: true }); });
  if (cancelled() || !root.isConnected || !img.naturalWidth) return () => {};

  const fine = hasMouse(), cx = cv.getContext('2d');
  root.classList.add('live');
  const ctx = gsap.context(() => {
    gsap.from(aside.querySelectorAll('h1, p'), { x: document.documentElement.dir === 'rtl' ? 24 : -24, opacity: 0, duration: .9, ease: 'expo.out', stagger: .08, delay: .15 });
    gsap.from(form.children, { y: 26, opacity: 0, duration: 1, ease: 'expo.out', stagger: .07, delay: .35, clearProps: 'transform,opacity' });
  }, root);

  let D = [], A = [], W = 0, H = 0, dpr = 1, E = { x: 0, y: 0, w: 1, h: 1 };
  const mouse = { x: -1e4, y: -1e4 };
  // the ∞ through the middle of the sculpture's band, fitted to contact.png (image units 0..1)
  const FIT = { cx: .51, cy: .51, a: .43, sy: .9, rot: -.24 }, AR = 1600 / 839;
  function inf(t, s) {
    const si = Math.sin(t), c = Math.cos(t), d = 1 + si * si, ux = FIT.a * s * c / d, uy = FIT.a * s * si * c / d * FIT.sy, cr = Math.cos(FIT.rot), sr = Math.sin(FIT.rot);
    return [E.x + (FIT.cx + ux * cr - uy * sr) * E.w, E.y + (FIT.cy + (ux * sr + uy * cr) * AR) * E.h];
  }
  // one dot per few pixels of the picture, in the picture's own colours
  function sample() {
    dpr = sharp(); W = aside.clientWidth; H = aside.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    const a = aside.getBoundingClientRect(), r = img.getBoundingClientRect(), step = Math.max(4, Math.round(r.width / 150)) * (iphoneLight() ? 1.25 : 1);
    E = { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), cols = Math.round(r.width / step), rows = Math.round(r.height / step);
    c.width = cols; c.height = rows; x.drawImage(img, 0, 0, cols, rows);
    const px = x.getImageData(0, 0, cols, rows).data, old = D; D = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = (j * cols + i) * 4; if (px[k + 3] < 90) continue;
      const tx = E.x + (i + .5) * step, ty = E.y + (j + .5) * step, o = old[D.length];
      D.push({ tx, ty, x: o ? o.x : Math.random() * W, y: o ? o.y : H + Math.random() * H * .6, vx: 0, vy: 0,
        c: `rgb(${Math.min(255, px[k] * 1.7 + 40)},${Math.min(255, px[k + 1] * 1.7 + 50)},${Math.min(255, px[k + 2] * 1.15 + 50)})`, a: px[k + 3] / 255,
        d: Math.random(), ph: Math.random() * 6.283 }); }
    D.R = step * .36;
    if (!A.length) for (let i = 0, n = fine ? 420 : 240; i < n; i++) { const dust = Math.random() < .3;
      // most ride a loose tube around the ∞; the rest are dust, drifting slowly over the whole blue
      A.push({ dust, u: Math.random() * 6.283, s: .95 + Math.random() * .35, sp: (Math.random() < .5 ? -1 : 1) * (.06 + Math.random() * .16),
        w: 16 + Math.random() * 70, ph: Math.random() * 6.283, r: .8 + Math.random() * 1.6, al: .35 + Math.random() * .6,
        hx: Math.random(), hy: Math.random(), life: Math.random() * 6.283, ls: .25 + Math.random() * .5, x: Math.random() * W, y: H + Math.random() * 80, vx: 0, vy: 0 }); }
  }
  const G = { k: 0 };
  sample(); const gather = gsap.to(G, { k: 1, duration: 2.6, ease: 'power2.out', delay: .2 });

  let lastW = innerWidth;
  const onResize = () => { if (fine || innerWidth !== lastW) { lastW = innerWidth; sample(); } };
  const onMove = (e) => { const a = aside.getBoundingClientRect(); mouse.x = e.clientX - a.left; mouse.y = e.clientY - a.top; };
  const onLeave = () => { mouse.x = mouse.y = -1e4; };
  addEventListener('resize', onResize); if (fine || STD.touchTap) aside.addEventListener('pointermove', onMove); aside.addEventListener('pointerleave', onLeave);
  let trace = null;
  const finger = fine || !EVERY ? 0 : setInterval(() => { const o = { t: 0 };
    trace = gsap.to(o, { t: 6.283, duration: pass(3.4), ease: 'sine.inOut', onUpdate: () => { [mouse.x, mouse.y] = inf(o.t, 1); }, onComplete: onLeave }); }, EVERY * 1000);

  const rep = 80, push = (p, tx, ty) => { const dx = p.x - mouse.x, dy = p.y - mouse.y, dd = Math.hypot(dx, dy);
    if (dd < rep) { const f = (1 - dd / rep) ** 2 * 34; return [tx + dx / (dd || 1) * f, ty + dy / (dd || 1) * f]; } return [tx, ty]; };
  let last = 0, raf = 0;
  function frame(ms) {
    raf = requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    const R = D.R || 1.4;
    for (const p of D) {
      const k = Math.min(1, Math.max(0, (G.k - p.d * .45) / .55));
      let [tx, ty] = push(p, p.tx + Math.sin(t * .8 + p.ph) * 1.2, p.ty + Math.cos(t * .7 + p.ph) * 1.2);
      p.vx += (tx - p.x) * .06 * (.2 + k); p.vy += (ty - p.y) * .06 * (.2 + k); p.vx *= .8; p.vy *= .8; p.x += p.vx; p.y += p.vy;
      cx.globalAlpha = p.a * (.25 + .75 * k); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, R, 0, 6.283); cx.fill();
    }
    // the aura: loose dots circling the emblem on its own ∞, each fading in and out on its own time
    cx.fillStyle = '#bfe9ff';
    for (const q of A) {
      q.u += q.sp * dt; q.life += q.ls * dt;
      let tx, ty;
      if (q.dust) { q.hy -= .012 * dt * (1 + q.r); if (q.hy < -.05) { q.hy = 1.05; q.hx = Math.random(); }
        tx = q.hx * W + Math.sin(t * .3 + q.ph) * 30; ty = q.hy * H; }
      else { [tx, ty] = inf(q.u, q.s); tx += Math.sin(t * .7 + q.ph) * q.w; ty += Math.cos(t * .55 + q.ph * 1.3) * q.w * .7; }
      [tx, ty] = push(q, tx, ty);
      q.vx += (tx - q.x) * .04 * (.15 + G.k); q.vy += (ty - q.y) * .04 * (.15 + G.k); q.vx *= .82; q.vy *= .82;
      if (q.dust && Math.abs(ty - q.y) > H * .5) { q.x = tx; q.y = ty; } q.x += q.vx; q.y += q.vy;
      cx.globalAlpha = q.al * (.5 + .5 * Math.sin(q.life)) * G.k; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill();
    }
    cx.globalAlpha = 1;
  }
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf); clearInterval(finger); trace?.kill(); gather.kill(); ctx.revert();
    removeEventListener('resize', onResize); aside.removeEventListener('pointermove', onMove); aside.removeEventListener('pointerleave', onLeave);
    root.classList.remove('live'); cx.clearRect(0, 0, cv.width, cv.height);
  };
}
