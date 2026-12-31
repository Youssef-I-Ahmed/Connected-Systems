// About page · a field of dots (ported from public/about-lab/field.js, where it is tuned) that can be any shape: the ∞ mark, the ∞ line, a word. Shapes are targets; the scroll
// sets how much of each one the dots follow (W), so they flow from one to the next. Dots give way to the cursor.
//   const F = Field(canvas, { n: 6000 });
//   F.add('mark', Field.image(img, () => box)); F.add('line', Field.curve(() => box)); F.add('word', Field.text(el));
//   F.W.mark = 1;  gsap.to(F.W, { mark: 0, line: 1 })   F.S: alpha, color, lit (per loop), size
import { sharp } from '../touch';
export function Field(canvas, { n = 6000 } = {}) {
  const cx = canvas.getContext('2d');
  // per dot: a b c (where it sits in a shape), g, sx sy (scatter); and for the glitter: e h (how far it strays from the
  // ribbon, and which way: most stay on it, a few drift out, so the edge is soft), lum (its own brightness), ts tp (its
  // twinkle), k (its colour on a dark section: white, ice, cyan or periwinkle), big (one in fourteen is a sparkle)
  const P = Array.from({ length: n }, () => { const q = Math.random();
    return { x: NaN, y: NaN, vx: 0, vy: 0, a: Math.random(), b: Math.random(), c: Math.random(), g: Math.random(), sx: Math.random() - .5, sy: Math.random() - .5,
      e: Math.random() ** 3.2, h: Math.random() * 6.283, lum: .25 + .75 * Math.random() ** 1.4, ts: .6 + Math.random() * 2.6, tp: Math.random() * 6.283,
      k: q < .46 ? 0 : q < .74 ? 1 : q < .9 ? 2 : 3, big: Math.random() < .07 }; });
  const T = {}, W = {}, maker = {}, live = {};
  // dim / color: the two colours a dot moves between (by its loop being lit); white: how far all dots go to white (dark sections)
  const S = { alpha: 1, gather: 0, color: [21, 30, 137], dim: [205, 208, 239], litL: 1, litR: 1, white: 0, size: 1, scatter: 0, out: 0, darkEls: [], rigid: 0, fly: 0, flyFrom: '', flyTo: '',
    glow: 0, lap: 3.6, every: 8, tail: .28,
    hover: true, // false: the dots no longer give way to the cursor (nor, on touch, to the one that wanders by itself)
    mode: 'lap', speed: 1, light: 1, aura: 1, whiteLight: 1, whiteAura: 1 };
  // mode 'breathe' (chosen in public/glow-lab/b-breathe.html): no running light. The whole ∞ and the aura round it
  // breathe slowly together, brightest at the crossing and fading out along the loops. speed: breaths are 5.5 s / speed.
  // light / aura: how strong, on dark sections · whiteLight / whiteAura: the same on white, where the light shows as
  // deeper colour, bigger dots and a soft indigo shadow rather than a glow
  // every: seconds between laps: the light runs one lap (lap seconds), goes out, and the aura round the ∞ flashes;
  // then all rests until the next lap
  // glow: the illumination, 0..1: a light runs round the ∞, along the ribbon, lighting the dots it passes in the brand's
  // signal blue, with a fading tail behind it. lap: seconds for one lap · tail: its length, as a share of the lap.
  // Each dot knows where along the ∞ it sits (its phase, 0..1, the shapes' 6th value)
  const halo = document.createElement('canvas'); halo.width = halo.height = 64;
  { const h = halo.getContext('2d'), g = h.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(225,248,255,.95)'); g.addColorStop(.35, 'rgba(86,207,242,.45)'); g.addColorStop(1, 'rgba(86,207,242,0)');
    h.fillStyle = g; h.fillRect(0, 0, 64, 64); }
  const glows = [];
  // dark sections: the dots are glitter, as in a night sky. Each is a fine speck in white, ice, cyan or periwinkle that
  // twinkles at its own pace; they add up where they crowd (so the ∞ glows where its ribbons cross), a soft light sits
  // behind the ∞, and loose stardust drifts over the whole section
  const PAL = ['255,255,255', '214,244,255', '86,207,242', '160,172,255'];
  const D = { x: new Float32Array(n), y: new Float32Array(n), s: new Float32Array(n), a: new Float32Array(n), k: new Int8Array(n), c: new Array(n) };
  const dust = Array.from({ length: 300 }, () => ({ u: Math.random(), v: Math.random(), s: .4 + Math.random() ** 3 * 1.4, ts: .3 + Math.random() * 1.6,
    tp: Math.random() * 6.283, k: Math.random() < .6 ? 0 : Math.random() < .6 ? 1 : 3, dx: (Math.random() - .5) * 6, dy: (Math.random() - .5) * 4 }));
  const sky = { x0: 0, x1: 0, y0: 0, y1: 0, ok: false };
  // the aura: a cloud of soft round dots round the ∞ (as on Connected Group's Connect page), each kept near one dot of the
  // shape so the cloud follows it; it rests faint and flashes bright when the light finishes its lap
  const bokeh = document.createElement('canvas'); bokeh.width = bokeh.height = 32;
  { const h = bokeh.getContext('2d'), g = h.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(235,240,255,1)'); g.addColorStop(.45, 'rgba(170,190,255,.55)'); g.addColorStop(1, 'rgba(120,150,255,0)'); h.fillStyle = g; h.fillRect(0, 0, 32, 32); }
  const cloud = Array.from({ length: Math.round(n * .045) }, () => { const r = Math.random();
    return { j: (Math.random() * n) | 0, d: 10 + r ** 1.6 * 150, a: Math.random() * 6.283, w: (Math.random() - .5) * .16, s: .7 + Math.random() ** 2 * 2.6,
      ts: .4 + Math.random() * 1.4, tp: Math.random() * 6.283, soft: Math.random() < .35 }; });
  // on white sections the same effects in blue, and stronger, so they read on white: a cyan haze behind the ∞, a
  // cloud of soft blue dots round it, and the running light in cyan and bright blue with a halo
  const bokehL = document.createElement('canvas'); bokehL.width = bokehL.height = 32;
  { const h = bokehL.getContext('2d'), g = h.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(45,95,240,.95)'); g.addColorStop(.45, 'rgba(60,170,240,.45)'); g.addColorStop(1, 'rgba(86,207,242,0)'); h.fillStyle = g; h.fillRect(0, 0, 32, 32); }
  const haloL = document.createElement('canvas'); haloL.width = haloL.height = 64;
  { const h = haloL.getContext('2d'), g = h.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(40,120,255,.9)'); g.addColorStop(.3, 'rgba(56,190,245,.5)'); g.addColorStop(1, 'rgba(86,207,242,0)'); h.fillStyle = g; h.fillRect(0, 0, 64, 64); }
  const glowsL = [];
  const haloI = document.createElement('canvas'); haloI.width = haloI.height = 64; // breathe, on white: a soft indigo shadow, no white core
  { const h = haloI.getContext('2d'), g = h.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(40,50,160,.55)'); g.addColorStop(.4, 'rgba(40,50,160,.18)'); g.addColorStop(1, 'rgba(40,50,160,0)'); h.fillStyle = g; h.fillRect(0, 0, 64, 64); }
  function drawLight(t, dark, k, flash) {
    if (!sky.ok || k < .01) return;
    cx.save(); cx.beginPath(); cx.rect(0, 0, Wd, Hd); for (const r of dark) if (r.bottom - r.top > Hd * .5) cx.rect(0, r.top, Wd, r.bottom - r.top); cx.clip('evenodd'); // not the short fade, so no edge
    const mx = (sky.x0 + sky.x1) / 2, my = (sky.y0 + sky.y1) / 2, w = sky.x1 - sky.x0, f = .8 + flash * 1.1;
    const rg = cx.createRadialGradient(mx, my, 0, mx, my, w * .7);
    rg.addColorStop(0, `rgba(86,207,242,${Math.min(1, .3 * k * f)})`); rg.addColorStop(.4, `rgba(70,140,245,${Math.min(1, .14 * k * f)})`); rg.addColorStop(1, 'rgba(86,207,242,0)');
    cx.fillStyle = rg; cx.fillRect(mx - w, my - w, w * 2, w * 2);
    const sc = Math.max(.45, Math.min(1.3, w / 640));
    cx.fillStyle = 'rgb(40,70,215)';
    for (const m of cloud) { const p = P[m.j]; if (isNaN(p.x)) continue;
      const ang = m.a + t * m.w, x = p.x + Math.cos(ang) * m.d * sc, y = p.y + Math.sin(ang) * m.d * sc * .8;
      let tw = .5 + .5 * Math.sin(t * m.ts + m.tp); tw *= tw;
      const near = 1 - Math.min(1, m.d / 170), A = k * (.75 + 1 * flash) * (.4 + .6 * tw) * (.35 + .65 * near);
      if (A < .015) continue; cx.globalAlpha = Math.min(1, A); const R = m.s * sc;
      if (m.soft) { const q = R * 3.4; cx.drawImage(bokehL, x - q, y - q, q * 2, q * 2); }
      else { cx.beginPath(); cx.arc(x, y, R * .75, 0, 6.283); cx.fill(); } }
    cx.restore(); cx.globalAlpha = 1;
  }
  function drawSky(t, dark, k, flash) {                                             // the light behind the ∞ and the stardust, on dark sections only
    if (!dark.length || k < .01) return;
    cx.save(); cx.beginPath(); for (const r of dark) if (r.bottom - r.top > Hd * .5) cx.rect(0, r.top, Wd, r.bottom - r.top); cx.clip();
    cx.globalCompositeOperation = 'lighter';
    if (sky.ok) { const mx = (sky.x0 + sky.x1) / 2, my = (sky.y0 + sky.y1) / 2, w = sky.x1 - sky.x0, rg = cx.createRadialGradient(mx, my, 0, mx, my, w * .75);
      const f = 1 + flash * 1.4; rg.addColorStop(0, `rgba(70,120,255,${.2 * k * f})`); rg.addColorStop(.35, `rgba(40,70,210,${.1 * k * f})`); rg.addColorStop(1, 'rgba(21,30,137,0)');
      cx.fillStyle = rg; cx.fillRect(mx - w, my - w, w * 2, w * 2);
      const sc = Math.max(.45, Math.min(1.3, w / 640));
      cx.fillStyle = 'rgb(200,212,255)';
      for (const m of cloud) { const p = P[m.j]; if (isNaN(p.x)) continue;
        const ang = m.a + t * m.w, x = p.x + Math.cos(ang) * m.d * sc, y = p.y + Math.sin(ang) * m.d * sc * .8;
        let tw = .5 + .5 * Math.sin(t * m.ts + m.tp); tw *= tw;
        const near = 1 - Math.min(1, m.d / 170), A = k * (.4 + .9 * flash) * (.35 + .65 * tw) * (.35 + .65 * near);
        if (A < .015) continue; cx.globalAlpha = Math.min(1, A); const R = m.s * sc;
        if (m.soft) { const q = R * 3.2; cx.drawImage(bokeh, x - q, y - q, q * 2, q * 2); }
        else { cx.beginPath(); cx.arc(x, y, R * .7, 0, 6.283); cx.fill(); } } }
    for (const r of dark) { const h = r.bottom - r.top; if (h < Hd * .5) continue;
      for (let ci = 0; ci < 4; ci++) { cx.fillStyle = `rgb(${PAL[ci]})`;
        for (const m of dust) { if (m.k !== ci) continue;
          const y = r.top + ((m.v + t * .002 * m.dy) % 1 + 1) % 1 * h; if (y < -4 || y > Hd + 4) continue;
          const x = ((m.u + t * .002 * m.dx) % 1 + 1) % 1 * Wd;
          let tw = .5 + .5 * Math.sin(t * m.ts + m.tp); tw *= tw;
          cx.globalAlpha = k * (.1 + .45 * tw); cx.fillRect(x - m.s, y - m.s, m.s * 2, m.s * 2); } } }
    cx.restore(); cx.globalAlpha = 1;
  }

  // fly: 0→1, the home page's flight from one shape to another: each dot leaves at its own moment and arcs over, so the
  // shape stretches into a cloud along the way and gathers again at the other end
  // darkEls: sections with a dark background; a dot over one of them turns white, so the colour changes with the section's edge
  // rigid: 0 = dots spring after their target; up to 1 = they hold it, so the whole shape moves as one (no trail)
  const mouse = { x: -1e4, y: -1e4 }, fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let Wd = 0, Hd = 0, dpr = 1;
  const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
  if (fine) addEventListener('pointermove', onMove);
  let raf = 0, alive = true;
  function size() {
    dpr = sharp(); Wd = innerWidth; Hd = innerHeight;
    canvas.width = Wd * dpr; canvas.height = Hd * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const k in maker) T[k] = maker[k](P);
  }
  let lastW = innerWidth;
  const onResize = () => { if (fine || innerWidth !== lastW) { lastW = innerWidth; size(); } }; // a phone's address bar only changes the height
  addEventListener('resize', onResize);
  const add = (name, make, o = {}) => { maker[name] = make; live[name] = !!o.live; W[name] = W[name] || 0; if (Wd) T[name] = make(P); };
  const t0 = performance.now();
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    cx.clearRect(0, 0, Wd, Hd);
    if (S.alpha * (1 - S.out) < .01) return;
    const t = (now - t0) / 1000, keys = Object.keys(W).filter((k) => W[k] > 0.001 && T[k]);
    for (const k in live) if (live[k] && (W[k] > .001 || (S.fly > 0 && (k === S.flyTo || k === S.flyFrom)))) T[k] = maker[k](P); // follows the page
    if (!keys.length) return;
    let sum = 0; for (const k of keys) sum += W[k];
    if (!S.hover) { mouse.x = mouse.y = -1e4; } else if (!fine) { const s = 1 + Math.sin(t * .6) ** 2, r = Math.min(Wd, 700) * .16; mouse.x = Wd * (Wd <= 760 ? .5 : .72) + Math.cos(t * .6) * r / s; mouse.y = Hd * (Wd <= 760 ? .26 : .5) + Math.sin(t * .6) * Math.cos(t * .6) * r / s; }
    const rep = 110, R = 1.25 * S.size;
    const dark = S.darkEls.map((el) => typeof el === 'function' ? el() : el.getBoundingClientRect()).filter((r) => r.bottom > 0 && r.top < Hd);
    glows.length = 0; glowsL.length = 0;
    // the light: one lap, then it goes out and the aura flashes, then rest until the next lap
    const cyc = t % S.every, u = cyc / S.lap, head = u % 1;                   // where the light is along the ∞
    const run = u < 1 ? Math.min(1, u / .06) : Math.max(0, 1 - (u - 1) * S.lap / .35);
    const tf = cyc - S.lap, BR = S.mode === 'breathe';
    const br = BR ? .5 - .5 * Math.cos(t * 6.283 * S.speed / 5.5) : 0;        // the breath, 0..1
    // breathing, the aura swells and fades with the breath (the same knob the lap's flash turns)
    const flash = BR ? S.glow * br * 1.25 * S.aura : S.glow * (tf > 0 ? Math.min(1, tf / .12) * Math.exp(-tf * 1.8) : 0);
    const bcx = (sky.x0 + sky.x1) / 2, bcy = (sky.y0 + sky.y1) / 2, bw = Math.max(1, sky.x1 - sky.x0);
    const kk = S.alpha * (1 - S.out) * Math.min(1, S.gather) * (1 - S.fly * .8) * (1 - S.scatter);
    drawLight(t, dark, kk, BR ? flash * S.whiteAura / Math.max(.01, S.aura) : flash);                                            // behind the dots on white
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9, dn = 0;
    for (let i = 0; i < n; i++) {
      const p = P[i]; let tx = 0, ty = 0, sh = 0, side = 0, rr = 0, ph = 0;
      for (const k of keys) { const q = T[k][i]; tx += q[0] * W[k]; ty += q[1] * W[k]; sh += q[2] * W[k]; side += q[3] * W[k]; rr += (q[4] || 1) * W[k]; ph += (q[5] || 0) * W[k]; }
      tx /= sum; ty /= sum; sh /= sum; side /= sum; rr /= sum; ph /= sum;
      if (S.fly > 0 && T[S.flyFrom] && T[S.flyTo]) {
        const A = T[S.flyFrom][i], B = T[S.flyTo][i], d0 = p.c * .3, k = Math.min(1, Math.max(0, (S.fly - d0) / .7)), e = k * k * (3 - 2 * k);
        const lift = Math.sin(e * Math.PI);                                   // mid-flight the dots come towards you: they spread and grow
        tx = A[0] + (B[0] - A[0]) * e + (p.sx * 2) * lift * 90; ty = A[1] + (B[1] - A[1]) * e + (p.sy * 2) * lift * 60 - lift * 40;
        sh = A[2] + (B[2] - A[2]) * e; side = A[3]; rr = (A[4] + (B[4] - A[4]) * e) * (1 + lift * .6); ph = A[5] || 0;
      }
      const g = Math.min(1, Math.max(0, S.gather * 1.6 - p.a * .6));                  // gather in from a loose scatter
      const sc = (1 - g) + S.scatter;
      tx += p.sx * sc * Wd * .35; ty += p.sy * sc * Hd * .35;
      if (isNaN(p.x)) { p.x = tx; p.y = ty; }
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < rep * rep) { const d = Math.sqrt(d2) || 1, f = (1 - d / rep) * 2.2; p.vx += dx / d * f; p.vy += dy / d * f; }
      p.vx += (tx - p.x) * .07; p.vy += (ty - p.y) * .07; p.vx *= .78; p.vy *= .78; p.x += p.vx; p.y += p.vy;
      if (S.rigid > 0) { p.x += (tx - p.x) * S.rigid; p.y += (ty - p.y) * S.rigid; p.vx *= 1 - S.rigid; p.vy *= 1 - S.rigid; }
      const lit = S.litL + (S.litR - S.litL) * side;
      const a = S.alpha * (1 - S.out) * g * (.16 + .84 * lit) * (1 - S.scatter * .7);
      if (a < .01) continue;
      // illumination: the light running round the ∞, bright at its head and fading along its tail
      let onDark = S.white > .5; for (const d of dark) if (p.y > d.top && p.y < d.bottom) { onDark = true; break; }
      let G = 0;
      if (BR && S.glow > 0 && sky.ok) {                                      // breathe: strongest at the crossing
        G = Math.min(1, (onDark ? S.light : S.whiteLight) * (.15 + .55 * br) * Math.max(0, 1 - Math.hypot(p.x - bcx, p.y - bcy) / (bw * .5) * .9));
        G *= S.glow * g * (1 - S.scatter);
      } else if (S.glow > 0) {
        const behind = (head - ph + 1) % 1, ahead = (ph - head + 1) % 1;
        if (behind < S.tail) G = (1 - behind / S.tail) ** 1.6; else if (ahead < .02) G = 1 - ahead / .02;
        G *= S.glow * run * g * (1 - S.scatter) * (.55 + .45 * p.b);
      }
      if (p.x < bx0) bx0 = p.x; if (p.x > bx1) bx1 = p.x; if (p.y < by0) by0 = p.y; if (p.y > by1) by1 = p.y;
      if (onDark) {                                                           // glitter: drawn below, all together
        let tw = .5 + .5 * Math.sin(t * p.ts + p.tp); tw *= tw;
        D.x[dn] = p.x; D.y[dn] = p.y; D.s[dn] = R * rr * (p.big ? 1.15 : .32 + .42 * p.lum) * (1 + G * .5);
        D.a[dn] = Math.min(1, a * p.lum * (.3 + .7 * tw) * (p.big ? 1.2 : 1) * (1 + flash * .6) + G * .75);
        if (G > .05) { const wt = BR ? Math.min(1, G * 1.6) : G * G; D.k[dn] = -1; D.c[dn] = `rgb(${86 + 169 * wt | 0},${207 + 48 * wt | 0},${242 + 13 * wt | 0})`; // cyan tail, white head (breathe: white)
          if (G > .45 && p.g < .08) glows.push(p.x, p.y, G); }
        else D.k[dn] = p.k;
        dn++; continue;
      }
      const k = lit * (1 - sh * .5);
      let r = S.dim[0] + (S.color[0] - S.dim[0]) * k, gg = S.dim[1] + (S.color[1] - S.dim[1]) * k, b = S.dim[2] + (S.color[2] - S.dim[2]) * k;
      // on white: the light goes cyan along its tail and bright blue at its head; the flash turns the ∞ a brighter blue
      if (BR && G > .02) { r += (21 - r) * G; gg += (30 - gg) * G; b += (137 - b) * G; if (G > .35 && p.g < .12) glowsL.push(p.x, p.y, G); } // breathe: deep indigo
      else if (G > .02) { const wt = G * G, cr = 30 + 10 * wt, cg = 180 - 80 * wt, cb = 238 + 17 * wt; r += (cr - r) * G; gg += (cg - gg) * G; b += (cb - b) * G;
        if (G > .35 && p.g < .12) glowsL.push(p.x, p.y, G); }
      if (flash > .01 && !BR) { const fl = flash * .55 * (.5 + .5 * p.lum); r += (45 - r) * fl; gg += (110 - gg) * fl; b += (250 - b) * fl; }
      cx.globalAlpha = Math.min(1, a + G * .6); cx.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`;
      cx.beginPath(); cx.arc(p.x, p.y, R * rr * (.75 + .45 * (1 - sh)) * (1 + G * .8 + flash * .25), 0, 6.283); cx.fill();
    }
    sky.ok = bx1 > bx0; Object.assign(sky, { x0: bx0, x1: bx1, y0: by0, y1: by1 });
    if (glowsL.length) { const hs = 13 * S.size;                             // the light's halo on white
      for (let i = 0; i < glowsL.length; i += 3) { const G = glowsL[i + 2], s2 = hs * (.5 + G); cx.globalAlpha = G * .55 * (1 - S.out); cx.drawImage(BR ? haloI : haloL, glowsL[i] - s2, glowsL[i + 1] - s2, s2 * 2, s2 * 2); }
      cx.globalAlpha = 1; }
    drawSky(t, dark, kk, flash);
    if (dn) {                                                                 // the glitter adds up where it crowds
      cx.globalCompositeOperation = 'lighter';
      for (let ci = -1; ci < 4; ci++) {
        if (ci >= 0) cx.fillStyle = `rgb(${PAL[ci]})`;
        for (let i = 0; i < dn; i++) { if (D.k[i] !== ci) continue; if (ci < 0) cx.fillStyle = D.c[i];
          const s = D.s[i]; cx.globalAlpha = D.a[i];
          if (s > 1.3) { cx.beginPath(); cx.arc(D.x[i], D.y[i], s, 0, 6.283); cx.fill(); } else cx.fillRect(D.x[i] - s, D.y[i] - s, s * 2, s * 2); }
      }
      // the light's head: a few soft halos
      const hs = 7 * S.size;
      for (let i = 0; i < glows.length; i += 3) { const G = glows[i + 2], s2 = hs * (.5 + G); cx.globalAlpha = G * .5 * (1 - S.out); cx.drawImage(halo, glows[i] - s2, glows[i + 1] - s2, s2 * 2, s2 * 2); }
      cx.globalCompositeOperation = 'source-over';
    }
    cx.globalAlpha = 1;
  }
  raf = requestAnimationFrame(() => { size(); raf = requestAnimationFrame(frame); });
  const stop = () => { alive = false; cancelAnimationFrame(raf); removeEventListener('pointermove', onMove); removeEventListener('resize', onResize); };
  return { add, W, S, P, size, fine, stop };
}

// the opaque pixels of an image, placed in a box {x, y, w} (centre x/y, width); each dot keeps its own pixel
export const fieldImage = (img, box, { cols = 150 } = {}) => {
  const h = Math.round(cols * img.height / img.width), c = document.createElement('canvas'); c.width = cols; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, cols, h);
  const d = g.getImageData(0, 0, cols, h).data, L = [];
  const A = img.width / img.height, path = markPath(A);
  for (let y = 0; y < h; y++) for (let x = 0; x < cols; x++) { const k = (y * cols + x) * 4; if (d[k + 3] > 150) L.push([x / cols, y / h, (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255, path((x + .5) / cols, (y + .5) / h)]); }
  return (P) => { const B = box(), bh = B.w / A, step = B.w / cols;
    return P.map((p) => { const q = L[(p.a * L.length) | 0]; const o = p.e * step * 7;                                       // a few stray off the ribbon: a soft edge
      return [B.x + (q[0] - .5) * B.w + (p.b - .5) * step * .4 + Math.cos(p.h) * o, B.y + (q[1] - .5) * bh + (p.c - .5) * step * .4 + Math.sin(p.h) * o, q[2], q[0] > .5 ? 1 : 0, step / 3.2, q[3]]; }); };
};
// where a point of the mark (u, v in 0..1 of /assets/mark.png) sits along its ∞, 0..1: the nearest point of a figure-eight
// fitted to the mark's ribbon (centred where the ribbons cross, tilted up to the right like the mark)
function markPath(A) {
  const n = 256, cx = .5, cy = .512, ax = .444, by = .64, rot = -.2, P = [];
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, s = Math.sin(t), c = Math.cos(t), d = 1 + s * s;
    const x = ax * c / d * A, y = by * s * c / d; P.push([cx * A + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); }
  return (u, v) => { let best = 0, bd = 1e9; for (let i = 0; i < n; i++) { const dx = u * A - P[i][0], dy = v - P[i][1], dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = i; } } return best / n; };
}
// the ∞ as a line: dots strung along a lemniscate in a box {x, y, w}
export const fieldCurve = (box, { thick = 6 } = {}) => (P) => { const B = box();
  return P.map((p) => { const t = p.a * Math.PI * 2, s = 1 + Math.sin(t) ** 2, j = (p.b - .5) * thick;
    return [B.x + B.w / 2 * Math.cos(t) / s + j, B.y + B.w / 2 * Math.sin(t) * Math.cos(t) / s + (p.c - .5) * thick, .2, Math.cos(t) > 0 ? 1 : 0, .9, p.a]; }); };
// the letters of an element's text, where the element sits when its section is pinned (rect() gives that box)
export const fieldText = (el, rect = () => el.getBoundingClientRect()) => (P) => {
  const R = rect(), cs = getComputedStyle(el), w = Math.max(1, Math.ceil(R.width)), h = Math.max(1, Math.ceil(R.height));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.letterSpacing = cs.letterSpacing; g.textBaseline = 'alphabetic'; g.fillStyle = '#000';
  const m = g.measureText(el.dataset.word || el.textContent.trim());
  g.fillText(el.dataset.word || el.textContent.trim(), 0, (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const d = g.getImageData(0, 0, w, h).data, L = [], st = 3;
  for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) if (d[(y * w + x) * 4 + 3] > 128) L.push([x, y]);
  if (!L.length) L.push([w / 2, h / 2]);
  return P.map((p) => { const q = L[(p.b * L.length) | 0]; return [R.left + q[0] + (p.c - .5) * 2, R.top + q[1] + (p.a - .5) * 2, .1, q[0] > w / 2 ? 1 : 0, .95]; });
};
