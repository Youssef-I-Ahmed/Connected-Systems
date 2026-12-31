// Home journey (from public/hero-lab/g-journey.html, where it is tuned): hero → the photo turns to dots → the dots
// draw the logo → the logo flies into the header → the rest build the services network → the camera tours it →
// every dot draws the mark once more and it settles into the footer's logo. One scene, one scroll.
// startJourney(root) resolves to a stop() function that undoes everything (listeners, tweens, pins, WebGL).
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { createJourney } from './journey-dots';
import { SERVICES } from './services';
import { mountTunePanel } from './tune-panel';
import { oneScroll } from '../one-scroll';
import { STANDARD as STD } from '../standard';
import { EVERY, iphoneLight, pass } from '../touch';

gsap.registerPlugin(ScrollTrigger, SplitText);

// ---- LENS: peel (after Active Theory's hover). Where the cursor passes, the photo smears along its motion like a liquid
// and its own dots peel off and fly the way the cursor went; then everything settles back.
// r      the trail's radius, as a share of the photo's width
// smear  how far the photo smears along the motion (share of the photo)
// fade   how much of the photo gives way where it peels (0 = none, 1 = all)
// push   how far the dots fly · lift: how far they come towards you · dot: their size
// density  how many of the photo's dots peel off (1 = about half where the trail is strong, 3 = nearly all)
// heal     how fast the trail heals (share per frame)
// To tune all of these live, open the home page with ?tune in the address (app/home/tune-panel.js).
const LENS = { r: 0.046, heal: 0.028, smear: 0.08, fade: 0.4, push: 0.305, lift: 0, dot: 1.75, density: 4 }; // tuned with ?tune
const STACKED = '(max-width: 600px), (max-aspect-ratio: 1/1)';
// stacked screens (phones, upright tablets): each name sits outside the pentagon, never on its lines: above the top node
// and the two upper corners, under the two lower corners
const SIDES_ST = ['top', 'top', 'bottom', 'bottom', 'top'];
// ---- HOLE: the circle the cursor opens in the dots (logo, network, end) ----
// r     its size: how far from the cursor the dots react (world units, × the scene scale). Was 0.38.
// push  how far they are pushed out = how big the empty middle is. Was 0.26.
const HOLE = { r: 0.6, push: 0.12 };
// ---- SCROLL: how long the scene is, and how it moves between stages ----
// length  the whole scene, in screen heights
//         (one scroll = one stage: the switch oneScroll in app/standard.ts, the stages are STOPS below)
// hold    the share of each service's scroll where the camera rests on it, so its card can be read; the rest is the move
// step    timeline time each service takes on the home page (1 = about one screen of scroll at length 11)
// swoop   how far the camera pulls back between two services · near: how far it stands from a service
const SCROLL = { length: 8.5, step: 0.6, hold: 0.45, swoop: 0.6, near: 5 };
// ---- AUTO: on screens without hover the hover plays by itself ----
// every  seconds between passes · trace: seconds one pass over the ∞ takes
// trail  the trail's radius and how far its dots fly, against the mouse's (a finger's trail is smaller, and stays on the ∞)
const AUTO = { every: EVERY, trace: pass(3.6) - 0.1, trail: 0.6, push: 0.5, heal: 0.016 }; // heal: slower, so more of the lap shows at once
// the lap itself: points along the middle of the building's band, in % of its box (PHOTOS.building), the same for every photo.
// Measured on the photos, because the building is no even ∞: its left ring is two arcs, and the front one reaches further out.
const BAND = [[50.5, 49], [44, 33], [38, 20], [31, 12.5], [24, 13.5], [19, 22], [14.5, 34.5], [7, 45], [3, 60], [4.5, 74], [10.5, 86], [20, 91], [30, 88], [38, 79], [45, 66], // left ring
  [50.5, 49], [55, 33], [61, 20], [68, 11], [75, 7.5], [83, 9.5], [90.5, 19], [95, 33], [96, 48], [94, 64], [88, 79], [80, 88], [73, 89.5], [66, 85], [59, 74], [54, 61]];         // right ring
// ---- PHOTOS: one per screen shape. building = where the ∞ sits in that photo (image uv), used to aim the scene ----
// The queries match journey.tsx, which restarts the scene when the screen crosses one (an iPad turning, say).
const TALL = STD.heroTop > 0; // the tall photos: the same pictures with a longer foreground, so the building can stand higher (zoom: their height against the first ones)
export const PHOTOS = [
  { media: '(max-aspect-ratio: 13/20)', ...(TALL ? { src: '/assets/hero-mobile-tall.webp', zoom: 1752 / 1472, building: { l: 0.276, r: 0.94, t: 0.4645, b: 0.6461 } } : { src: '/assets/hero-mobile.webp', building: { l: 0.276, r: 0.94, t: 0.614, b: 0.83 } }) }, // phones (the top of the sky cropped off)
  { media: '(max-aspect-ratio: 1/1)', ...(TALL ? { src: '/assets/hero-tablet-tall.webp', zoom: 1531 / 1448, building: { l: 0.276, r: 0.941, t: 0.467, b: 0.693 } } : { src: '/assets/hero-tablet.webp', building: { l: 0.276, r: 0.941, t: 0.597, b: 0.836 } }) }, // tablets upright, 3:4
  { media: 'all', src: '/assets/hero-original.jpg', building: { l: 0.277, r: 0.942, t: 0.245, b: 0.79 } },                       // wide screens
];
export const pickPhoto = () => PHOTOS.find((p) => matchMedia(p.media).matches);

