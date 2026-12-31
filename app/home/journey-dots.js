// Connected Systems · home journey engine (ported from public/hero-lab/journey-dots.js, which is where it is tuned).
// The building render as a photo plane + a field of dots sampled from it. Part of the dots draws the logo (which then
// flies into the header), the rest wait as a faint field and build the services network the camera tours; at the end
// every dot draws the mark once more and it settles into the footer's logo.
import * as THREE from 'three';
import { iphoneLight, sharp } from '../touch';

// where the ∞ building sits in the desktop photo, in image uv (each photo passes its own: see PHOTOS in journey-run.js)
const BUILDING_WIDE = { l: 0.277, r: 0.942, t: 0.245, b: 0.79 };


const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

/** @param {{ canvas: HTMLCanvasElement, stacked: () => boolean, stackTop?: () => number, photoSrc: string, markSrc: string,
 *   dotScale?: number, lensScale?: number, logoShare?: number, zoom?: number, topAt?: (() => number) | null, gridCols?: number[], lensDot?: number }} o */
export async function createJourney({ canvas, stacked, stackTop, photoSrc, markSrc, dotScale = 1, lensScale = 1, logoShare = 0.55, gridCols = [150, 250], lensDot = 1, trailR = 0.045, building = BUILDING_WIDE, zoom = 1, topAt = null }) {
  const [img, mark] = await Promise.all([loadImage(photoSrc), loadImage(markSrc)]);
  const IMG_A = img.naturalWidth / img.naturalHeight, BUILDING = building;
  const tall = IMG_A < 1; // the phone and tablet photos: they fill the whole screen, the copy sits on their sky
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(sharp());
  const dpr = renderer.getPixelRatio();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 10); camera.updateMatrixWorld(); // set before the first frame: on a slow load the first pass over the building asks for its place earlier than that

  const tex = new THREE.Texture(img);
  tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;

  // the cursor's trail, painted into a small canvas over the photo's UV space (lens mode 3)
  const trailCv = document.createElement('canvas'); trailCv.width = 256; trailCv.height = Math.round(256 * img.naturalHeight / img.naturalWidth);
  const trailCx = trailCv.getContext('2d'); trailCx.fillStyle = '#000'; trailCx.fillRect(0, 0, trailCv.width, trailCv.height);
  const trailTex = new THREE.CanvasTexture(trailCv); trailTex.minFilter = THREE.LinearFilter; trailTex.generateMipmaps = false;
  // and the cursor's velocity, in the same space: red = across, green = up, 128 = still (the photo smears and the dots fly along it)
  const flowCv = document.createElement('canvas'); flowCv.width = trailCv.width; flowCv.height = trailCv.height;
  const flowCx = flowCv.getContext('2d'); flowCx.fillStyle = 'rgb(128,128,0)'; flowCx.fillRect(0, 0, flowCv.width, flowCv.height);
  const flowTex = new THREE.CanvasTexture(flowCv); flowTex.minFilter = THREE.LinearFilter; flowTex.generateMipmaps = false;
  let prevU = null, prevV = null;
  const TR = { trailR, heal: 0.035 }; // live: the trail's radius (share of the photo's width) and how fast it heals per frame

  // ---------- photo plane ----------
  const PU = {
    uTex: { value: tex }, uAlpha: { value: 1 }, uMouse: { value: new THREE.Vector2(99, 99) },
    uR: { value: 0.75 }, uHover: { value: 0 }, uHole: { value: 0.86 }, uReveal: { value: 0 },
    uRing: { value: 1 }, uTime: { value: 0 }, uClip: { value: 1e3 }, uLensMode: { value: 0 }, uTrail: { value: trailTex }, uFlow: { value: flowTex }, uSmear: { value: 0.05 },
  };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: PU, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; varying vec2 vW;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex, uTrail, uFlow; uniform vec2 uMouse; uniform float uAlpha, uR, uHover, uHole, uReveal, uRing, uTime, uClip, uLensMode, uSmear;
      varying vec2 vUv; varying vec2 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){
        if (vW.y > uClip) discard;
        float trail = uLensMode > 2.5 ? 1. : 0.;
        float tl = smoothstep(.05, .5, texture2D(uTrail, vUv).r) * trail;
        // the photo smears along the cursor's path, like a liquid, and pulls apart a little at the edges
        vec2 fl = (texture2D(uFlow, vUv).rg - .5) * 2. * tl; // only on the cursor's own path, not the whole photo
        vec2 suv = vUv - fl * uSmear * (.6 + .8 * noise(vUv * 40.));
        vec3 col = texture2D(uTex, suv).rgb;
        col = mix(col, (texture2D(uTex, suv - fl * uSmear).rgb + texture2D(uTex, suv + fl * uSmear * .5).rgb) * .5, tl * .35);
        float d = distance(vW, uMouse);
        float lens = mix((1. - smoothstep(uR * .8, uR, d)) * uHover, tl * (.55 + .45 * noise(vUv * 60.)), trail);
        float ring = (smoothstep(uR * .97, uR, d) - smoothstep(uR, uR * 1.03, d)) * uHover * uRing * (1. - trail);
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
  const cols = tall ? Math.round(Math.sqrt((small ? (iphoneLight() ? 30000 : 45000) : 70000) * IMG_A)) : small ? gridCols[0] : gridCols[1], rows = Math.round(cols / IMG_A); // tall: about as many dots as the wide photo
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
  const nodes = [0, 1, 2, 3, 4].map((i) => { const a = Math.PI / 2 + i * (Math.PI * 2 / 5); return new THREE.Vector3(Math.cos(a) * 3.1, Math.sin(a) * 1.85 - 0.1, Math.sin(i * 1.7) * 0.9); });
  const all = [hub, ...nodes];
  const edges = []; nodes.forEach((n, i) => edges.push([0, i + 1])); nodes.forEach((n, i) => edges.push([i + 1, ((i + 1) % 5) + 1]));
  const aG = new Float32Array(N), aK = new Float32Array(N), aL = new Float32Array(N * 3), aLC = new Float32Array(N * 3);
  const HUB_W = 1.35; // the core is the mark itself, drawn in dots
  // isolate: the logo's dots first stand on the building itself, each on the spot of the photo where its pixel of the mark falls
  const aI = new Float32Array(N * 2), aIC = new Float32Array(N * 3);
  const isoW = (BUILDING.r - BUILDING.l) * 0.97, isoH = isoW * IMG_A * mh / mw;
  const isoU = (BUILDING.l + BUILDING.r) / 2, isoV = (BUILDING.t + BUILDING.b) / 2;

  for (let j = 0, i = 0; j < rows; j++) for (let k = 0; k < cols; k++, i++) {
    aUV[i * 2] = (k + 0.5) / cols - 0.5; aUV[i * 2 + 1] = 0.5 - (j + 0.5) / rows;
    const o = (j * cols + k) * 4;
    aColor.set([px[o] / 255, px[o + 1] / 255, px[o + 2] / 255], i * 3);
    aRand.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    {
      const q = maskIdx[(Math.random() * maskIdx.length) | 0], qx = q % mw, qy = (q / mw) | 0;
      const shade = (0.299 * mp[q * 4] + 0.587 * mp[q * 4 + 1] + 0.114 * mp[q * 4 + 2]) / 255;
      aL.set([((qx + Math.random()) / mw - 0.5) * LOGO_W, (0.5 - (qy + Math.random()) / mh) * LOGO_H + 0.1, (shade - 0.3) * 0.5], i * 3);
      aLC.set([mp[q * 4] / 255, mp[q * 4 + 1] / 255, mp[q * 4 + 2] / 255], i * 3);
    }
    if (Math.random() < logoShare) {
      // logo group: a pixel of the logo, so the dots draw the mark exactly (and later fly into the header)
      aG[i] = 1; aK[i] = -1;
      const q = maskIdx[(Math.random() * maskIdx.length) | 0], qx = q % mw, qy = (q / mw) | 0;
      const r8 = mp[q * 4] / 255, g8 = mp[q * 4 + 1] / 255, b8 = mp[q * 4 + 2] / 255;
      aBC.set([r8, g8, b8], i * 3);
      const shade = 0.299 * r8 + 0.587 * g8 + 0.114 * b8;
      aB.set([((qx + Math.random()) / mw - 0.5) * LOGO_W, (0.5 - (qy + Math.random()) / mh) * LOGO_H + 0.1, (shade - 0.3) * 0.5 + rnd(-0.03, 0.03)], i * 3);
      aC.set(aB.subarray(i * 3, i * 3 + 3), i * 3);
      const iu = isoU + ((qx + Math.random()) / mw - 0.5) * isoW, iv = isoV + ((qy + Math.random()) / mh - 0.5) * isoH;
      aI.set([iu - 0.5, 0.5 - iv], i * 2);
      const ix = Math.min(cols - 1, Math.max(0, Math.floor(iu * cols))), iy = Math.min(rows - 1, Math.max(0, Math.floor(iv * rows))), io = (iy * cols + ix) * 4;
      aIC.set([px[io] / 255, px[io + 1] / 255, px[io + 2] / 255], i * 3);
    } else {
      // field group: a faint cloud around the logo first, then the services network
      aG[i] = 0; aBC.set([0.082, 0.118, 0.537], i * 3);
      const th = Math.random() * Math.PI * 2, rr = 0.55 + Math.pow(Math.random(), 0.7) * 0.75;
      aB.set([Math.cos(th) * rr * 4.6, Math.sin(th) * rr * 2.6 + 0.1, rnd(-1.4, 1.4)], i * 3);
      if (Math.random() < 0.6) {
        const e = (Math.random() * edges.length) | 0; v.copy(all[edges[e][0]]).lerp(all[edges[e][1]], Math.random());
        aC.set([v.x + rnd(-0.025, 0.025), v.y + rnd(-0.025, 0.025), v.z + rnd(-0.025, 0.025)], i * 3); aK[i] = 6 + e;
      } else {
        const k = Math.random() < 0.55 ? 0 : 1 + ((Math.random() * 5) | 0), c = all[k];
        if (k === 0) {
          const q = maskIdx[(Math.random() * maskIdx.length) | 0], qx = q % mw, qy = (q / mw) | 0;
          aBC.set([mp[q * 4] / 255, mp[q * 4 + 1] / 255, mp[q * 4 + 2] / 255], i * 3);
          aC.set([c.x + ((qx + Math.random()) / mw - 0.5) * HUB_W, c.y + (0.5 - (qy + Math.random()) / mh) * HUB_W * mh / mw, c.z + rnd(-0.04, 0.04)], i * 3); aK[i] = 0;
          continue;
        }
        const rad = (k === 0 ? 0.5 : 0.38) * Math.cbrt(Math.random());
        const th2 = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        aC.set([c.x + rad * Math.sin(ph) * Math.cos(th2), c.y + rad * Math.sin(ph) * Math.sin(th2), c.z + rad * Math.cos(ph)], i * 3); aK[i] = k;
      }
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
  geo.setAttribute('aG', new THREE.BufferAttribute(aG, 1));
  geo.setAttribute('aK', new THREE.BufferAttribute(aK, 1));
  geo.setAttribute('aL', new THREE.BufferAttribute(aL, 3));
  geo.setAttribute('aLC', new THREE.BufferAttribute(aLC, 3));
  geo.setAttribute('aI', new THREE.BufferAttribute(aI, 2));
  geo.setAttribute('aIC', new THREE.BufferAttribute(aIC, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);

  const U = {
    uPlaneSize: { value: new THREE.Vector2(1, 1) }, uPlaneCenter: { value: new THREE.Vector2() },
    uMouse: PU.uMouse, uR: PU.uR, uHover: PU.uHover, uClip: PU.uClip,
    uDots: { value: 0 }, uIso: { value: 0 }, uLensDots: { value: 1 }, uPush: { value: 0.18 }, uLift: { value: 0.6 },
    uMorph: { value: 0 }, uAssemble: { value: 1 }, uScatter: { value: 0 }, uBox: { value: new THREE.Vector3(4, 3, 3) }, uBoxC: { value: new THREE.Vector3() },
    uSpin: { value: 0 }, uTime: PU.uTime, uPx: { value: 4 }, uDpr: { value: dpr }, uTint: { value: 1 }, uTS: { value: 1 },
    uOpacity: { value: 1 },
    // journey
    uLogoT: { value: 0 }, uLogoFrom: { value: new THREE.Vector3(0, 0.1, 0) }, uLogoTo: { value: new THREE.Vector3() }, uLogoS: { value: 0.1 },
    uLogoFade: { value: 0 }, uField: { value: 0.32 }, uDotScale: { value: dotScale },
    uLensMode: PU.uLensMode, uTrail: PU.uTrail, uFlow: PU.uFlow, uPeel: { value: 1.15 }, uRepel: { value: 0 }, uRepelR: { value: 0.7 }, uRepelK: { value: 0.26 },
    uEnd: { value: 0 }, uEndT: { value: 0 }, uEndTo: { value: new THREE.Vector3() }, uEndS: { value: 0.1 }, uEndFade: { value: 0 }, uLensDot: { value: lensDot },
    uLitN: { value: new Array(6).fill(0) }, uLitE: { value: new Array(10).fill(0) },
  };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec2 aUV; attribute vec3 aColor; attribute vec4 aRand; attribute vec3 aB; attribute vec3 aBC; attribute vec3 aC; attribute vec3 aS; attribute float aG; attribute float aK; attribute vec3 aL; attribute vec3 aLC; attribute vec2 aI; attribute vec3 aIC;
      uniform vec2 uPlaneSize, uPlaneCenter, uMouse; uniform vec3 uBox, uBoxC, uLogoFrom, uLogoTo;
      uniform sampler2D uTrail, uFlow; uniform float uLensMode, uRepel, uRepelR, uRepelK, uPeel;
      uniform float uLogoT, uLogoS, uLogoFade, uField, uDotScale, uEnd, uEndT, uEndS, uEndFade, uLensDot; uniform vec3 uEndTo; uniform float uLitN[6]; uniform float uLitE[10];
      uniform float uClip, uR, uHover, uDots, uIso, uLensDots, uPush, uLift, uMorph, uAssemble, uScatter, uSpin, uTime, uPx, uDpr, uTint, uTS;
      varying vec3 vCol; varying float vVis;
      void main(){
        vec3 base = vec3(aUV * uPlaneSize + uPlaneCenter, 0.);
        float dly = aRand.x * .45;
        float as = smoothstep(dly, dly + .55, uAssemble);
        float sp = uSpin + uTime * .05;
        vec3 s = aS * uBox; s.xz = mat2(cos(sp), -sin(sp), sin(sp), cos(sp)) * s.xz; s += uBoxC;
        vec3 p = mix(s, base, as);
        // isolate: the photo goes, and only the building stays, as the logo's dots standing on it in the photo's colours
        float isoA = aG * smoothstep(0., .35, uIso) * as;
        p = mix(p, vec3(aI * uPlaneSize + uPlaneCenter, 0.), isoA);
        float m1 = smoothstep(dly, dly + .55, clamp(uMorph, 0., 1.));
        float m2 = smoothstep(dly, dly + .55, clamp(uMorph - 1., 0., 1.)) * (1. - aG); // only the field builds the network
        p = mix(mix(p, aB * uTS, m1), aC * uTS, m2);
        float lt = smoothstep(aRand.x * .3, aRand.x * .3 + .7, uLogoT) * aG;              // the logo's trip to the header
        float fly = m1 * (1. - m1) + m2 * (1. - m2) + as * (1. - as);
        p += vec3(sin(uTime * 1.3 + aRand.y * 40.), cos(uTime * 1.1 + aRand.z * 40.), sin(uTime * .9 + aRand.w * 40.)) * fly * mix(1.2, .3, aG); // the logo's dots glide in, the rest swirl
        p += vec3(sin(uTime * .6 + aRand.z * 6.28), cos(uTime * .7 + aRand.y * 6.28), 0.) * .015 * (m1 + (1. - as)) * (1. - lt);
        vec3 landed = (p - uLogoFrom * uTS) * uLogoS + uLogoTo;
        p = mix(p, landed, lt);
        p.z += sin(lt * 3.14159) * (aRand.y - .5) * .6;
        // the close: every dot draws the mark once more, then it settles into the footer's logo
        // the network gathers into one big mark in the middle; the logo's own dots (gone into the header) come back in
        // place there, so it is dense and heavy; then the whole mark settles into the footer's logo
        float e1 = smoothstep(dly, dly + .55, uEnd);
        float e2 = smoothstep(aRand.x * .3, aRand.x * .3 + .7, uEndT);
        float back = aG * step(.5, uLogoFade);
        p = mix(p, aL * uTS, mix(e1, step(.001, e1), back));
        p += vec3(sin(uTime * 1.3 + aRand.y * 40.), cos(uTime * 1.1 + aRand.z * 40.), 0.) * e1 * (1. - e1) * 1.2 * (1. - back);
        p = mix(p, (p - uLogoFrom * uTS) * uEndS + uEndTo, e2);

        // the lens: dots surface under the cursor and part around it
        float d = distance(base.xy, uMouse);
        float trail = uLensMode > 2.5 ? 1. : 0., mag = 0.;
        float circ = (1. - smoothstep(uR * .8, uR, d)) * uHover;
        float lens = mix(circ, smoothstep(.05, .5, texture2D(uTrail, aUV + .5).r), trail) * (1. - m1) * as;
        vec2 dir = normalize(base.xy - uMouse + 1e-4);
        float dn = clamp(d / uR, 0., 1.);
        // 0 · halftone: the dots sit still in a tight screen · 1 · loupe: dots spread from the centre, magnified · 2 · trail
        // inside the lens: the photo's own dot screen (as in the full dotted stage), alive in one of three ways
        float wave = 0.;
        if (uLensMode < -.5) { // -1 · parting (the original lens): the dots step aside from the cursor, no extra motion
        } else if (uLensMode < .5) { // 0 · breathe: each dot swells and settles on its own beat
          wave = sin(uTime * 2.2 + aRand.y * 6.283) * .22;
        } else if (uLensMode < 1.5) { // 1 · ripple: rings run out from the cursor through the screen
          wave = sin(d / uR * 14. - uTime * 5.) * .38 * (1. - dn);
          p.xy += dir * sin(d / uR * 14. - uTime * 5.) * .008 * lens;
        } else if (uLensMode < 2.5) { // 2 · swirl: the screen turns slowly around the cursor, faster at the centre
          float a = (1. - dn) * (1. - dn) * (.55 + .25 * sin(uTime * .9)) * lens;
          vec2 q = p.xy - uMouse; p.xy = uMouse + mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
        } else { // 3 · peel: where the cursor passes, the photo's own dots peel off and fly along its motion, then settle back
          vec2 fv = (texture2D(uFlow, aUV + .5).rg - .5) * 2.;
          float k = lens * (.35 + aRand.w);
          vec2 side = vec2(-fv.y, fv.x) * (aRand.z - .5) * 1.6;                       // a spray, not a line
          p.xy += (fv + side) * k * uPush * 4. + (aRand.xy - .5) * k * uPush * 1.5;
          p.z += k * uLift * (aRand.z - .2);
          p.xy += vec2(sin(uTime * .9 + aRand.x * 30.), cos(uTime * .8 + aRand.y * 30.)) * .02 * lens;
        }
        p.xy += dir * lens * uPush * (.4 + aRand.y) * (1. - trail);
        p.z += lens * uLift * aRand.z * (1. - trail);
        // every dotted stage answers the cursor: dots near it give way and drift back
        float rp = (1. - smoothstep(0., uRepelR, distance(p.xy, uMouse))) * uRepel * max(max(m1, max(uDots, isoA)), lens); // on the photo only inside the lens; once it is dots, all of them
        vec2 rd = normalize(p.xy - uMouse + 1e-4);
        p.xy += rd * rp * uRepelK * (.5 + aRand.y); // uRepelK: how far they are pushed = the size of the empty middle p.z += rp * (aRand.z - .5) * .6;

        p.y += uScatter * (aRand.y - .3) * 6.; p.z += uScatter * aRand.z * 4.;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;

        vec3 src = mix(aColor, aIC, isoA);
        float lum = dot(src, vec3(.299, .587, .114));
        float halftone = .5 + .95 * (1. - lum);           // darker pixel, bigger dot
        float hubF = step(abs(aK), .1) * m2;
        int id = int(aK + .5);
        float lit = aK < -.5 ? 0. : (aK < 5.5 ? uLitN[id] : uLitE[id - 6]) * m2 * (1. - e1);
        float sz = uPx * uDotScale * mix(halftone, .55, max(m1, 1. - as)) * (1. + lens * .3) * (1. + .75 * m1 * (1. - m2) * aG)
                 * mix(1., .45, lt * (1. - e1)) * mix(.8, 1., aG) * (1. + .5 * hubF * (1. - e1)) * (1. + .3 * e1 * (1. - e2)) * (1. + lit * .7) * mix(1., uLensDot * (1. + wave), lens * (1. - m1)) * (1. + rp * .5)
                 * mix(1., .5, e2) * mix(1., .9, isoA * (1. - m1));
        gl_PointSize = sz * uDpr * (10. / -mv.z);

        vec3 brand = aRand.w > .9 ? vec3(.337,.812,.949) : vec3(.082,.118,.537);
        brand = mix(brand, aBC, max(m1, isoA) * aG);       // in the ∞ (already on the building: "Look closer") the dots wear the logo's own blue
        brand = mix(brand, aBC, hubF);
        brand = mix(brand, vec3(.337,.812,.949), lit * .55);
        brand = mix(brand, aLC, e1 * .95);                 // the big mark wears the logo's own blues
        vCol = mix(src, brand, max(max(m1, 1. - as), isoA) * uTint);
        float peel = uLensMode > 2.5 ? step(aRand.w, lens * uPeel) : 1.;            // peel: a random share of the dots, more where the trail is strong
        float shown = aG > .5 ? smoothstep(aRand.x * .6, aRand.x * .6 + .4, uIso) : smoothstep(.45, 1., m1); // the rest only shows once it has left the photo
        vVis = clamp(max(max(uDots, shown), lens * uLensDots * peel), 0., 1.) * (1. - uScatter);
        vVis *= max(step(base.y, uClip), max(max(m1, isoA), 1. - as));
        vVis *= aG > .5 ? 1. - uLogoFade : mix(1., uField, m1 * (1. - m2)) * (.75 + .25 * m2 + lit * .25);
        vVis = mix(mix(vVis, 1., e1), e1, back) * (1. - uEndFade);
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
    L.W = canvas.clientWidth || innerWidth; L.H = canvas.clientHeight || innerHeight; // clientWidth leaves out the scrollbar
    renderer.setSize(L.W, L.H, false);
    camera.aspect = L.W / L.H; camera.updateProjectionMatrix();
    L.Hw = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); L.Ww = L.Hw * camera.aspect;
    const st = stacked(), bc = (BUILDING.l + BUILDING.r) / 2; // the building's middle, kept in view when the sides are cropped
    const yTop = st ? (0.5 - (stackTop ? stackTop() : L.H * 0.45) / L.H) * L.Hw : 0; // stacked: just under the copy
    if (tall) { // cover the screen, keep the ground (and the building) when the top has to go
      L.planeH = Math.max(L.Hw * zoom, L.Ww / IMG_A); L.planeW = L.planeH * IMG_A;
      const slack = (L.planeW - L.Ww) / 2, room = (L.planeH - L.Hw) / 2;
      L.cx = THREE.MathUtils.clamp(-(bc - 0.5) * L.planeW, -slack, slack);
      L.cy = topAt ? THREE.MathUtils.clamp((0.5 - topAt() / L.H) * L.Hw - (0.5 - BUILDING.t) * L.planeH, -room, room) : room; // topAt: the building's top on the screen
      PU.uClip.value = 1e3;
    } else if (!st) {
      L.planeH = Math.max(L.Hw, L.Ww / IMG_A); L.planeW = L.planeH * IMG_A;
      const slack = (L.planeW - L.Ww) / 2;
      L.cx = THREE.MathUtils.clamp(-(bc - 0.5) * L.planeW, -slack, slack); L.cy = 0;
    } else {
      // copy first, the building fills what is left below it
      const regionH = yTop + L.Hw / 2;
      L.planeH = Math.max(regionH, (L.Ww * 1.3) / IMG_A); L.planeW = L.planeH * IMG_A;
      const slack = (L.planeW - L.Ww) / 2;
      L.cx = THREE.MathUtils.clamp(-(bc - 0.5) * L.planeW, -slack, slack);
      L.cy = -L.Hw / 2 + L.planeH / 2;
      PU.uClip.value = yTop;
    }
    if (!st) PU.uClip.value = 1e3;
    plane.scale.set(L.planeW, L.planeH, 1); plane.position.set(L.cx, L.cy, 0);
    U.uPlaneSize.value.set(L.planeW, L.planeH); U.uPlaneCenter.value.set(L.cx, L.cy);
    U.uPx.value = (L.planeW / cols) * (L.H / L.Hw);
    U.uTS.value = Math.min(1, L.Ww / 7.4);
    if (!st) { U.uBox.value.set(L.Ww * 0.3, L.Hw * 0.36, 2.2); U.uBoxC.value.set(L.Ww * 0.2, -L.Hw * 0.02, 0); }
    else { const h = yTop + L.Hw / 2; U.uBox.value.set(L.Ww * 0.42, h * 0.4, 1.6); U.uBoxC.value.set(0, yTop - h / 2, 0); }
    PU.uR.value = Math.min(L.Hw * 0.16, L.Ww * 0.2) * lensScale;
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
  let quiet = 0; // frames since the trail was last fed: once it has healed there is nothing to paint, and nothing to send to the graphics card
  function paintTrail() {
    quiet = PU.uHover.value > 0.02 ? 0 : quiet + 1;
    if (quiet > 400) return;
    const W = trailCv.width, H = trailCv.height;
    trailCx.globalCompositeOperation = 'source-over'; trailCx.fillStyle = `rgba(0,0,0,${TR.heal})`; trailCx.fillRect(0, 0, W, H); // heals slowly
    flowCx.globalCompositeOperation = 'source-over'; flowCx.fillStyle = 'rgba(128,128,0,.08)'; flowCx.fillRect(0, 0, W, H); // settles slowly
    const h = PU.uHover.value; // fades in and out with the scroll, so the trail hands over smoothly
    if (h > 0.02) {
      const u = (mouseT.x - U.uPlaneCenter.value.x) / U.uPlaneSize.value.x + 0.5, v = 0.5 - (mouseT.y - U.uPlaneCenter.value.y) / U.uPlaneSize.value.y;
      if (prevU !== null) {
        const du = u - prevU, dv = v - prevV, sp = Math.hypot(du, dv);
        if (sp > 1e-4) {
          const k = Math.min(1, sp / 0.02) / sp, fx = 128 + du * k * 120, fy = 128 - dv * k * 120; // canvas y runs down, the photo's up
          const fr = W * TR.trailR, fg = flowCx.createRadialGradient(u * W, v * H, 0, u * W, v * H, fr);
          fg.addColorStop(0, `rgba(${fx | 0},${fy | 0},0,${.55 * h})`); fg.addColorStop(1, `rgba(${fx | 0},${fy | 0},0,0)`);
          flowCx.fillStyle = fg; flowCx.beginPath(); flowCx.arc(u * W, v * H, fr, 0, 7); flowCx.fill();
        }
      }
      prevU = u; prevV = v;
      const r = W * TR.trailR, g = trailCx.createRadialGradient(u * W, v * H, 0, u * W, v * H, r);
      g.addColorStop(0, `rgba(255,255,255,${.9 * h})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      trailCx.globalCompositeOperation = 'lighter'; trailCx.fillStyle = g; trailCx.beginPath(); trailCx.arc(u * W, v * H, r, 0, 7); trailCx.fill();
    }
    else prevU = prevV = null;
    trailTex.needsUpdate = true; flowTex.needsUpdate = true;
  }
  function frame(time) {
    // keep healing after the photo has gone: stopping here froze the last trail on the dots (the stuck lens)
    if (PU.uLensMode.value > 2.5 && U.uMorph.value < 1) paintTrail();
    PU.uTime.value = time;
    PU.uMouse.value.lerp(mouseT, 0.14);
    renderer.render(scene, camera);
  }
  function dispose() {
    geo.dispose(); points.material.dispose(); plane.geometry.dispose(); plane.material.dispose(); tex.dispose(); trailTex.dispose(); flowTex.dispose();
    renderer.dispose();
    // the graphics memory goes back at once: without this every visit to the page left a whole scene behind. Not if the same canvas is used again
    setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss(); });
  }
  return { renderer, scene, camera, PU, U, L, layout, pointerTo, mouseT, frame, toScreen, buildingRect, hub, nodes, all, edges, points, plane, LOGO_W, LOGO_H, T: TR, dispose };
}

