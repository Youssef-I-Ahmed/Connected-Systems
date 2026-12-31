// Subsidiaries page · each company's real logo mark, one at a time. Scrolling, the mark breaks into fine dots in its own
// colours: each dot leaves one mark a little after the one to its left, drifts outward and settles into the next, and the
// real mark takes over again. Over the mark, the cursor turns it to dots that give way around it, as elsewhere on the
// site. The tall section scrolls 0 → 7 through the companies, snapping to each when the scroll rests. The morph runs in a
// WebGL vertex shader; JS only swaps which two marks are A and B, and fades the real marks against the dots.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { oneScroll } from '../one-scroll';
import { STANDARD as STD } from '../standard';
import { EVERY, hasMouse, sharp } from '../touch';

gsap.registerPlugin(ScrollTrigger);

// the logo files are small, so each is drawn UP× larger (smoothed) before sampling: many fine dots
const UP = 2.6, U = 250 * UP, REP = 95, PUSH = 30, LENS = 120; // LENS: the radius (px) of the dots under the cursor
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

// the marks are the official logo SVGs, framed on the mark (the name below is set in real type); one unit here = 250 SVG units
const SVG_UP = 1;
// a mark → points about the mark's centre with their colours, and its size in units (w, h)
function sample(im) {
  const sw = im.naturalWidth / SVG_UP, sh = im.naturalHeight / SVG_UP, w = Math.round(sw * UP), h = Math.round(sh * UP), c = document.createElement('canvas');
  c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; const a = d[o + 3] / 255;
    // see-through parts (Capital's bar, Potential's fading dashes): the colour they show over the page's near-white
    if (a > .16) pts.push([(x - w / 2) / U, (y - h / 2) / U, (d[o] * a + 246 * (1 - a)) / 255, (d[o + 1] * a + 249 * (1 - a)) / 255, (d[o + 2] * a + 253 * (1 - a)) / 255]); }
  pts.sort((p, q) => (p[0] + p[1] * .35) - (q[0] + q[1] * .35));
  return Object.assign(pts, { w: sw / 250, h: sh / 250 });
}

const VS = `attribute vec2 pA, pB; attribute vec3 cA, cB, sd;
  uniform float f, scale, size, jit, hov, rep, push, vis, lens; uniform vec2 res, ctr, mouse;
  varying vec3 vc; varying float va;
  void main() {
    float t = clamp((f - sd.z * .35) / .65, 0., 1.); t = t < .5 ? 4. * t * t * t : 1. - pow(-2. * t + 2., 3.) / 2.;
    float lift = sin(t * 3.14159);
    vec2 px = ctr + (mix(pA, pB, t) + sd.xy * vec2(.22, .3) * lift) * scale + sd.xy * jit;
    vec2 d = px - mouse; float dd = length(d), k = max(0., 1. - dd / rep);   // the cursor's hole
    float inL = lens > 1. ? smoothstep(lens, lens * .62, dd) : 0.;             // under the cursor (the lens) the mark is dots
    px += d / max(dd, 1.) * k * k * push * (.5 + sd.z) * hov;
    gl_Position = vec4(px.x / res.x * 2. - 1., 1. - px.y / res.y * 2., 0., 1.);
    gl_PointSize = size; vc = mix(cA, cB, t); va = (1. - lift * .45) * max(vis, inL);
  }`;
const FS = `precision mediump float; varying vec3 vc; varying float va;
  void main() { float a = va * smoothstep(.5, .32, length(gl_PointCoord - .5)); gl_FragColor = vec4(vc * a, a); }`;

