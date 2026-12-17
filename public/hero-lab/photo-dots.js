// Connected Systems · hero lab · the building render as a photo plane + a field of dots sampled from it.
// The dots sit exactly on the photo's pixels, so the page can swap between "photo" and "made of dots",
// break the photo apart, and re-form the dots into the ∞ or the services network.
// Classic script (not a module) so it also loads when the page is opened from disk.
// Pages set window.THREE from their own module before calling PhotoDots.create().
(function () {

const IMG = { w: 2048, h: 1152 };
const IMG_A = IMG.w / IMG.h;
const BUILDING = { l: 0.277, r: 0.942, t: 0.245, b: 0.79 }; // the ∞ building, in image uv

function curvePoint(t, out) {
  const s = Math.sin(t), c = Math.cos(t), k = 1 + s * s;
  let x = 1.7 * c / k, y = 1.7 * s * c / k;
  const big = x > 0 ? 1.14 : 0.94; x *= big; y *= big * 1.08;
  return out.set(x, y, 0.22 * s);
}

const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

async function createPhotoDots({ canvas, stacked, stackTop }) {
  const THREE = window.THREE;
  const img = await loadImage(await CS.heroSrc());
  // the logo itself, embedded as a data URL so its pixels can be read on file:// too
  if (!window.CS_MARK_DATA) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'assets/mark-data.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
  const mark = await loadImage(window.CS_MARK_DATA);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const dpr = renderer.getPixelRatio();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  const tex = new THREE.Texture(img);
  tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;

  // ---------- photo plane ----------
  const PU = {
    uTex: { value: tex }, uAlpha: { value: 1 }, uMouse: { value: new THREE.Vector2(99, 99) },
    uR: { value: 0.75 }, uHover: { value: 0 }, uHole: { value: 0.86 }, uReveal: { value: 0 },
    uRing: { value: 1 }, uTime: { value: 0 }, uClip: { value: 1e3 },
  };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: PU, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; varying vec2 vW;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; uniform vec2 uMouse; uniform float uAlpha, uR, uHover, uHole, uReveal, uRing, uTime, uClip;
      varying vec2 vUv; varying vec2 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){
        if (vW.y > uClip) discard;
        vec3 col = texture2D(uTex, vUv).rgb;
        float d = distance(vW, uMouse);
        float lens = (1. - smoothstep(uR * .8, uR, d)) * uHover;
        float ring = (smoothstep(uR * .97, uR, d) - smoothstep(uR, uR * 1.03, d)) * uHover * uRing;
        float edge = vUv.y - (1.25 - uReveal * 1.3) + noise(vUv * 8.) * .12;
        float rv = smoothstep(-.04, .04, edge);
        float a = uAlpha * (1. - lens * uHole) * rv;
        col = mix(col, vec3(.337,.812,.949), ring * .9);
        gl_FragColor = vec4(col, max(a, ring * uAlpha * rv));
      }`,
  }));
  plane.renderOrder = 0;
  scene.add(plane);

  // ---------- dots ----------
  const small = innerWidth < 760;
  const cols = small ? 150 : 250, rows = Math.round(cols / IMG_A);
  const N = cols * rows;
  const cv = document.createElement('canvas'); cv.width = cols; cv.height = rows;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, cols, rows);
  const px = cx.getImageData(0, 0, cols, rows).data;

  const aUV = new Float32Array(N * 2), aColor = new Float32Array(N * 3), aRand = new Float32Array(N * 4);
  // logo mask: every opaque pixel of the mark is a place a dot can land, with its own shade
  const mw = mark.naturalWidth, mh = mark.naturalHeight;
  const mc = document.createElement('canvas'); mc.width = mw; mc.height = mh;
  const mctx = mc.getContext('2d', { willReadFrequently: true }); mctx.drawImage(mark, 0, 0);
  const mp = mctx.getImageData(0, 0, mw, mh).data, maskIdx = [];
  for (let q = 0; q < mw * mh; q++) if (mp[q * 4 + 3] > 150) maskIdx.push(q);
  const LOGO_W = 5.2, LOGO_H = LOGO_W * mh / mw;
  const aBC = new Float32Array(N * 3);
  const aB = new Float32Array(N * 3), aC = new Float32Array(N * 3), aS = new Float32Array(N * 3);
  const P = new THREE.Vector3(), Pn = new THREE.Vector3(), T = new THREE.Vector3(), Wv = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hub = new THREE.Vector3(0, -0.1, 0);
  const nodes = [0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + i * (Math.PI * 2 / 5) + Math.PI; return new THREE.Vector3(Math.cos(a) * 3.1, Math.sin(a) * 1.75 - 0.1, Math.sin(i * 1.7) * 0.6); });
  const edges = []; nodes.forEach((n, i) => { edges.push([hub, n]); edges.push([n, nodes[(i + 1) % 5]]); });

  for (let j = 0, i = 0; j < rows; j++) for (let k = 0; k < cols; k++, i++) {
    aUV[i * 2] = (k + 0.5) / cols - 0.5; aUV[i * 2 + 1] = 0.5 - (j + 0.5) / rows;
    const o = (j * cols + k) * 4;
    aColor.set([px[o] / 255, px[o + 1] / 255, px[o + 2] / 255], i * 3);
    aRand.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    // ∞ target: a pixel of the logo, so the dots draw the mark exactly
    const q = maskIdx[(Math.random() * maskIdx.length) | 0], qx = q % mw, qy = (q / mw) | 0;
    const r8 = mp[q * 4] / 255, g8 = mp[q * 4 + 1] / 255, b8 = mp[q * 4 + 2] / 255;
    aBC.set([r8, g8, b8], i * 3);
    const shade = 0.299 * r8 + 0.587 * g8 + 0.114 * b8;
    aB.set([((qx + Math.random()) / mw - 0.5) * LOGO_W, (0.5 - (qy + Math.random()) / mh) * LOGO_H + 0.1, (shade - 0.3) * 0.5 + rnd(-0.03, 0.03)], i * 3);
    // network target
    if (Math.random() < 0.62) {
      const e = edges[(Math.random() * edges.length) | 0]; v.copy(e[0]).lerp(e[1], Math.random());
      aC.set([v.x + rnd(-0.03, 0.03), v.y + rnd(-0.03, 0.03), v.z + rnd(-0.03, 0.03)], i * 3);
    } else {
      const c = Math.random() < 0.2 ? hub : nodes[(Math.random() * 5) | 0];
      const rad = (c === hub ? 0.42 : 0.34) * Math.cbrt(Math.random());
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      aC.set([c.x + rad * Math.sin(ph) * Math.cos(th), c.y + rad * Math.sin(ph) * Math.sin(th), c.z + rad * Math.cos(ph)], i * 3);
    }
    // scatter: a loose shell (normalised, scaled in the shader)
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), r = 0.75 + Math.random() * 0.35;
    aS.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.8, r * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aUV', new THREE.BufferAttribute(aUV, 2));
  geo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(aRand, 4));
  geo.setAttribute('aB', new THREE.BufferAttribute(aB, 3));
  geo.setAttribute('aBC', new THREE.BufferAttribute(aBC, 3));
  geo.setAttribute('aC', new THREE.BufferAttribute(aC, 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(aS, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);

  const U = {
    uPlaneSize: { value: new THREE.Vector2(1, 1) }, uPlaneCenter: { value: new THREE.Vector2() },
    uMouse: PU.uMouse, uR: PU.uR, uHover: PU.uHover, uClip: PU.uClip,
    uDots: { value: 0 }, uLensDots: { value: 1 }, uPush: { value: 0.18 }, uLift: { value: 0.6 },
    uMorph: { value: 0 }, uAssemble: { value: 1 }, uScatter: { value: 0 }, uBox: { value: new THREE.Vector3(4, 3, 3) }, uBoxC: { value: new THREE.Vector3() },
    uSpin: { value: 0 }, uTime: PU.uTime, uPx: { value: 4 }, uDpr: { value: dpr }, uTint: { value: 1 }, uTS: { value: 1 },
    uOpacity: { value: 1 },
  };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec2 aUV; attribute vec3 aColor; attribute vec4 aRand; attribute vec3 aB; attribute vec3 aBC; attribute vec3 aC; attribute vec3 aS;
      uniform vec2 uPlaneSize, uPlaneCenter, uMouse; uniform vec3 uBox, uBoxC;
      uniform float uClip, uR, uHover, uDots, uLensDots, uPush, uLift, uMorph, uAssemble, uScatter, uSpin, uTime, uPx, uDpr, uTint, uTS;
      varying vec3 vCol; varying float vVis;
      void main(){
        vec3 base = vec3(aUV * uPlaneSize + uPlaneCenter, 0.);
        float dly = aRand.x * .45;
        float as = smoothstep(dly, dly + .55, uAssemble);
        float sp = uSpin + uTime * .05;
        vec3 s = aS * uBox; s.xz = mat2(cos(sp), -sin(sp), sin(sp), cos(sp)) * s.xz; s += uBoxC;
        vec3 p = mix(s, base, as);
        float m1 = smoothstep(dly, dly + .55, clamp(uMorph, 0., 1.));
        float m2 = smoothstep(dly, dly + .55, clamp(uMorph - 1., 0., 1.));
        p = mix(mix(p, aB * uTS, m1), aC * uTS, m2);
        float fly = m1 * (1. - m1) + m2 * (1. - m2) + as * (1. - as);
        p += vec3(sin(uTime * 1.3 + aRand.y * 40.), cos(uTime * 1.1 + aRand.z * 40.), sin(uTime * .9 + aRand.w * 40.)) * fly * 1.2;
        p += vec3(sin(uTime * .6 + aRand.z * 6.28), cos(uTime * .7 + aRand.y * 6.28), 0.) * .015 * (m1 + (1. - as));

        // the lens: dots surface under the cursor and part around it
        float d = distance(base.xy, uMouse);
        float lens = (1. - smoothstep(uR * .8, uR, d)) * uHover * (1. - m1) * as;
        vec2 dir = normalize(base.xy - uMouse + 1e-4);
        p.xy += dir * lens * uPush * (.4 + aRand.y);
        p.z += lens * uLift * aRand.z;

        p.y += uScatter * (aRand.y - .3) * 6.; p.z += uScatter * aRand.z * 4.;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;

        float lum = dot(aColor, vec3(.299, .587, .114));
        float halftone = .5 + .95 * (1. - lum);           // darker pixel, bigger dot
        float sz = uPx * mix(halftone, .55, max(m1, 1. - as)) * (1. + lens * .3) * (1. + .35 * m1 * (1. - m2));
        gl_PointSize = sz * uDpr * (10. / -mv.z);

        vec3 brand = aRand.w > .9 ? vec3(.337,.812,.949) : vec3(.082,.118,.537);
        brand = mix(brand, aBC, m1 * (1. - m2));          // in the ∞ the dots wear the logo's own shading
        vCol = mix(aColor, brand, max(m1, 1. - as) * uTint);
        vVis = clamp(max(uDots, lens * uLensDots), 0., 1.) * (1. - uScatter);
        vVis *= max(step(base.y, uClip), max(m1, 1. - as));
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity; varying vec3 vCol; varying float vVis;
      void main(){
        if (vVis < .01) discard;
        float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(vCol, smoothstep(.5, .3, d) * vVis * uOpacity);
      }`,
  }));
  points.renderOrder = 1;
  scene.add(points);

  // ---------- layout ----------
  const L = { W: 1, H: 1, Hw: 1, Ww: 1, planeW: 1, planeH: 1, cx: 0, cy: 0 };
  function layout() {
    L.W = innerWidth; L.H = innerHeight;
    renderer.setSize(L.W, L.H, false);
    camera.aspect = L.W / L.H; camera.updateProjectionMatrix();
    L.Hw = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); L.Ww = L.Hw * camera.aspect;
    const st = stacked();
    if (!st) {
      L.planeH = Math.max(L.Hw, L.Ww / IMG_A); L.planeW = L.planeH * IMG_A;
      const slack = (L.planeW - L.Ww) / 2;
      L.cx = THREE.MathUtils.clamp(-(0.6 - 0.5) * L.planeW, -slack, slack); L.cy = 0;
    } else {
      // copy first, the building fills what is left below it
      const yTop = (0.5 - (stackTop ? stackTop() : L.H * 0.45) / L.H) * L.Hw;
      const regionH = yTop + L.Hw / 2;
      L.planeH = Math.max(regionH, (L.Ww * 1.3) / IMG_A); L.planeW = L.planeH * IMG_A;
      const slack = (L.planeW - L.Ww) / 2;
      L.cx = THREE.MathUtils.clamp(-(0.6 - 0.5) * L.planeW, -slack, slack);
      L.cy = -L.Hw / 2 + L.planeH / 2;
      PU.uClip.value = yTop;
    }
    if (!st) PU.uClip.value = 1e3;
    plane.scale.set(L.planeW, L.planeH, 1); plane.position.set(L.cx, L.cy, 0);
    U.uPlaneSize.value.set(L.planeW, L.planeH); U.uPlaneCenter.value.set(L.cx, L.cy);
    U.uPx.value = (L.planeW / cols) * (L.H / L.Hw);
    U.uTS.value = Math.min(1, L.Ww / 7.4);
    if (!st) { U.uBox.value.set(L.Ww * 0.3, L.Hw * 0.36, 2.2); U.uBoxC.value.set(L.Ww * 0.2, -L.Hw * 0.02, 0); }
    else { const yTop = PU.uClip.value, h = yTop + L.Hw / 2; U.uBox.value.set(L.Ww * 0.42, h * 0.4, 1.6); U.uBoxC.value.set(0, yTop - h / 2, 0); }
    PU.uR.value = Math.min(L.Hw * 0.16, L.Ww * 0.2);
  }
  layout();

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), zp = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  const mouseT = new THREE.Vector2(99, 99);
  function pointerTo(clientX, clientY) {
    ndc.set((clientX / L.W) * 2 - 1, -(clientY / L.H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(zp, hit)) mouseT.set(hit.x, hit.y);
  }
  const toScreen = (x, y, z = 0) => { v.set(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * L.W, (-v.y * 0.5 + 0.5) * L.H]; };
  // where the building sits on screen (for overlays)
  function buildingRect() {
    const [l, t] = toScreen(L.cx + (BUILDING.l - 0.5) * L.planeW, L.cy + (0.5 - BUILDING.t) * L.planeH);
    const [r, b] = toScreen(L.cx + (BUILDING.r - 0.5) * L.planeW, L.cy + (0.5 - BUILDING.b) * L.planeH);
    return { l, t, r, b };
  }
  function frame(time) {
    PU.uTime.value = time;
    PU.uMouse.value.lerp(mouseT, 0.14);
    renderer.render(scene, camera);
  }
  return { renderer, scene, camera, PU, U, L, layout, pointerTo, mouseT, frame, toScreen, buildingRect, hub, nodes, points, plane };
}
window.PhotoDots = { create: createPhotoDots, curvePoint, IMG, IMG_A, BUILDING };
})();
