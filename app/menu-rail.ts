/**
 * Phones: the drawing that runs beside the links in the small menu, as the waves do on Connected Flow.
 * Connected Systems: the twisted ribbon of the logo, in the site's data dots.
 * It comes in with the card, then plays one round every few seconds. With "reduce motion" on it stands still.
 */
type Attrs = Record<string, string | number>;
type Options = {
  card: HTMLElement; // what the links stand in
  isOpen: () => boolean;
  watch?: HTMLElement; // whose class says that it is open
  every: number; // seconds between two rounds
};
const W = 56; // the drawing's strip, at the side the words start from
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out = (x: number) => 1 - (1 - clamp(x)) ** 3;
const bell = (x: number, s: number) => Math.exp(-((x / s) ** 2));
const rowY = (ys: number[], a: number) => { const i = clamp(Math.floor(a), 0, ys.length - 2); return ys[i] + (ys[i + 1] - ys[i]) * (a - i); };
const make = (parent: Element, tag: string, attrs: Attrs = {}) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  parent.append(el);
  return el;
};
const set = (el: Element, attrs: Attrs) => { for (const k in attrs) { const v = attrs[k]; el.setAttribute(k, typeof v === 'number' ? v.toFixed(2) : v); } };

/** Draws it in the card while the menu is open, and takes it away after. Returns what stops it. */
export function menuRail({ card, isOpen, watch = card, every }: Options) {
  const phone = matchMedia('(max-width: 767px)'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = () => [...card.querySelectorAll<HTMLElement>('a')];
  const current = () => { const i = links().findIndex((l) => l.hasAttribute('aria-current')); return i < 0 ? -9 : i; }; // no page of the menu: out of sight
  let svg: Element | null = null, raf = 0, gone = 0, shown = false;
  const clear = () => { cancelAnimationFrame(raf); clearTimeout(gone); svg?.remove(); svg = null; };
  const sync = () => {
    const open = isOpen() && phone.matches;
    if (open === shown) return;
    shown = open;
    if (!open) { gone = window.setTimeout(clear, 500); return; } // the card is still closing
    clear();
    const h = card.scrollHeight, ys = links().map((l) => l.offsetTop + l.offsetHeight / 2);
    svg = make(card, 'svg', { class: 'menu-rail', width: W, height: h, viewBox: `0 0 ${W} ${h}`, 'aria-hidden': 'true' });
    const frame = draw(svg, ys, W, h, every), start = performance.now();
    let at = current(), before = start;
    if (still) return frame(1, at);
    const tick = (now: number) => {
      const to = current(), dt = Math.max(0, now - before) / 1000;
      before = now;
      at = Math.abs(to - at) < 0.002 ? to : at + (to - at) * (1 - Math.exp(-dt * 9));
      frame(Math.max(0, now - start) / 1000, at);
      raf = requestAnimationFrame(tick);
    };
    frame(0, at);
    raf = requestAnimationFrame(tick);
  };
  card.dataset.rail = '';
  const eye = new MutationObserver(sync);
  eye.observe(watch, { attributes: true, attributeFilter: ['class'] });
  phone.addEventListener('change', sync);
  sync();
  return () => { eye.disconnect(); phone.removeEventListener('change', sync); clear(); delete card.dataset.rail; };
}

/** Builds the shapes once; the function it returns places them: t = seconds since the menu opened, a = the row of the current page. */
function draw(svg: Element, ys: number[], w: number, h: number, every: number) {
  // 0..1 while a round of len seconds plays, -1 while it rests
  const beat = (t: number, len: number) => { const u = t - 1.1, v = u % every; return u >= 0 && v < len ? v / len : -1; };
  const top = ys[0] - 8, bot = ys.at(-1)! + 8, step = 7.2, n = Math.floor((bot - top) / step), x = 28, turn = (ys[1] - ys[0]) * 2;
  const dots: { y: number; s: number; el: Element }[] = []; for (let i = 0; i <= n; i++) for (const s of [0, 1]) dots.push({ y: top + (bot - top) * i / n, s, el: make(svg, 'circle') });
  return (t: number, a: number) => {
    const ya = rowY(ys, a), u = beat(t, 1.8), yp = top - 20 + (bot - top + 40) * u;
    dots.forEach(d => {
      const q = (d.y - top) / turn * Math.PI * 2 - t * .9 + d.s * Math.PI, z = Math.cos(q), k = out((t - (d.y - top) / (bot - top) * .5) / .5);
      const on = bell(d.y - ya, 15), data = u < 0 ? 0 : bell(d.y - yp, 13), hot = Math.max(on, data);
      set(d.el, { cx: x + Math.sin(q) * 11 * k, cy: d.y, r: (1.35 + .55 * z + .8 * hot) * k, opacity: clamp(.55 + .32 * z + .4 * hot) });
      d.el.setAttribute('fill', hot > .4 ? '#56cff2' : d.s ? '#9aa4e6' : '#eaf0ff');
    });
  };
}