export async function startSubs(root, cancelled = () => false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const run = root.querySelector('.sb-run'), pin = run.querySelector('.sb-pin'), cv = pin.querySelector('canvas');
  const nameEl = root.querySelector('.sb-name'), lineEl = root.querySelector('.sb-line'), countEl = root.querySelector('.sb-count'), visitEl = root.querySelector('.sb-pin > .sb-visit');
  const marks = [...root.querySelectorAll('.sb-marks img')];
  const items = [...root.querySelectorAll('.sb-list li')].map((li) => ({ name: li.querySelector('h2').textContent, line: li.querySelector('p').textContent,
    color: li.dataset.color, url: li.dataset.url, src: li.querySelector('img').src }));
  const fail = () => { root.classList.add('static'); return () => root.classList.remove('static'); }; // the plain list
  const imgs = await Promise.all(items.map((c) => load(c.src)));
  if (cancelled() || !root.isConnected) return () => {};
  if (imgs.some((i) => !i)) return fail();
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return fail();

  const N = items.length, shapes = imgs.map(sample), M = Math.max(...shapes.map((s) => s.length));
  // every logo gets M points (some repeat), so dot i always has a place in every logo
  const S = shapes.map((s) => { const pos = new Float32Array(M * 2), col = new Float32Array(M * 3);
    for (let i = 0; i < M; i++) { const q = s[Math.floor(i * s.length / M)]; pos[i * 2] = q[0]; pos[i * 2 + 1] = q[1]; col.set([q[2], q[3], q[4]], i * 3); } return { pos, col }; });
  const seed = new Float32Array(M * 3); for (let i = 0; i < M * 3; i++) seed[i] = i % 3 === 2 ? Math.random() : Math.random() * 2 - 1;

  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => {};
  gl.useProgram(prog);
  const buf = (name, n, data) => { const b = gl.createBuffer(), loc = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data || new Float32Array(M * n), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; };
  const bpA = buf('pA', 2), bpB = buf('pB', 2), bcA = buf('cA', 3), bcB = buf('cB', 3); buf('sd', 3, seed);
  const un = (n) => gl.getUniformLocation(prog, n), u = Object.fromEntries(['f', 'scale', 'size', 'jit', 'hov', 'rep', 'push', 'vis', 'lens', 'res', 'ctr', 'mouse'].map((n) => [n, un(n)]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  const put = (b, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); };

  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true }); window.__csLenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const lr = (t) => lenis.raf(t * 1000); gsap.ticker.add(lr); gsap.ticker.lagSmoothing(0);

  // touch screens: an unseen cursor crosses the mark in front by itself, every EVERY seconds, with a smaller lens
  const fine = hasMouse(), auto = !fine && EVERY > 0;
  let W = 0, H = 0, dpr = 1, pair = '', dirty = true, SC = 1, CX = 0, CY = 0;
  const layout = () => {
    dpr = sharp(); W = pin.clientWidth; H = pin.clientHeight; cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
    // phones: .756 keeps the widest mark whole (Capital, whose bar ran off both edges at .86)
    // short screens (a phone held sideways): a smaller logo a little lower, between the heading and the name
    const short = H <= 480, scale = Math.min(W * (W < 700 ? .756 : .62) / .6, H * (short ? .24 : .29) / .24, 1500), step = scale / U; // px between two samples
    SC = scale; CX = W / 2; CY = H * (short ? .5 : .46);
    gl.uniform1f(u.scale, scale * dpr); gl.uniform2f(u.res, cv.width, cv.height); gl.uniform2f(u.ctr, CX * dpr, CY * dpr);
    // the real marks sit exactly where their dots do
    marks.forEach((m, i) => Object.assign(m.style, { insetInlineStart: CX + 'px', insetBlockStart: CY + 'px', inlineSize: shapes[i].w * SC + 'px' }));
    // each dot about the gap between samples: they nearly touch, so the logo reads clearly and still shows its dots
    gl.uniform1f(u.size, Math.max(1.4, step * 1.02) * dpr); gl.uniform1f(u.jit, step * .18 * dpr);
    gl.uniform1f(u.rep, (auto ? Math.min(REP, W * .14) : REP) * dpr); gl.uniform1f(u.push, PUSH * dpr); dirty = true;
  };
  layout();

  // the name and line swap when the company in front changes
  let cur = -1;
  const title = (i) => {
    if (i === cur) return; const first = cur < 0; cur = i;
    // the Visit button follows the company in front; this site's own company has none
    const now = items[cur]; visitEl.classList.toggle('is-off', !now.url);
    if (now.url) { visitEl.href = now.url; visitEl.setAttribute('aria-label', `${visitEl.dataset.label}: ${now.name}`); }
    const set = () => { const c = items[cur]; nameEl.textContent = c.name; lineEl.textContent = c.line; lineEl.style.color = c.color;
      countEl.innerHTML = `<b>${String(cur + 1).padStart(2, '0')}</b> / ${String(N).padStart(2, '0')}`; };
    if (first) { set(); return; }
    gsap.killTweensOf([nameEl, lineEl]);
    gsap.to([nameEl, lineEl], { y: -14, opacity: 0, duration: .16, ease: 'power1.in', onComplete: () => { set();
      gsap.fromTo([nameEl, lineEl], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .05, ease: 'expo.out' }); } });
  };

  let target = 0, p = 0;
  const st = ScrollTrigger.create({ trigger: run, start: 'top top', end: 'bottom bottom',
    snap: STD.oneScroll[fine ? 'desktop' : 'touch'] ? undefined : { snapTo: 1 / (N - 1), duration: { min: .25, max: .7 }, delay: .08, ease: 'power2.inOut' }, onUpdate: (s) => { target = s.progress * (N - 1); } });

  const loose = oneScroll(lenis, () => items.map((_, i) => st.start + (st.end - st.start) * i / (N - 1)), () => .9);

  // the cursor: eased toward the pointer, and its hole opens and closes softly
  const mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, h: 0, th: 0, o: 0 }; // o: how much the cursor is over the mark
  const onMove = (e) => { const r = pin.getBoundingClientRect(); mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top; mouse.th = 1;
    if (mouse.x < -1e3) { mouse.x = mouse.tx; mouse.y = mouse.ty; } };
  const onLeave = () => { mouse.th = 0; };
  if (fine || STD.touchTap) pin.addEventListener('pointermove', onMove); pin.addEventListener('pointerleave', onLeave);
  const resized = () => { if (pin.clientWidth !== W || pin.clientHeight !== H) layout(); }; // a phone's address bar coming and going does not change the stage
  addEventListener('resize', resized);

  let shownMark = -1, shownOp = -1;
  const cross = (time) => { // from one side of the mark to the other in 80% of the time, then a rest
    const k = (time % EVERY) / (EVERY * .8), i = Math.round(p), m = shapes[i];
    if (k >= 1 || Math.abs(p - i) > .02 || target !== i) { mouse.th = 0; return; }
    mouse.tx = CX + (k * 1.1 - .55) * m.w * SC; mouse.ty = CY + Math.sin(k * 6.283) * m.h * SC * .22; mouse.th = 1;
    if (mouse.h < .02) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
  };
  const tick = (time) => {
    if (auto) cross(time);
    const dp = target - p; p = Math.abs(dp) < .0005 ? target : p + dp * .14;
    const mx = mouse.tx - mouse.x, my = mouse.ty - mouse.y, mh = mouse.th - mouse.h;
    mouse.x += mx * .2; mouse.y += my * .2; mouse.h = Math.abs(mh) < .002 ? mouse.th : mouse.h + mh * .1;
    // over the mark in front (with a little margin), the cursor turns it to dots
    const r = Math.round(p), sh = shapes[r], over = mouse.th > 0 && Math.abs(mouse.tx - CX) < sh.w * SC / 2 + 24 && Math.abs(mouse.ty - CY) < sh.h * SC / 2 + 24 ? 1 : 0;
    const mo = over - mouse.o; mouse.o = Math.abs(mo) < .002 ? over : mouse.o + mo * .12;
    if (!dirty && dp === 0 && Math.abs(mx) + Math.abs(my) < .3 && mh === 0 && mo === 0) return;   // nothing moved: keep the last frame
    dirty = false;
    title(r);
    // between two marks it is all dots; resting on one, the real mark, unless the cursor is over it
    // as on the home page: the mark stays solid and only the part under the cursor (a lens) turns to dots; the real
    // mark gets a matching hole, so the dots show through it
    const away = Math.abs(p - r), tv = Math.min(1, Math.max(0, away / .08)), dots = tv * tv * (3 - 2 * tv);
    const lens = (auto ? Math.min(LENS, W * .17) : LENS) * mouse.o * mouse.h * (1 - dots);
    const op = 1 - dots;
    if (r !== shownMark || Math.abs(op - shownOp) > .002) { marks.forEach((m, i) => { m.style.opacity = i === r ? op : 0; }); shownMark = r; shownOp = op; }
    const mk = marks[r];
    if (lens > .5) { const pr = pin.getBoundingClientRect(), ir = mk.getBoundingClientRect();
      mk.style.setProperty('--mx', (mouse.x + pr.left - ir.left).toFixed(1) + 'px'); mk.style.setProperty('--my', (mouse.y + pr.top - ir.top).toFixed(1) + 'px');
      mk.style.setProperty('--lr', lens.toFixed(1) + 'px'); mk.classList.add('lens'); }
    else if (mk.classList.contains('lens')) mk.classList.remove('lens');
    marks.forEach((m, i) => { if (i !== r && m.classList.contains('lens')) m.classList.remove('lens'); });
    const a = Math.min(N - 1, Math.floor(p)), b = Math.min(N - 1, a + 1);
    if (pair !== a + '-' + b) { pair = a + '-' + b; put(bpA, S[a].pos); put(bcA, S[a].col); put(bpB, S[b].pos); put(bcB, S[b].col); }
    gl.uniform1f(u.f, p - a); gl.uniform1f(u.hov, mouse.h); gl.uniform1f(u.vis, dots); gl.uniform1f(u.lens, lens * dpr); gl.uniform2f(u.mouse, mouse.x * dpr, mouse.y * dpr);
    gl.clear(gl.COLOR_BUFFER_BIT); if (dots > .001 || lens > .5) gl.drawArrays(gl.POINTS, 0, M);
  };
  gsap.ticker.add(tick);

  return () => {
    loose(); gsap.ticker.remove(tick); gsap.ticker.remove(lr); st.kill(); gsap.killTweensOf([nameEl, lineEl]);
    pin.removeEventListener('pointermove', onMove); pin.removeEventListener('pointerleave', onLeave); removeEventListener('resize', resized);
    lenis.destroy(); if (window.__csLenis === lenis) delete window.__csLenis;
    gl.getExtension('WEBGL_lose_context')?.loseContext(); marks.forEach((m, i) => { m.removeAttribute('style'); m.classList.toggle('on', i === 0); });
  };
}
