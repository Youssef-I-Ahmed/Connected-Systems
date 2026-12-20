// Subsidiaries page · one cloud of fine dots draws each company's logo mark in turn, in the logo's own colours. The tall
// section scrolls 0 → 7 through the companies (snapping to each when the scroll rests); between two, each dot leaves
// one logo a little after the one to its left, drifts outward and settles into the next. Under the cursor the dots give
// way, as elsewhere on the site. The morph runs in a WebGL vertex shader; JS only swaps which two logos are A and B.
// Tuned in public/subs-lab/d-morph.html.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

// the logo files are small, so each is drawn UP× larger (smoothed) before sampling: many fine dots
const UP = 2.6, U = 250 * UP, REP = 95, PUSH = 30;
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

// only the mark (the ∞ above the wordmark; the name is set below in real type) → centred points with their colours
function sample(im) {
  const w = Math.round(im.naturalWidth * UP), h = Math.round(im.naturalHeight * .6 * UP), c = document.createElement('canvas');
  c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * .6, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (d[o + 3] > 120) pts.push([x / U, y / U, d[o] / 255, d[o + 1] / 255, d[o + 2] / 255]); }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  for (const q of pts) { q[0] -= (x0 + x1) / 2; q[1] -= (y0 + y1) / 2; }
  return pts.sort((p, q) => (p[0] + p[1] * .35) - (q[0] + q[1] * .35));
}

const VS = `attribute vec2 pA, pB; attribute vec3 cA, cB, sd;
  uniform float f, scale, size, jit, hov, rep, push; uniform vec2 res, ctr, mouse;
  varying vec3 vc; varying float va;
  void main() {
    float t = clamp((f - sd.z * .35) / .65, 0., 1.); t = t < .5 ? 4. * t * t * t : 1. - pow(-2. * t + 2., 3.) / 2.;
    float lift = sin(t * 3.14159);
    vec2 px = ctr + (mix(pA, pB, t) + sd.xy * vec2(.22, .3) * lift) * scale + sd.xy * jit;
    vec2 d = px - mouse; float dd = length(d), k = max(0., 1. - dd / rep);   // the cursor's hole
    px += d / max(dd, 1.) * k * k * push * (.5 + sd.z) * hov;
    gl_Position = vec4(px.x / res.x * 2. - 1., 1. - px.y / res.y * 2., 0., 1.);
    gl_PointSize = size; vc = mix(cA, cB, t); va = 1. - lift * .45;
  }`;
const FS = `precision mediump float; varying vec3 vc; varying float va;
  void main() { float a = va * smoothstep(.5, .32, length(gl_PointCoord - .5)); gl_FragColor = vec4(vc * a, a); }`;

