// The glitter cursor (picked from four dot cursors tried out in a standalone cursor lab, option 3: the glitter trail).
// A dot follows the mouse exactly and sheds specks as it moves: they drift, twinkle and fade, like the glitter of the
// dark sections. Over anything clickable a thin ring opens round the dot, sized to the thing (within limits); a press
// shrinks the dot. Over text fields it hides and the text caret shows. Colours follow what is under the mouse: indigo
// specks (with cyan and periwinkle) on light ground; white, ice, cyan and periwinkle on dark ground, where white dots
// carry a faint indigo halo so they still read where they spill onto white.
// With reduced motion: the dot and ring only, no glitter.
const HOVER = 'a,button,[role=button],label[for],summary,.jy-gl.hot';
const FIELD = 'input,textarea,select,[contenteditable]';
const INDIGO = [21, 30, 137], SIGNAL = [86, 207, 242], PERI = [160, 172, 255], ICE = [214, 244, 255], WHITE = [255, 255, 255];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const MAX = 260; // specks alive at once
const HALO = 'rgba(13,19,92,.7)'; // the faint indigo halo of white dots

// is the mouse over dark ground? walk up to the first painted background: a solid colour, or a gradient (by the mean
// of its opaque stops; the dark sections are gradients). A photo or a canvas paints none, so it is judged by what is behind it
const lum = (m) => (.299 * m[0] + .587 * m[1] + .114 * m[2]) / 255;
const onDark = (el) => {
  for (; el && el !== document.documentElement; el = el.parentElement) {
    const cs = getComputedStyle(el), c = cs.backgroundColor.match(/[\d.]+/g);
    if (c && (c[3] === undefined || +c[3] > .5)) return lum(c) < .45;
    if (cs.backgroundImage.includes('gradient')) {
      const stops = (cs.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map((x) => x.match(/[\d.]+/g)).filter((m) => m[3] === undefined || +m[3] > .3);
      if (stops.length) return stops.reduce((t, m) => t + lum(m), 0) / stops.length < .45;
    }
  }
  return false;
};

export function glitterCursor(cv) {
  const g = cv.getContext('2d'), html = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = { x: 0, y: 0, lx: NaN, ly: NaN, seen: false, down: false, target: null, field: false, dark: false };
  const G = [];
  let dpr = 1, ring = 0, hug = 22, raf = 0;

  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  const move = (e) => {
    if (e.pointerType !== 'mouse') { P.seen = false; return; }
    P.x = e.clientX; P.y = e.clientY; P.seen = true;
    const t = e.target instanceof Element ? e.target : null;
    P.target = t ? t.closest(HOVER) : null;
    P.field = !!(t && t.closest(FIELD));
    P.dark = onDark(t);
  };
  const down = () => { P.down = true; }, up = () => { P.down = false; }, out = () => { P.seen = false; P.lx = NaN; };
  // the ring hugs the hovered thing: half its smaller side and a margin, kept between 14 and 30px
  const hugR = () => {
    if (P.target) { const r = P.target.getBoundingClientRect(); hug = Math.min(Math.max(Math.min(r.width, r.height) / 2 + 6, 14), 30); }
    return hug;
  };
  const dot = (x, y, r, c, a) => {
    if (r <= 0) return;
    g.shadowBlur = c === WHITE ? 3 : 0;
    g.fillStyle = rgba(c, a); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  };

  const frame = (t) => {
    raf = requestAnimationFrame(frame);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    const vx = isNaN(P.lx) ? 0 : P.x - P.lx, vy = isNaN(P.ly) ? 0 : P.y - P.ly;
    P.lx = P.x; P.ly = P.y;
    const show = P.seen && !P.field;
    // shed specks, more the faster it moves
    if (show && !still) for (let i = 0, n = Math.min(4, Math.hypot(vx, vy) / 6); i < n; i++) {
      const q = Math.random(), r = Math.random();
      G.push({ x: P.x - vx * r, y: P.y - vy * r, vx: (Math.random() - .5) * .8 - vx * .03, vy: (Math.random() - .5) * .8 - vy * .03,
        life: 1, d: .015 + Math.random() * .02, s: .7 + Math.random() ** 2 * 1.8, tw: Math.random() * 6.28,
        c: P.dark ? (q < .46 ? WHITE : q < .74 ? ICE : q < .9 ? SIGNAL : PERI) : (q < .7 ? INDIGO : q < .9 ? SIGNAL : PERI) });
    }
    if (G.length > MAX) G.splice(0, G.length - MAX);
    for (let i = G.length - 1; i >= 0; i--) {
      const s = G[i];
      s.x += s.vx; s.y += s.vy; s.vx *= .96; s.vy *= .96; s.life -= s.d;
      if (s.life <= 0) { G.splice(i, 1); continue; }
      dot(s.x, s.y, s.s * s.life, s.c, s.life * (.6 + .4 * Math.sin(t * .02 + s.tw)));
    }
    if (!show) { ring = 0; return; }
    const main = P.dark ? WHITE : INDIGO;
    ring += ((P.target ? 1 : 0) - ring) * (still ? 1 : .18);
    // on dark ground the dot sits among white glitter, so it wears a cyan glow to stand out from it
    if (P.dark) { g.shadowColor = 'rgba(86,207,242,.95)'; g.shadowBlur = 9; g.fillStyle = '#fff'; g.beginPath(); g.arc(P.x, P.y, (P.down ? 2.6 : 3.8) * (1 - ring * .3), 0, 6.283); g.fill(); g.shadowColor = HALO; }
    else dot(P.x, P.y, (P.down ? 2.4 : 3.4) * (1 - ring * .3), main, 1);
    if (ring > .02) {
      g.shadowBlur = P.dark ? 3 : 0;
      g.strokeStyle = rgba(main, ring * .8); g.lineWidth = 1.5;
      g.beginPath(); g.arc(P.x, P.y, Math.max(4, 8 + ring * (hugR() - 8)) * (P.down ? .8 : 1), 0, 6.283); g.stroke();
    }
  };

  size();
  g.shadowColor = HALO;
  addEventListener('resize', size);
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', down);
  addEventListener('pointerup', up);
  document.addEventListener('mouseleave', out);
  html.classList.add('cs-cursor-on');
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('resize', size);
    removeEventListener('pointermove', move);
    removeEventListener('pointerdown', down);
    removeEventListener('pointerup', up);
    document.removeEventListener('mouseleave', out);
    html.classList.remove('cs-cursor-on');
  };
}
