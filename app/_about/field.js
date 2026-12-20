// About page · a field of dots (ported from public/about-lab/field.js, where it is tuned) that can be any shape: the ∞ mark, the ∞ line, a word. Shapes are targets; the scroll
// sets how much of each one the dots follow (W), so they flow from one to the next. Dots give way to the cursor.
//   const F = Field(canvas, { n: 6000 });
//   F.add('mark', Field.image(img, () => box)); F.add('line', Field.curve(() => box)); F.add('word', Field.text(el));
//   F.W.mark = 1;  gsap.to(F.W, { mark: 0, line: 1 })   F.S: alpha, color, lit (per loop), size
export function Field(canvas, { n = 6000 } = {}) {
  const cx = canvas.getContext('2d');
  const P = Array.from({ length: n }, () => ({ x: NaN, y: NaN, vx: 0, vy: 0, a: Math.random(), b: Math.random(), c: Math.random(), g: Math.random(), sx: Math.random() - .5, sy: Math.random() - .5 }));
  const T = {}, W = {}, maker = {}, live = {};
  // dim / color: the two colours a dot moves between (by its loop being lit); white: how far all dots go to white (dark sections)
  const S = { alpha: 1, gather: 0, color: [21, 30, 137], dim: [205, 208, 239], litL: 1, litR: 1, white: 0, size: 1, scatter: 0, out: 0, darkEls: [], rigid: 0, fly: 0, flyFrom: '', flyTo: '',
    glow: 0, lap: 5.5, tail: .28 };
  // glow: the illumination, 0..1: a light runs round the ∞, along the ribbon, lighting the dots it passes in the brand's
  // signal blue, with a fading tail behind it. lap: seconds for one lap · tail: its length, as a share of the lap.
  // Each dot knows where along the ∞ it sits (its phase, 0..1, the shapes' 6th value)
  const halo = document.createElement('canvas'); halo.width = halo.height = 64;
  { const h = halo.getContext('2d'), g = h.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(225,248,255,.95)'); g.addColorStop(.35, 'rgba(86,207,242,.45)'); g.addColorStop(1, 'rgba(86,207,242,0)');
    h.fillStyle = g; h.fillRect(0, 0, 64, 64); }
  const glows = [];
  // aura: stardust around the ∞, as fine as its dots. Each mote keeps near one dot of the shape (so the aura follows the
  // shape wherever it goes), circles it slowly at its own distance and twinkles, in white and cyan; motes near the
  // running light's head shine brighter. Placed from the dots of the frame before.
  const aura = { x0: 0, x1: 0, y0: 0, y1: 0, hx: 0, hy: 0, hn: 0, ok: false };
  const motes = Array.from({ length: Math.round(n * .3) }, () => { const r = Math.random();
    return { j: (Math.random() * n) | 0, d: 4 + r * r * 120, a: Math.random() * 6.283, w: (Math.random() - .5) * .5, tw: Math.random() * 6.283,
      ts: .8 + Math.random() * 2.2, s: .5 + Math.random() * 1.1, white: Math.random() < .4 }; });
  function drawAura(t) {
    const k = S.glow * S.alpha * (1 - S.out) * (1 - S.fly) * (1 - S.scatter);
    if (!aura.ok || k < .01) return;
    const sc = Math.max(.5, Math.min(1.3, (aura.x1 - aura.x0) / 640)), hr = (aura.x1 - aura.x0) * .2;
    for (const m of motes) {
      const p = P[m.j]; if (isNaN(p.x)) continue;
      const ang = m.a + t * m.w, x = p.x + Math.cos(ang) * m.d * sc, y = p.y + Math.sin(ang) * m.d * sc * .8;
      let tw = Math.max(0, Math.sin(t * m.ts + m.tw)); tw = tw * tw;                       // twinkle
      const far = 1 - Math.min(1, m.d / 130);                                             // denser and brighter near the shape
      let hot = 0; if (aura.hn) { const dx = x - aura.hx, dy = y - aura.hy, dd = Math.sqrt(dx * dx + dy * dy); if (dd < hr) hot = 1 - dd / hr; }
      const A = k * (.3 + .7 * tw) * (.3 + .7 * far) + k * hot * .8;
      if (A < .02) continue;
      const R = m.s * S.size * (1 + hot * .8 + tw * .4);
      cx.globalAlpha = Math.min(1, A);
      cx.fillStyle = m.white ? (hot > .2 ? '#ffffff' : '#8fdcf5') : '#2fb4e4'; // on the light page white motes read by their cyan sparkle
      cx.beginPath(); cx.arc(x, y, R, 0, 6.283); cx.fill();
      if (tw > .7 || hot > .4 || m.white) { const s2 = R * (m.white ? 6 : 5); cx.globalAlpha = Math.min(1, A) * (m.white ? .7 : .45); cx.drawImage(halo, x - s2, y - s2, s2 * 2, s2 * 2); } // a sparkle
    }
    cx.globalAlpha = 1;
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
    dpr = Math.min(devicePixelRatio || 1, 2); Wd = innerWidth; Hd = innerHeight;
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
    if (!fine) { const s = 1 + Math.sin(t * .6) ** 2, r = Math.min(Wd, 700) * .16; mouse.x = Wd * (Wd <= 760 ? .5 : .72) + Math.cos(t * .6) * r / s; mouse.y = Hd * (Wd <= 760 ? .26 : .5) + Math.sin(t * .6) * Math.cos(t * .6) * r / s; }
    const rep = 110, R = 1.25 * S.size;
    const dark = S.darkEls.map((el) => el.getBoundingClientRect()).filter((r) => r.bottom > 0 && r.top < Hd);
    glows.length = 0;
    const head = (t / S.lap) % 1;                                             // where the light is along the ∞
    drawAura(t);
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9, hx = 0, hy = 0, hn = 0;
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
      const k = lit * (1 - sh * .5);
      let r = S.dim[0] + (S.color[0] - S.dim[0]) * k, gg = S.dim[1] + (S.color[1] - S.dim[1]) * k, b = S.dim[2] + (S.color[2] - S.dim[2]) * k;
      let wh = S.white; for (const d of dark) if (p.y > d.top && p.y < d.bottom) { wh = 1; break; }
      r += (255 - r) * wh; gg += (255 - gg) * wh; b += (255 - b) * wh;
      // illumination: the light running round the ∞, bright at its head and fading along its tail
      let G = 0;
      if (S.glow > 0) {
        const behind = (head - ph + 1) % 1, ahead = (ph - head + 1) % 1;
        if (behind < S.tail) G = (1 - behind / S.tail) ** 1.6; else if (ahead < .02) G = 1 - ahead / .02;
        G *= S.glow * g * (1 - S.scatter) * (.55 + .45 * p.b);
        if (G > .02) { // cyan along the tail, white at the head
          const wt = G * G, cr = 86 + 169 * wt, cg = 207 + 48 * wt, cb = 242 + 13 * wt;
          r += (cr - r) * G * .85; gg += (cg - gg) * G * .85; b += (cb - b) * G * .85;
          if (G > .3 && p.g < .16) glows.push(p.x, p.y, G);                   // only some carry a halo
          if (G > .75) { hx += p.x; hy += p.y; hn++; }
        }
      }
      if (p.x < bx0) bx0 = p.x; if (p.x > bx1) bx1 = p.x; if (p.y < by0) by0 = p.y; if (p.y > by1) by1 = p.y;
      cx.globalAlpha = Math.min(1, a + G * .6); cx.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`;
      cx.beginPath(); cx.arc(p.x, p.y, R * rr * (.75 + .45 * (1 - sh)) * (1 + G * .5), 0, 6.283); cx.fill();
    }
    aura.ok = bx1 > bx0; Object.assign(aura, { x0: bx0, x1: bx1, y0: by0, y1: by1, hn });
    if (hn) { aura.hx = hx / hn; aura.hy = hy / hn; }
    // the lit dots' halos, drawn over the field
    const hs = 12 * S.size;
    for (let i = 0; i < glows.length; i += 3) { const G = glows[i + 2], s2 = hs * (.6 + G); cx.globalAlpha = G * .6 * (1 - S.out); cx.drawImage(halo, glows[i] - s2, glows[i + 1] - s2, s2 * 2, s2 * 2); }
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
    return P.map((p) => { const q = L[(p.a * L.length) | 0]; return [B.x + (q[0] - .5) * B.w + (p.b - .5) * step * .4, B.y + (q[1] - .5) * bh + (p.c - .5) * step * .4, q[2], q[0] > .5 ? 1 : 0, step / 3.2, q[3]]; }); };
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