export async function startSubs(root, cancelled = () => false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const run = root.querySelector('.sb-run'), pin = run.querySelector('.sb-pin'), cv = pin.querySelector('canvas');
  const nameEl = root.querySelector('.sb-name'), lineEl = root.querySelector('.sb-line'), countEl = root.querySelector('.sb-count');
  const items = [...root.querySelectorAll('.sb-list li')].map((li) => ({ name: li.querySelector('h2').textContent, line: li.querySelector('p').textContent,
    color: li.dataset.color, src: li.querySelector('img').src }));
  const imgs = await Promise.all(items.map((c) => load(c.src)));
  if (cancelled() || !root.isConnected || imgs.some((i) => !i)) return () => {};
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return () => {};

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
  const un = (n) => gl.getUniformLocation(prog, n), u = Object.fromEntries(['f', 'scale', 'size', 'jit', 'hov', 'rep', 'push', 'res', 'ctr', 'mouse'].map((n) => [n, un(n)]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  const put = (b, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); };

  // the title rides in the pinned screen while it scrolls; it goes back after
  const head = root.querySelector('.sb-head'), headHome = head.nextSibling; pin.append(head);
  root.classList.add('live');
  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true }); window.__csLenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const lr = (t) => lenis.raf(t * 1000); gsap.ticker.add(lr); gsap.ticker.lagSmoothing(0);

  let W = 0, H = 0, dpr = 1, pair = '', dirty = true;
  const layout = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = pin.clientWidth; H = pin.clientHeight; cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
    // short screens (a phone held sideways): a smaller logo a little lower, between the heading and the name
    const short = H <= 480, scale = Math.min(W * (W < 700 ? .86 : .62) / .6, H * (short ? .26 : .36) / .24, 1500), step = scale / U; // px between two samples
    gl.uniform1f(u.scale, scale * dpr); gl.uniform2f(u.res, cv.width, cv.height); gl.uniform2f(u.ctr, W / 2 * dpr, H * (short ? .5 : .46) * dpr);
    // each dot about the gap between samples: they nearly touch, so the logo reads clearly and still shows its dots
    gl.uniform1f(u.size, Math.max(1.4, step * 1.02) * dpr); gl.uniform1f(u.jit, step * .18 * dpr);
    gl.uniform1f(u.rep, REP * dpr); gl.uniform1f(u.push, PUSH * dpr); dirty = true;
  };
  layout();

  // the name and line swap when the company in front changes
  let cur = -1;
  const title = (i) => {
    if (i === cur) return; const first = cur < 0; cur = i;
    const set = () => { const c = items[cur]; nameEl.textContent = c.name; lineEl.textContent = c.line; lineEl.style.color = c.color;
      countEl.innerHTML = `<b>${String(cur + 1).padStart(2, '0')}</b> / ${String(N).padStart(2, '0')}`; };
    if (first) { set(); return; }
    gsap.killTweensOf([nameEl, lineEl]);
    gsap.to([nameEl, lineEl], { y: -14, opacity: 0, duration: .16, ease: 'power1.in', onComplete: () => { set();
      gsap.fromTo([nameEl, lineEl], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .05, ease: 'expo.out' }); } });
  };

  let target = 0, p = 0;
  const st = ScrollTrigger.create({ trigger: run, start: 'top top', end: 'bottom bottom',
    snap: { snapTo: 1 / (N - 1), duration: { min: .25, max: .7 }, delay: .08, ease: 'power2.inOut' }, onUpdate: (s) => { target = s.progress * (N - 1); } });

  // the cursor: eased toward the pointer, and its hole opens and closes softly
  const mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, h: 0, th: 0 };
  const onMove = (e) => { const r = pin.getBoundingClientRect(); mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top; mouse.th = 1;
    if (mouse.x < -1e3) { mouse.x = mouse.tx; mouse.y = mouse.ty; } };
  const onLeave = () => { mouse.th = 0; };
  pin.addEventListener('pointermove', onMove); pin.addEventListener('pointerleave', onLeave);
  addEventListener('resize', layout);

  const tick = () => {
    const dp = target - p; p = Math.abs(dp) < .0005 ? target : p + dp * .14;
    const mx = mouse.tx - mouse.x, my = mouse.ty - mouse.y, mh = mouse.th - mouse.h;
    mouse.x += mx * .2; mouse.y += my * .2; mouse.h = Math.abs(mh) < .002 ? mouse.th : mouse.h + mh * .1;
    if (!dirty && dp === 0 && Math.abs(mx) + Math.abs(my) < .3 && mh === 0) return;   // nothing moved: keep the last frame
    dirty = false;
    title(Math.round(p));
    const a = Math.min(N - 1, Math.floor(p)), b = Math.min(N - 1, a + 1);
    if (pair !== a + '-' + b) { pair = a + '-' + b; put(bpA, S[a].pos); put(bcA, S[a].col); put(bpB, S[b].pos); put(bcB, S[b].col); }
    gl.uniform1f(u.f, p - a); gl.uniform1f(u.hov, mouse.h); gl.uniform2f(u.mouse, mouse.x * dpr, mouse.y * dpr);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, M);
  };
  gsap.ticker.add(tick);
  const entrance = gsap.from(nameEl.parentNode, { y: 24, opacity: 0, duration: 1, ease: 'expo.out', delay: .1 });

  return () => {
    gsap.ticker.remove(tick); gsap.ticker.remove(lr); st.kill(); entrance.kill(); gsap.killTweensOf([nameEl, lineEl]);
    pin.removeEventListener('pointermove', onMove); pin.removeEventListener('pointerleave', onLeave); removeEventListener('resize', layout);
    lenis.destroy(); if (window.__csLenis === lenis) delete window.__csLenis;
    gl.getExtension('WEBGL_lose_context')?.loseContext(); root.classList.remove('live'); root.insertBefore(head, headHome);
  };
}
