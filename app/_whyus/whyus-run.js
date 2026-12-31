// Why Us page · the split title, then a braid of dots (two strands winding round each other) runs down past the six
// reasons; at the sixth it draws the emblem's ∞, stroke by stroke as you scroll, and its dots fill in behind the line.
// At the footer the emblem's dots fly into the logo, which then takes their place. Tuned in
// public/whyus-lab/mix.html?i=split&l=i6 (streams.js, look 'braid', mode 'draw').
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { oneScroll } from '../one-scroll';
import { STANDARD as STD } from '../standard';
import { sharp } from '../touch';

gsap.registerPlugin(ScrollTrigger);

const clamp = (x) => Math.min(1, Math.max(0, x)), ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, STEP = 4;
// split a paragraph into word spans, keeping the copy exactly as written
function words(el) {
  const t = el.textContent.trim(); el.textContent = '';
  // Arabic: a Latin name (Connected Systems) stays one piece, or its words would sit in right-to-left order
  return t.split(document.documentElement.dir === 'rtl' ? /\s+(?![A-Za-z])/ : /\s+/).map((w, i, a) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; el.append(s); if (i < a.length - 1) el.append(' '); return s; });
}
// evenly spaced points every STEP px along a polyline; marks (raw indices) come back as indices into the result
function resample(raw, marks = []) {
  const pts = [raw[0]], cum = [0], out = []; let acc = 0;
  for (let i = 1; i < raw.length; i++) { const [x0, y0] = raw[i - 1], [x1, y1] = raw[i], L = Math.hypot(x1 - x0, y1 - y0), d0 = acc; acc += L;
    while (cum[cum.length - 1] + STEP <= acc) { const c = cum[cum.length - 1] + STEP, u = (c - d0) / (L || 1); pts.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]); cum.push(c); }
    marks.forEach((m, k) => { if (m === i) out[k] = pts.length - 1; }); }
  return { pts, marks: out, total: (pts.length - 1) * STEP };
}
const along = (P, d) => { const n = P.pts.length, i = Math.max(0, Math.min(n - 2, Math.floor(d / STEP))), u = d / STEP - i, a = P.pts[i], b = P.pts[i + 1] || a;
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, b[0] - a[0], b[1] - a[1]]; };
// an image's opaque pixels as n points: x in -.5….5 of its width, y in the same units, centred
function shape(img, n) {
  const w = 220, h = Math.round(w * img.naturalHeight / img.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (px[(y * w + x) * 4 + 3] > 120) pts.push([x / w - .5, (y - h / 2) / w]);
  for (let i = pts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
  return Array.from({ length: n }, (_, i) => pts[i % pts.length]);
}
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function startWhyUs(root, cancelled = () => false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const ftMark = document.querySelector('.ft .ft-mark'), ft = ftMark && ftMark.closest('.ft'), line0 = document.querySelector('.ft-line'); // .ft-line: where the page ends and the footer begins
  const [mark, logo] = await Promise.all([load('/assets/mark.png'), load('/assets/logo.png')]);
  if (!mark || !logo || !ft || cancelled() || !root.isConnected) return () => {};   // nothing started: the page left (or remounted) meanwhile

  root.classList.add('live');
  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true }); window.__csLenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const lr = (t) => lenis.raf(t * 1000); gsap.ticker.add(lr); gsap.ticker.lagSmoothing(0);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const split = root.querySelector('.wy-split'), s = root.querySelector('.wy-reasons'), box = s.querySelector('.wy-items');
  const arts = [...box.children], cv = root.querySelector('.wy-cv'), cx = cv.getContext('2d');
  const narrow = () => innerWidth <= 760;

  const rtl = document.documentElement.dir === 'rtl';   // Arabic reads from the right: the words part to the other corners, the braid swaps sides

  // ── the split: WHY to the top left, US? to the bottom right, at 30% size (positions measured, not guessed)
  const ctx = gsap.context(() => {
    const p = split.querySelector('p'), w = words(p), w1 = split.querySelector('.w1'), w2 = split.querySelector('.w2'), eb = split.querySelector('.wy-eyebrow');
    gsap.from([w1, w2], { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .1, delay: .15 });
    gsap.set(w, { opacity: 0, y: 18 }); gsap.set(eb, { opacity: 0 });
    const SC = .3, M = () => (narrow() ? 20 : 60);
    const dx = (el, side) => { const c = el.offsetLeft + el.offsetWidth / 2, half = el.offsetWidth * SC / 2; return ((side < 0) !== rtl ? M() + half : innerWidth - M() - half) - c; };
    const dy = (el, side) => { const c = el.offsetTop + el.offsetHeight / 2, half = el.offsetHeight * SC / 2, top = 90 + half, bot = innerHeight - (innerHeight <= 480 ? 24 : narrow() ? 110 : 120) - half; return (side < 0 ? top : bot) - c; };
    gsap.timeline({ scrollTrigger: { trigger: split, start: 'top top', end: 'bottom bottom', scrub: .7, invalidateOnRefresh: true } })
      .to(w1, { x: () => dx(w1, -1), y: () => dy(w1, -1), scale: SC, ease: 'power2.inOut', duration: 1 }, 0)
      .to(w2, { x: () => dx(w2, 1), y: () => dy(w2, 1), scale: SC, ease: 'power2.inOut', duration: 1 }, 0)
      .to(eb, { opacity: 1, duration: .2 }, .3)
      .to(w, { opacity: 1, y: 0, stagger: .45 / w.length, duration: .2, ease: 'power2.out' }, .35)
      .to({}, { duration: .15 });
  }, root);

  // ── the braid
  ftMark.style.opacity = 0;
  const N = narrow() ? 1200 : 2300, EMB = shape(mark, N), FOOT = shape(logo, N);
  let REV = [], W = 0, H = 0, dpr = 1, M = null, runMax = [], hits = [], E = { x: 0, y: 0, w: 1 };
  function build() {
    // the canvas's own size (100svh), not the window's: on a phone the window grows when the address bar hides, and
    // drawing for that height into the smaller canvas squashed everything, so the emblem landed on the text
    dpr = sharp(); W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; cv.width = W * dpr; cv.height = H * dpr;
    const sr = s.getBoundingClientRect(), top = (el) => el.getBoundingClientRect().top - sr.top, nw = narrow();
    const raw = [], marks = []; let last;
    const push = (q) => { raw.push(q); last = q; };
    const seg = (q) => { const [x0, y0] = last, [x1, y1] = q, m = (y1 - y0) * .5;
      for (let k = 1; k <= 40; k++) { const u = k / 40, v = 1 - u; push([v * v * v * x0 + 3 * v * v * u * x0 + 3 * v * u * u * x1 + u * u * u * x1, v * v * v * y0 + 3 * v * v * u * (y0 + m) + 3 * v * u * u * (y1 - m) + u * u * u * y1]); } };
    push([W / 2, top(box) - 90]);
    arts.forEach((a, i) => { const R = nw ? 38 : 66, ax = nw ? (rtl ? 54 : W - 54) : ((i % 2 === 1) !== rtl ? W * .3 : W * .7), ay = top(a) + (nw ? 44 : a.offsetHeight / 2);
      // the sixth: the braid comes down and draws the emblem's ∞ there (on a phone, down the edge first, so it never crosses the text)
      if (i === 5) { const ex = nw ? W / 2 : ax, ey = nw ? top(a) + a.offsetHeight - 170 : ay, ew = Math.min(W * (nw ? .8 : .38), 460);
        E = { x: ex, y: ey, w: ew }; if (nw) seg([rtl ? 40 : W - 40, ey - ew * .35]); seg([ex, ey]); marks.push(raw.length - 1);
        const aa = ew * .43, ky = (ew * mark.naturalHeight / mark.naturalWidth * .36) / (aa * .3536);
        for (let k = 1; k <= 240; k++) { const u = Math.PI / 2 + k / 240 * 6.283, si = Math.sin(u), c = Math.cos(u), q = 1 + si * si; push([ex + aa * c / q, ey + aa * si * c / q * ky]); }
        return; }
      // the others: it loops round a ring beside each reason
      seg([ax, ay - R]); marks.push(raw.length - 1);
      const dir = (i % 2 === 1) !== rtl ? -1 : 1; for (let k = 1; k <= 60; k++) { const g = -Math.PI / 2 + dir * k / 60 * 6.283; push([ax + Math.cos(g) * R, ay + Math.sin(g) * R]); } });
    M = resample(raw, marks); hits = M.marks.map((k) => k * STEP);
    // each emblem dot appears once the line being drawn has passed closest to it
    const k0 = Math.round(hits[5] / STEP);
    REV = EMB.map(([ex, ey]) => { const x = E.x + ex * E.w, y = E.y + ey * E.w; let best = 1e12, bk = k0;
      for (let k = k0; k < M.pts.length; k += 2) { const d = (M.pts[k][0] - x) ** 2 + (M.pts[k][1] - y) ** 2; if (d < best) { best = d; bk = k; } } return bk * STEP; });
    runMax = []; let m = -1e9; M.pts.forEach(([, y]) => { m = Math.max(m, y); runMax.push(m); });
  }
  build();
  // a phone's address bar showing or hiding only changes the height a little: not a real resize (rebuilding for it, on
  // every scroll, made the page stutter). A new width, or a big change in height (turning the phone), is.
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let lastW = innerWidth, lastH = innerHeight;
  const onResize = () => { if (!fine && innerWidth === lastW && Math.abs(innerHeight - lastH) < 200) return; lastW = innerWidth; lastH = innerHeight; build(); };
  addEventListener('resize', onResize); ScrollTrigger.addEventListener('refresh', build);
  const P = Array.from({ length: N }, (_, i) => ({ u: Math.random(), v: 45 + Math.random() * 60, o: (Math.random() - .5) * 2, ph: Math.random() * 6.283, r: .9 + Math.random() * 1.1,
    d: Math.random(), strand: i % 2 ? 1 : -1, dx: 0, dy: 0 }));
  let head = 0, g = 0, gate = 0, fs = 0, lastT = 0, prevT = 0, boost = 0, raf = 0;
  const mouse = { x: -1e4, y: -1e4 }, onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
  if (fine || STD.touchTap) addEventListener('pointermove', onMove);
  const vel = ScrollTrigger.create({ trigger: s, start: 'top bottom', end: 'bottom top', onUpdate: (st) => { boost = Math.min(6, Math.abs(st.getVelocity()) / 250); } });

  function frame(ms) {
    raf = requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - lastT || .016); lastT = t; boost *= .95;
    const rdt = Math.min(.25, t - (prevT || t)); prevT = t;
    const rect = s.getBoundingClientRect(), fr = { top: line0.getBoundingClientRect().top, height: ft.offsetHeight };
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    if (rect.top > H || fr.top < -fr.height) return;
    const oy = rect.top, total = M.total;
    // the braid reaches down to 86% of the screen, so it keeps ahead of you
    const line = H * .86 - rect.top; let lo = 0, hi = runMax.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (runMax[m] < line) lo = m + 1; else hi = m; }
    let want = runMax[runMax.length - 1] < line ? total : lo * STEP;
    // once the line reaches the sixth reason, the ∞ is drawn over the next third of a screen of scrolling, however tall
    // it is, so it never jumps; and it is always whole before the footer comes up
    const yS = M.pts[Math.round(hits[5] / STEP)][1], dp = Math.max(clamp((line - yS) / (H * .35)), clamp((H * 1.35 - fr.top) / (H * .35)));
    want = line < yS && dp === 0 ? Math.min(want, hits[5]) : hits[5] + dp * (total - hits[5]);
    // the head never races on a gentle scroll (1500px a second at most), but the further behind it falls the faster it
    // may go, so it never trails far behind you; timed in seconds, not frames, so a busy screen keeps up as well
    const dh = (want - head) * (1 - Math.exp(-rdt * 7)); head += Math.sign(dh) * Math.min(Math.abs(dh), Math.max(1500, Math.abs(want - head) * 8) * rdt);
    const done = head >= total - 6; g += ((done ? 1 : 0) - g) * .035;
    arts.forEach((a, i) => a.classList.toggle('on', head >= hits[i] - 2));
    // the footer: the emblem's dots fly into its logo, which then takes their place; the flight waits until the
    // emblem is whole, then eases in, so it never leaves half drawn
    // timed and eased as on the home page: from the footer's top entering the screen to its bottom reaching it
    gate += ((head >= total - 20 ? 1 : 0) - gate) * (1 - Math.exp(-rdt * 9));
    const fp = Math.min(clamp((H - fr.top) / fr.height), gate), fe = fp < .5 ? 2 * fp * fp : 1 - (-2 * fp + 2) ** 2 / 2;
    fs += (fe - fs) * (1 - Math.exp(-rdt * 8)); if (Math.abs(fe - fs) < .002) fs = fe;
    const f = fs, lr = ftMark.getBoundingClientRect();
    ftMark.style.opacity = clamp((f - .96) / .04);
    const full = Math.max(1, head);
    // the way ahead, in faint dots
    cx.fillStyle = 'rgba(21,30,137,.15)'; cx.beginPath();
    if (g < .5) for (let d = Math.ceil(head / 12) * 12, to = Math.min(total, head + 2400); d < to; d += 10) { const [x, y] = along(M, d), yy = y + oy; if (yy < -10 || yy > H + 10) continue; cx.moveTo(x + 1.2, yy); cx.arc(x, yy, 1.1, 0, 6.283); }
    cx.fill();
    const paths = [new Path2D(), new Path2D()], fade = 1 - clamp((f - .98) / .02);
    for (let i = 0; i < N; i++) {
      const p = P[i];
      p.u = (p.u + p.v * (1 + boost) * dt / full) % 1; const d = p.u * full, [bx, by, tx, ty] = along(M, d), L = Math.hypot(tx, ty) || 1;
      const off = p.strand * Math.sin(d * .022 - t * 2.4) * 15 + p.o * 2.2, sx = bx - ty / L * off, sy = by + tx / L * off + oy;
      // into the emblem, as the line passes; then into the footer logo, each dot on its own beat
      const gi = ss((head - REV[i]) / Math.max(30, Math.min(320, total - REV[i]))), fi = ss((f - p.d * .3) / .7);
      const [ex, ey] = EMB[i], br = 1 + Math.sin(t * 1.2) * .015;
      let x = sx + (E.x + ex * E.w * br + Math.sin(t + p.ph) * 1.2 - sx) * gi, y = sy + (E.y + oy + ey * E.w * br + Math.cos(t * .9 + p.ph) * 1.2 - sy) * gi;
      const [fx, fy] = FOOT[i]; x += (lr.left + lr.width * (.5 + fx) - x) * fi; y += (lr.top + lr.height / 2 + fy * lr.width - y) * fi;
      // the dots shy away from the pointer
      const ddx = x - mouse.x, ddy = y - mouse.y, dd = Math.hypot(ddx, ddy), k = dd < 80 && f < .5 ? (1 - dd / 80) ** 2 * 30 : 0;
      p.dx += ((k ? ddx / dd * k : 0) - p.dx) * .15; p.dy += ((k ? ddy / dd * k : 0) - p.dy) * .15; x += p.dx; y += p.dy;
      if (y < -10 || y > H + 10 || fade <= 0) continue;
      const cyan = gi < .5 && p.strand > 0, rr = p.r * (1 + gi * .25) * (1 - fi * .5);
      paths[cyan ? 1 : 0].moveTo(x + rr, y); paths[cyan ? 1 : 0].arc(x, y, rr, 0, 6.283);
    }
    cx.globalAlpha = fade; cx.fillStyle = 'rgba(21,30,137,.8)'; cx.fill(paths[0]); cx.fillStyle = '#56CFF2'; cx.fill(paths[1]); cx.globalAlpha = 1;
    // the head of the braid
    if (!done && g < .1) { const [x, y] = along(M, head), yy = y + oy; cx.fillStyle = '#56CFF2'; cx.beginPath(); cx.arc(x, yy, 6, 0, 6.283); cx.fill();
      cx.strokeStyle = 'rgba(86,207,242,.35)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, yy, 11 + (t * 14) % 10, 0, 6.283); cx.stroke(); }
  }
  raf = requestAnimationFrame(frame);
  document.fonts?.ready.then(() => { if (!cancelled()) ScrollTrigger.refresh(); });
  ScrollTrigger.refresh();
  // one scroll, one scene: the title, the paragraph, each reason in the middle of the screen, the footer. The last one rests
  // where the page's end meets the bottom of the screen: the ∞ is whole there (see dp in frame()) and the footer not yet in sight
  const loose = oneScroll(lenis, () => { const H = innerHeight, y = scrollY, top = (el) => el.getBoundingClientRect().top + y;
    const mid = (a) => { const k = [...a.children], z = k[k.length - 1]; return top(s) + (k[0].offsetTop + z.offsetTop + z.offsetHeight) / 2 - H / 2; }; // offsets, not rects: the words wait 18px lower until the braid lights them
    return [0, top(split) + split.offsetHeight - H, ...arts.map((a, i) => (i < arts.length - 1 ? mid(a) : top(line0) - H))]; }, (a, b) => (Math.max(a, b) === 1 ? 1.5 : 1.1));

  return () => {
    loose();
    cancelAnimationFrame(raf); removeEventListener('resize', onResize); removeEventListener('pointermove', onMove);
    ScrollTrigger.removeEventListener('refresh', build); vel.kill(); ctx.revert();
    gsap.ticker.remove(lr); lenis.destroy(); if (window.__csLenis === lenis) delete window.__csLenis;
    ftMark.style.opacity = ''; root.classList.remove('live'); arts.forEach((a) => a.classList.remove('on'));
  };
}