export async function startJourney(root, { services: SV = false, lang = 'en' } = {}) {
  const doc = document.documentElement;
  const rtl = lang === 'ar', labelOf = (s) => (rtl ? s.linesAr : s.lines);   // in Arabic the card is on the right, so the camera keeps the node on the left
  const offs = [], tickers = [];
  const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); };
  let E = null, ctx = null, lenis = null, dead = false;
  // A refresh always starts from the top (layout.tsx and site.tsx turn the browser's own restoring off on every page).
  const stop = () => {
    dead = true;
    offs.forEach((f) => f()); tickers.forEach((f) => gsap.ticker.remove(f));
    if (ctx) ctx.revert();
    if (lenis) { lenis.destroy(); window.__csLenis = null; gsap.ticker.lagSmoothing(500, 33); }
    if (E) E.dispose();
    doc.classList.remove('jy-live', 'jy-static');
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { doc.classList.add('jy-static'); return stop; }

  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const stacked = () => matchMedia(STACKED).matches;
  const canvas = root.querySelector('.jy-gl'), pin = root.querySelector('.jy-pin');
  const brand = document.querySelector('.site-header .brand'), brandImg = brand.querySelector('img');
  const ft = document.querySelector('.ft'), ftMark = document.querySelector('.ft-mark');
  try {
    E = await createJourney({
      canvas, stacked, photoSrc: pickPhoto().src, building: pickPhoto().building, zoom: pickPhoto().zoom, markSrc: '/assets/mark.png',
      dotScale: 0.6, lensScale: 0.45, gridCols: [230, 420], lensDot: 0.55, trailR: LENS.r,
      // the building's top, in px from the top of the screen: heroTop of the part between the browser's bars (the pinned screen,
      // 100svh), and always clear of the button. Measured in the layout, so it holds while the page is scrolled
      topAt: TALL && !SV ? () => { let y = 0; const cta = root.querySelector('.jy-cta'); for (let e = cta; e && e !== pin; e = e.offsetParent) y += e.offsetTop;
        return Math.max(STD.heroTop * pin.clientHeight, y + cta.offsetHeight + 24); } : null,
      stackTop: () => root.querySelector(SV ? '.jy-top' : '.jy-cta').getBoundingClientRect().bottom + 28,
    });
  } catch (e) { console.error(e); doc.classList.add('jy-static'); return stop; } // no WebGL: the plain photo hero

  // phones: the address bar showing and hiding changes the height on every scroll; that is not a real resize, and rebuilding
  // the scene for it made everything jump. Only a new width, or a big change in height (rotating, a keyboard), counts.
  ScrollTrigger.config({ ignoreMobileResize: true });
  let lastW = innerWidth, lastH = innerHeight;
  on(window, 'resize', () => {
    if (!finePointer && innerWidth === lastW && Math.abs(innerHeight - lastH) < 200) return;
    lastW = innerWidth; lastH = innerHeight; dispatchEvent(new Event('jy-resize'));
  });
  lenis = new Lenis({ lerp: 0.08, smoothWheel: true }); window.__csLenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const lr = (t) => lenis.raf(t * 1000); gsap.ticker.add(lr); tickers.push(lr); gsap.ticker.lagSmoothing(0);

  const { PU, U, camera } = E;
  ctx = gsap.context(() => {
    const setLens = () => { PU.uLensMode.value = 3; PU.uHole.value = LENS.fade; PU.uSmear.value = LENS.smear; // 3 = peel
      U.uPush.value = LENS.push; U.uLift.value = LENS.lift; U.uLensDot.value = LENS.dot; U.uPeel.value = LENS.density;
      E.T.trailR = LENS.r * (finePointer ? 1 : AUTO.trail); E.T.heal = finePointer ? LENS.heal : AUTO.heal;
      if (!finePointer) U.uPush.value = LENS.push * AUTO.push;
      PU.uR.value = Math.min(E.L.Hw * 0.16, E.L.Ww * 0.2) * 0.45; };
    const setRR = () => { U.uRepelR.value = HOLE.r * U.uTS.value; U.uRepelK.value = HOLE.push; }; // the hole the cursor opens in the dots
    setLens(); setRR(); on(window, 'jy-resize', setLens); on(window, 'jy-resize', setRR);
    if (new URLSearchParams(location.search).has('tune')) offs.push(mountTunePanel(LENS, setLens));
    doc.classList.add('jy-live');

    // ---------- where the logo lands: the header's logo slot, in world units at z = 0 ----------
    function aimLogo() {
      const r = brandImg.getBoundingClientRect(), L = E.L;
      const away = new DOMMatrix(getComputedStyle(brand.parentElement).transform).m42 // the header may be hidden above the screen, or its logo folded away: aim at its place
        + (parseFloat(getComputedStyle(brand).translate.split(' ')[1]) || 0);
      U.uLogoTo.value.set(((r.left + r.width / 2) / L.W - 0.5) * L.Ww, (0.5 - (r.top - away + r.height / 2) / L.H) * L.Hw, 0);
      U.uLogoS.value = (r.width / L.W * L.Ww) / (E.LOGO_W * U.uTS.value);
    }
    const W3 = (p) => p.clone().multiplyScalar(U.uTS.value);
    const base = { pos: new THREE.Vector3(0, 0, 10), look: new THREE.Vector3(0, 0, 0) };
    let K = [];
    function buildKeys() {
      const ts = U.uTS.value, st = stacked();
      // stacked: the node sits above the card; a name above its node brings the node down the screen, so the name
      // stays clear of the SERVICES heading
      // phones held sideways: the node nearer the middle, so a name beside it on the right stays on the screen
      const sx = matchMedia('(max-height: 480px)').matches ? -0.8 : -1.45, side = rtl ? -0.72 : 1; // Arabic: nearer the middle, as the left-hand names run on to the left
      // short screens: a name under its node must end above the card, so the node goes further up. 0.95: from the node to the
      // bottom of its name; 6.4: the camera's distance
      const clearOfCard = (i) => {
        const card = root.querySelectorAll('.jy-card')[i], view = 2 * 6.4 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const top = card.offsetParent.getBoundingClientRect().top + card.offsetTop - canvas.getBoundingClientRect().top - 12;
        return 0.95 - (top / E.L.H - 0.5) * view;
      };
      const visit = (n, i) => {
        const w = W3(n), d = SIDES_ST[i] === 'top' ? 0.1 : Math.max(0.85, clearOfCard(i)), off = st ? new THREE.Vector3(0, -d * ts, 0) : new THREE.Vector3((!rtl && i > 2 ? -0.2 : side * sx) * ts, -0.15 * ts, 0); // the last two carry their names on the right: nearer the middle, or the screen's edge cuts them
        return { pos: w.clone().add(new THREE.Vector3(w.x * 0.12, w.y * 0.12 - (st ? d : 0.4) * ts, (st ? 6.4 : SCROLL.near) * ts)), look: w.clone().add(off) };
      };
      // stacked overview: the whole pentagon and its names with room to spare (10.6 units across the screen)
      const far = st ? { pos: new THREE.Vector3(0, -0.4 * ts, 10 * Math.max(1, 10.6 * ts / E.L.Ww)), look: new THREE.Vector3(0, -0.4 * ts, 0) } : base;
      K = [far, ...E.nodes.map(visit), far];
    }
    const relayout = () => { E.layout(); setLens(); setRR(); aimLogo(); buildKeys(); ScrollTrigger.refresh(); };
    on(window, 'jy-resize', relayout);
    document.fonts.ready.then(() => !dead && relayout());
    // the headline can take another line once its font is in: the building moves down with the button
    const copy = SV ? null : root.querySelector('.jy-copy');
    if (copy && TALL) { let was = copy.offsetHeight; const ro = new ResizeObserver(() => { if (dead || copy.offsetHeight === was) return; was = copy.offsetHeight; relayout(); }); ro.observe(copy); offs.push(() => ro.disconnect()); }
    aimLogo(); buildKeys();

    // the names beside each node (outward from the core; on phones, under the node): they fly in as dots and settle as solid
    // type; under the cursor a name turns back into dots, which give way around it
    const SIDES = ['top', 'left', 'left', 'right', 'right'];
    const DT = (() => {
      const group = new THREE.Group(); E.scene.add(group);
      const mats = [], boxes = []; // boxes: each name's corners (scene units, before the scale), for the hover
      const vs = `attribute vec3 aFrom; attribute float aD; uniform float uShow, uLit, uDpr, uRepel, uRR, uRK; uniform vec2 uMouse; varying float vA;
        void main(){ float k = smoothstep(aD, aD + .45, uShow); vec4 w = modelMatrix * vec4(mix(aFrom, position, k), 1.);
          float r = (1. - smoothstep(0., uRR, distance(w.xy, uMouse))) * uRepel; w.xy += normalize(w.xy - uMouse + 1e-4) * r * uRK * 1.08 * (.4 + aD);
          vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; gl_PointSize = (1.35 + uLit * .4) * uDpr * (10. / -mv.z); vA = k; }`;
      const fs = `uniform float uLit, uVis, uShow, uDots; varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          vec3 c = mix(vec3(.082,.118,.537), vec3(.18,.62,.82), uLit); gl_FragColor = vec4(c, smoothstep(.5, .2, d) * vA * .95 * uVis * max(uDots, 1. - uShow)); }`;
      // the solid name: the same type on a plane, shown once the dots have landed, hidden while it is in dots
      const svs = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
      const sfs = `uniform sampler2D uTex; uniform float uLit, uVis, uShow, uDots; varying vec2 vUv; void main(){
          vec3 c = mix(vec3(.082,.118,.537), vec3(.18,.62,.82), uLit);
          gl_FragColor = vec4(c, texture2D(uTex, vUv).a * uVis * smoothstep(.85, 1., uShow) * (1. - uDots)); }`;
      const clear = () => { group.children.forEach((p) => { p.geometry.dispose(); p.material.uniforms.uTex?.value.dispose(); p.material.dispose(); }); group.clear(); mats.length = 0; boxes.length = 0; };
      function build() {
        if (dead) return;
        clear();
        const st = stacked();
        SERVICES.forEach((s, i) => {
          const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), F = 72, LH = F * 1.15;
          const font = `600 ${F}px ${getComputedStyle(document.body).fontFamily}`, font2 = `600 ${F * 2}px ${getComputedStyle(document.body).fontFamily}`;
          let side = st ? SIDES_ST[i] : SIDES[i];
          x.font = font;
          const tw = Math.max(...labelOf(s).map((l) => x.measureText(l).width)) * (st ? 0.0024 : 0.0019);
          const persp = 10 / (10 - E.nodes[i].z * U.uTS.value); // nodes nearer the camera spread wider on screen
          const half = E.L.Ww / 2 / U.uTS.value / persp - 0.2, nx = E.nodes[i].x;
          if ((side === 'left' && nx - 0.45 - tw < -half) || (side === 'right' && nx + 0.45 + tw > half)) side = 'bottom'; // no room beside it
          const w = Math.ceil(Math.max(...labelOf(s).map((l) => x.measureText(l).width))) + 8;
          c.width = w; c.height = Math.ceil(LH * labelOf(s).length + F * (rtl ? 0.8 : 0.3));
          x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#000';
          x.textAlign = side === 'left' ? 'right' : side === 'right' ? 'left' : 'center';
          const ax = side === 'left' ? w - 4 : side === 'right' ? 4 : w / 2;
          labelOf(s).forEach((l, k) => x.fillText(l, ax, F * 0.15 + LH * (k + 0.5)));
          // stacked (phones, upright tablets): as large as fits — at most 80% of what the camera sees at the node, 6.4 away
          const seen = 2 * 6.4 * Math.tan(THREE.MathUtils.degToRad(E.camera.fov / 2)) * (E.L.W / E.L.H);
          const px = x.getImageData(0, 0, c.width, c.height).data, U2 = st ? Math.min(0.0024, 0.7 * seen / c.width) : 0.0019, pos = [], from = [], dl = [];
          const n = E.nodes[i], Wd = c.width * U2, Hd = c.height * U2;
          // the upper corners' lines climb towards the top node: their names sit a little higher, off those lines
          const corner = st && side === 'top' && i > 0, gap = corner ? 0.6 : 0.45;
          const ox = side === 'right' ? n.x + gap : side === 'left' ? n.x - gap - Wd : n.x - Wd / 2;
          const oy = side === 'top' ? n.y + gap + Hd / 2 : side === 'bottom' ? n.y - gap - Hd / 2 : n.y;
          for (let yy = 0; yy < c.height; yy += 2) for (let xx = 0; xx < c.width; xx += 2) {
            if (px[(yy * c.width + xx) * 4 + 3] < 120) continue;
            pos.push(ox + xx * U2, oy + (c.height / 2 - yy) * U2, n.z);
            from.push(n.x + (Math.random() - 0.5) * 0.5, n.y + (Math.random() - 0.5) * 0.5, n.z); dl.push(Math.random() * 0.5);
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFrom', new THREE.Float32BufferAttribute(from, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dl, 1));
          const sh = { uShow: { value: 0 }, uVis: { value: 0 }, uLit: { value: 0 }, uDots: { value: 0 } };
          const m = new THREE.ShaderMaterial({ uniforms: { ...sh, uDpr: { value: E.renderer.getPixelRatio() }, uMouse: PU.uMouse, uRepel: U.uRepel, uRR: U.uRepelR, uRK: U.uRepelK }, vertexShader: vs, fragmentShader: fs, transparent: true, depthTest: false, depthWrite: false });
          const pts = new THREE.Points(g, m); pts.renderOrder = 3; group.add(pts); mats.push(sh);
          // the solid name, drawn twice as large for sharp edges, on a plane exactly where its dots land
          const c2 = document.createElement('canvas'), x2 = c2.getContext('2d'); c2.width = c.width * 2; c2.height = c.height * 2;
          x2.font = font2; x2.textBaseline = 'middle'; x2.fillStyle = '#000'; x2.textAlign = x.textAlign;
          labelOf(s).forEach((l, k) => x2.fillText(l, ax * 2, (F * 0.15 + LH * (k + 0.5)) * 2));
          const tex = new THREE.CanvasTexture(c2); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = E.renderer.capabilities.getMaxAnisotropy(); // mipmaps: from far away the type stays solid, not thinned out
          const sm = new THREE.ShaderMaterial({ uniforms: { ...sh, uTex: { value: tex } }, vertexShader: svs, fragmentShader: sfs, transparent: true, depthTest: false, depthWrite: false });
          const plane = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Hd), sm); plane.position.set(ox + Wd / 2, oy, n.z); plane.renderOrder = 3; group.add(plane);
          boxes.push([new THREE.Vector3(ox, oy - Hd / 2, n.z), new THREE.Vector3(ox + Wd, oy + Hd / 2, n.z)]);
        });
      }
      document.fonts.ready.then(build); on(window, 'jy-resize', build); offs.push(clear);
      // stacked: the screen is only as wide as one name, so a name shows while the camera is at its node and is gone before the
      // screen's edge can cut it; in the overview (0 and 6) all five show. `at`: where the camera is on the tour
      const inView = (at, i) => 1 - THREE.MathUtils.smoothstep(Math.min(Math.abs(at - i - 1), at, 6 - at), 0.03, 0.12);
      return { boxes, frame(net, cur, hot, at) {
        group.scale.setScalar(U.uTS.value);
        const st = stacked();
        mats.forEach((m, i) => { m.uVis.value = net * (st ? inView(at, i) : 1); m.uShow.value += ((net > 0.95 ? 1 : 0) - m.uShow.value) * 0.06; m.uLit.value += ((i === cur || i === hot ? 1 : 0) - m.uLit.value) * 0.1;
          m.uDots.value += ((i === hot ? 1 : 0) - m.uDots.value) * 0.12; });
      } };
    })();

    // pulses on the network: small ones always moving, and the signal that carries you between services
    const PN = 30, pp = new Float32Array((PN + 1) * 3), pSize = new Float32Array(PN + 1).fill(5); pSize[PN] = 16;
    const pulses = Array.from({ length: PN }, () => ({ e: (Math.random() * 10) | 0, t: Math.random(), v: 0.12 + Math.random() * 0.2 }));
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
    pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    const PL = { uDpr: { value: E.renderer.getPixelRatio() }, uMain: { value: 0 }, uShow: { value: 0 } };
    const pulseMat = new THREE.ShaderMaterial({
      uniforms: PL, transparent: true, depthWrite: false, depthTest: false,
      vertexShader: `attribute float aSize; uniform float uDpr, uMain; varying float vMain;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
          vMain = step(10., aSize); gl_PointSize = aSize * uDpr * (6. / -mv.z) * (vMain > .5 ? uMain : 1.); }`,
      fragmentShader: `uniform float uShow; varying float vMain; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          vec3 col = mix(vec3(.337,.812,.949), vec3(1.), smoothstep(.25, 0., d) * .8);
          gl_FragColor = vec4(col, smoothstep(.5, .15, d) * uShow * (vMain > .5 ? 1. : .8)); }`,
    });
    const pulsePts = new THREE.Points(pg, pulseMat);
    pulsePts.renderOrder = 2; E.scene.add(pulsePts);
    offs.push(() => { pg.dispose(); pulseMat.dispose(); });

    // ---------- pointer: lens on the photo; everywhere else the dots give way; on the network, hover lights a service, click flies there ----------
    let hot = -1;
    const S = { tour: 0 };
    const v = new THREE.Vector3();
    const screenOf = (p) => { v.copy(p).project(camera); return [(v.x * 0.5 + 0.5) * E.L.W, (-v.y * 0.5 + 0.5) * E.L.H]; };
    const netOn = () => U.uMorph.value > 1.85;
    // The pointer only says how present it is (HP). Each frame, the scroll decides how much of that goes to the hero's
    // peel hover and how much to the dots' repel hole, so the two hand over smoothly instead of switching at a point.
    const HP = { hover: 0, repel: 0 };
    // the peel belongs to the photo: it is gone by the time the photo has turned to dots, and the hole takes over
    const heroK = () => { if (SV) return 0; const x = gsap.utils.clamp(0, 1, (U.uIso.value - 0.05) / 0.55); return 1 - x * x * (3 - 2 * x); };
    const presence = (val, d = 0.4) => gsap.to(HP, { hover: val, repel: val, duration: d, overwrite: true });
    if (!finePointer && STD.touchTap) on(window, 'pointerdown', (e) => { if (heroK() > 0.5) return; E.pointerTo(e.clientX, e.clientY);
      gsap.timeline().to(HP, { repel: 1, duration: 0.25, overwrite: true }).to(HP, { repel: 0, duration: 1.2 }, 0.6); });
    if (finePointer) {
      on(window, 'pointermove', (e) => {
        E.pointerTo(e.clientX, e.clientY);
        presence(1);
        hot = -1; if (netOn() && U.uEnd.value < 0.5) E.nodes.forEach((n, i) => { const [sx, sy] = screenOf(W3(n)); if (Math.hypot(sx - e.clientX, sy - e.clientY) < 56) hot = i;
          const b = DT.boxes[i]; if (!b) return; // or over its name
          const [x0, y0] = screenOf(W3(b[0])), [x1, y1] = screenOf(W3(b[1]));
          if (e.clientX > Math.min(x0, x1) - 8 && e.clientX < Math.max(x0, x1) + 8 && e.clientY > Math.min(y0, y1) - 8 && e.clientY < Math.max(y0, y1) + 8) hot = i; });
        canvas.classList.toggle('hot', hot >= 0);
      });
      on(document, 'pointerleave', () => { hot = -1; presence(0, 0.8); });
      canvas.style.pointerEvents = 'auto';
      on(canvas, 'click', () => {
        if (hot < 0) return;
        const s = st.scrollTrigger, y = s.start + (s.end - s.start) * ((TOUR + (hot + 1) * G) / st.duration());
        lenis.scrollTo(y, { duration: 1.4 });
      });
    }

    // ---------- intro ----------
    // Services page: no photo. The dots gather into the mark, then open into the network, and the heading comes in.
    if (SV) PU.uAlpha.value = 0;
    const intro = SV ? gsap.timeline()
      .to(U.uIso, { value: 1, duration: 0.9, ease: 'power1.out' }, 0)
      .to(U.uMorph, { value: 1, duration: 1.6, ease: 'power1.inOut' }, 0)
      .to(U.uMorph, { value: 2, duration: 1.5, ease: 'power1.inOut' }, 1.9)
      .to(U.uLogoFade, { value: 1, duration: 0.7 }, 2.1)
      .fromTo('.jy-top', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out' }, 2.6)
      : null;
    const split = SV ? null : new SplitText(root.querySelector('h1'), { type: 'lines', linesClass: 'line', mask: 'lines' });
    const heroIntro = SV ? null : gsap.timeline({ defaults: { ease: 'expo.out' } })
      .to(PU.uReveal, { value: 1, duration: 1.6, ease: 'power3.inOut' }, 0)
      .from(split.lines, { yPercent: 110, duration: 1.1, stagger: 0.09 }, 0.3)
      .from('.jy-sub, .jy-cta > *', { y: 12, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, 0.6);
    // touch screens (phones, tablets, anything without hover): every few seconds an unseen cursor traces the ∞ over
    // the building, so the hover happens on its own. Only while the photo is on screen and the page is in front.
    if (!SV && !finePointer && AUTO.every) {
      const trace = () => {
        if (dead || document.hidden || heroK() < 0.5) return;
        // one whole lap along the band at an even pace, starting and ending where the two rings cross, so the fade in and
        // out land there and both rings are drawn all the way round
        const r = E.buildingRect(), w = r.r - r.l, h = r.b - r.t;
        const lap = new THREE.CatmullRomCurve3(BAND.map(([x, y]) => new THREE.Vector3(r.l + w * x / 100, r.t + h * y / 100, 0)), true);
        const at = (t) => { lap.getPointAt(t, v); E.pointerTo(v.x, v.y); };
        const o = { t: 0 }; at(0);
        gsap.timeline()
          .to(HP, { hover: 1, duration: 0.15 })
          .to(o, { t: 1, duration: AUTO.trace, ease: 'none', onUpdate: () => { if (!dead) at(o.t); } }, 0)
          .to(HP, { hover: 0, duration: 0.5 });
      };
      heroIntro.add(trace, 1.8);
      const iv = setInterval(trace, AUTO.every * 1000); offs.push(() => clearInterval(iv));
    }

    // ---------- the one scroll ----------
    const TOUR = SV ? 0 : 2.85, G = SV ? 1 : SCROLL.step; // G: time per service (the Services page keeps its own) // timeline time where the services tour starts
    // the tour rests on each service for SCROLL.hold of its scroll, and moves in the rest
    const holdEase = (p) => { const x = p * 6, k = Math.min(5, Math.floor(x)), h = SCROLL.hold;
      return (k + gsap.utils.clamp(0, 1, (x - k - h / 2) / (1 - h))) / 6; };
    const st = gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + lastH * (SV ? 4.5 : SCROLL.length), pin: true, scrub: 1, invalidateOnRefresh: true } });
    const one = finePointer ? STD.oneScroll.desktop : STD.oneScroll.touch, CAP = one ? 0.36 : 0.6; // one scroll per stage: "Look closer" is a stage of its own, so it comes while the building still stands
    if (SV) st.to(S, { tour: 6, duration: 6, ease: holdEase }, 0)                                         // Services page: only the tour and the close
      .to(['.jy-top', '.jy-panel'], { autoAlpha: 0, duration: 0.3 }, 6.05)
      .to(U.uEnd, { value: 1, duration: 1.2, ease: 'power1.inOut' }, 6.15)
      .to({}, { duration: 0.5 }, 7.35);
    else st.to('.jy-copy', { y: -50, autoAlpha: 0, filter: 'blur(6px)', duration: 0.5, ease: 'power2.in' }, 0)
      .to('.jy-wash', { autoAlpha: 0, duration: 0.4 }, 0)
      .to(U.uIso, { value: 1, duration: 0.5 }, 0.12)                                   // only the building stays, as dots
      .to(PU.uAlpha, { value: 0, duration: 0.55, ease: 'power1.inOut' }, 0.15)
      .fromTo('.jy-caption .c1', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.3 }, CAP)
      .to('.jy-caption .c1', { autoAlpha: 0, y: -24, duration: 0.25 }, 2.05)
      // the logo's dots leave the building and fly straight into the header's mark: no big logo on the way
      // one tween, not two that overlap (they fought each other under the scrub and jumped): 0→1 the logo, 1→2 the network
      .to(U.uMorph, { value: 2, duration: 2.4, ease: 'power1.inOut' }, 0.25)
      .to(U.uLogoT, { value: 1, duration: 1.4, ease: 'power2.inOut' }, 0.3)
      .to(brand, { autoAlpha: 1, duration: 0.15 }, 1.6)
      .to(U.uLogoFade, { value: 1, duration: 0.15 }, 1.7)
      .fromTo('.jy-top', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.3, immediateRender: false }, 2.45)
      .to(S, { tour: 6, duration: 6 * G, ease: holdEase }, TOUR)                                       // the services tour
      .to(['.jy-top', '.jy-panel'], { autoAlpha: 0, duration: 0.3 }, TOUR + 6 * G + 0.05)
      .to(U.uEnd, { value: 1, duration: 1.2, ease: 'power1.inOut' }, TOUR + 6 * G + 0.15)  // the whole network gathers into one big mark
      .to({}, { duration: 0.5 }, TOUR + 6 * G + 1.35);

    // ---------- the footer: the mark comes down and settles into the footer's logo ----------
    if (ft && ftMark) gsap.timeline({ scrollTrigger: { trigger: document.querySelector('.ft-line'), start: 'top bottom', end: () => '+=' + ft.offsetHeight, scrub: 0.6, invalidateOnRefresh: true } })
      .to(U.uEndT, { value: 1, duration: 1, ease: 'power2.inOut' }, 0)                    // the big mark settles into the footer's
      .to(U.uEndFade, { value: 1, duration: 0.12 }, 0.98)
      .to(ftMark, { opacity: 1, duration: 0.12 }, 0.96);
    function aimEnd() {
      if (!ftMark) return;
      const r = ftMark.getBoundingClientRect(), L = E.L;
      U.uEndTo.value.set(((r.left + r.width / 2) / L.W - 0.5) * L.Ww, (0.5 - (r.top + r.height / 2) / L.H) * L.Hw, 0);
      U.uEndS.value = (r.width / L.W * L.Ww) / (E.LOGO_W * U.uTS.value);
    }
    // ---------- stages: one scroll moves you one stage, gliding there ----------
    // timeline times: hero, "Look closer", network (the logo flies into the header on the way), each service, the big mark, the end (then the footer, where it settles into the footer's mark)
    const STOPS = SV ? [0, 1, 2, 3, 4, 5, 7.35] : [0, 0.68, 2.75, ...[1, 2, 3, 4, 5].map((k) => TOUR + k * G), TOUR + 6 * G + 1.35];
    offs.push(oneScroll(lenis, () => { const s = st.scrollTrigger; return STOPS.map((t) => s.start + (s.end - s.start) * (t / st.duration())); },
      (a, b) => { const k = Math.max(a, b); return SV ? 1.2 : [0, 1.1, 1.8][k] || 1.2; })); // to the network is the longest way
    ScrollTrigger.refresh();

    // ---------- every frame ----------
    const cards = gsap.utils.toArray('.jy-card'), count = root.querySelector('.jy-count b');
    const ease = (f) => { const g = gsap.utils.clamp(0, 1, (f - 0.18) / 0.64); return g * g * (3 - 2 * g); };
    const P = new THREE.Vector3(), Lk = new THREE.Vector3();
    let shown = -2, seenY = -1, movedAt = 0, skipped = 0;
    const light = iphoneLight();
    const tick = (time, dt) => {
      if (light) { // iPhones: every frame while the page scrolls and half a second after, then every second one
        if (scrollY !== seenY) { seenY = scrollY; movedAt = time; }
        if (time - movedAt > 0.5 && !skipped) { skipped = dt; return; }
        dt += skipped; skipped = 0;
      }
      // past the footer the scene is gone: skip the frame
      if (U.uEndFade.value > 0.999) { canvas.style.visibility = 'hidden'; return; }
      canvas.style.visibility = '';
      const hk = heroK(); PU.uHover.value = HP.hover * hk; U.uRepel.value = HP.repel * (1 - hk);
      const t = gsap.utils.clamp(0, 5.9999, S.tour), seg = Math.floor(t), f = ease(t - seg);
      if (S.tour > 0.0001) {
        const a = K[seg], b = K[seg + 1];
        P.lerpVectors(a.pos, b.pos, f); Lk.lerpVectors(a.look, b.look, f);
        P.z += Math.sin(f * Math.PI) * (seg === 0 || seg === 5 ? 0 : SCROLL.swoop * U.uTS.value);
        const e = U.uEnd.value; P.lerp(base.pos, e); Lk.lerp(base.look, e);
      } else {
        // the camera waits until the logo has handed over to the header's (uLogoFade, done by uMorph ≈ 1.55): moving it
        // earlier carried the landed logo off the header's, and phones showed two logos
        const m = gsap.utils.clamp(0, 1, (U.uMorph.value - 1.6) / 0.4), k = m * m * (3 - 2 * m); P.lerpVectors(base.pos, K[0].pos, k); Lk.lerpVectors(base.look, K[0].look, k);
      }
      camera.position.copy(P); camera.lookAt(Lk);

      const net = gsap.utils.clamp(0, 1, (U.uMorph.value - 1.7) / 0.3) * (1 - U.uEnd.value);
      const cur = S.tour > 0.0001 ? (() => { const a = f < 0.5 ? seg - 1 : seg; return a >= 0 && a < 5 ? a : -1; })() : -1;
      const end = seg === 5 && f > 0.5;
      aimEnd(); DT.frame(net, cur, hot, S.tour > 0.0001 ? seg + f : 0);
      const N = U.uLitN.value, Ed = U.uLitE.value;
      for (let k = 0; k < 6; k++) {
        const goal = (cur >= 0 && k === cur + 1) || k - 1 === hot ? 1 : end ? 0.5 : 0;
        N[k] += (goal - N[k]) * 0.08;
      }
      for (let e = 0; e < 10; e++) {
        let goal = end ? 0.7 : 0;
        if (cur >= 0 && e === cur) goal = 1;
        if (seg >= 1 && seg <= 4 && e === 5 + (seg - 1) && f > 0.05 && f < 0.95) goal = 1;
        Ed[e] += (goal - Ed[e]) * 0.1;
      }
      const arr = pg.attributes.position.array, ts = U.uTS.value;
      pulses.forEach((p, i) => { p.t += p.v * dt / 1000; if (p.t > 1) { p.t = 0; p.e = (Math.random() * 10) | 0; }
        const [ea, eb] = E.edges[p.e]; v.lerpVectors(E.all[ea], E.all[eb], p.t).multiplyScalar(ts); arr.set([v.x, v.y, v.z], i * 3); });
      if (seg >= 1 && seg <= 4 && S.tour > 0) { v.lerpVectors(E.nodes[seg - 1], E.nodes[seg], f).multiplyScalar(ts); PL.uMain.value = Math.sin(f * Math.PI); }
      else { v.copy(E.hub).multiplyScalar(ts); PL.uMain.value = 0; }
      arr.set([v.x, v.y, v.z], PN * 3); pg.attributes.position.needsUpdate = true;
      PL.uShow.value = net;

      if (cur !== shown) { // the card and the counter follow the tour
        if (shown >= 0) gsap.to(cards[shown], { autoAlpha: 0, y: -16, duration: 0.3, overwrite: true });
        if (cur >= 0) { gsap.fromTo(cards[cur], { y: 16 }, { autoAlpha: 1, y: 0, duration: 0.4, delay: 0.1, overwrite: true }); count.textContent = SERVICES[cur].n; }
        shown = cur;
      }
      if (cur < 0) count.textContent = seg >= 5 ? '05' : '01';
      E.points.rotation.y = 0;
      E.frame(time);
    };
    gsap.ticker.add(tick); tickers.push(tick);
  }, root);

  return stop;
}
