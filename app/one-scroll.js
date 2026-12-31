// One scroll, one scene (switch: oneScroll in app/standard.ts). On the pages the scroll drives, a turn of the wheel, a swipe or a key
// glides to the next stop and rests there; the page's own free scroll is held back meanwhile, so a finger never fights the glide.
//   const stop = oneScroll(lenis, () => [y, …], (from, to) => seconds)
// stops(): where each scene rests, in page px, first to last. The end of the page (the footer) is added here.
import { STANDARD as STD } from './standard';
import { hasMouse } from './touch';

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const KEYS = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
const SWIPE = 24; // px a finger travels before it counts

export function oneScroll(lenis, stops, seconds = () => 1.1) {
  if (!(hasMouse() ? STD.oneScroll.desktop : STD.oneScroll.touch)) return () => {};
  const html = document.documentElement, foot = document.querySelector('.ft');
  const all = () => {
    const max = Math.max(0, html.scrollHeight - innerHeight), S = [];
    const add = (y) => { y = Math.round(Math.min(max, Math.max(0, y))); if (!S.length || y > S[S.length - 1] + 8) S.push(y); };
    stops().forEach(add);
    // a footer taller than the screen (a phone held sideways) is read in screens
    if (foot && foot.offsetHeight > innerHeight) for (let y = max - foot.offsetHeight + innerHeight * 0.85; y < max - innerHeight * 0.3; y += innerHeight * 0.85) add(y);
    add(max);
    return S;
  };
  const nearest = (S, y) => S.reduce((b, s, i) => (Math.abs(s - y) < Math.abs(S[b] - y) ? i : b), 0);
  let at = 0, until = 0, gliding = false, next = 0, quiet = 0, run = 0;
  const busy = () => gliding && performance.now() < until;
  const go = (i, sec) => {
    const S = all(), to = Math.max(0, Math.min(S.length - 1, i)), from = at; at = to;
    const d = sec ?? seconds(from, to), mine = ++run;
    clearTimeout(quiet); gliding = true; until = performance.now() + d * 1000 + 400; // the 400 only matters if a glide is cut short
    lenis.resize();
    lenis.scrollTo(S[to], { duration: d, easing: ease, lock: true, force: true, onComplete: () => {
      if (mine !== run) return;
      gliding = false; const n = next; next = 0; if (n) step(n);
    } });
  };
  function step(dir) {
    const S = all(), y = scrollY;
    if (gliding) { next = dir; return; }
    at = nearest(S, y);
    const i = S.findIndex((s) => Math.abs(s - y) <= 4);
    // between two stops (a dragged scrollbar): the next one that way
    const to = i >= 0 ? i + dir : dir > 0 ? S.findIndex((s) => s > y) : S.length - 1 - [...S].reverse().findIndex((s) => s < y);
    if (to >= 0 && to < S.length) go(to);
  }
  const off = (e) => { // moves that are not the page's
    const t = e.target instanceof Element ? e.target : null;
    return e.ctrlKey || (window.visualViewport?.scale || 1) > 1.01 || !!t?.closest('.site-header .nav, input, textarea, select, [contenteditable]') || !!document.querySelector('.site-header[data-menu]');
  };

  // Wheel and trackpad, the rules of Connected Group's Subsidiaries: a trackpad keeps sending after the fingers have left, so only a
  // fresh push counts; a wheel's notch is told by its own count (120 each).
  let last = 0, way = 0, size = 0, pushed = -1e4, sum = 0, low = 0, spent = false;
  const onWheel = (e) => {
    if (off(e) || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const dir = Math.sign(e.deltaY), now = performance.now(), a = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), since = now - pushed;
    const notch = (!!e.wheelDeltaY && e.wheelDeltaY % 120 === 0 && a >= 20) || (a >= 80 && Math.abs(a - size) < 1), ready = !busy();
    if (dir !== way || (now - last > 170 && ready)) { sum = 0; size = 0; low = 0; spent = false; }
    if (spent && ready && (notch || (since > 280 && low && a > low * 1.7 + 8))) { spent = false; sum = 0; low = 0; } // the push dies away to its lowest; rising well clear of that is a new one
    last = now; way = dir; size = notch || !size ? a : size * 0.7 + a * 0.3; sum += a;
    if (since > 200) low = low ? Math.min(low, size) : size;
    if (!spent && sum >= 10) { spent = true; pushed = now; low = 0; if (ready) step(dir); }
  };

  // A finger: the page never scrolls under it; past SWIPE px it is one step. A swipe during a glide is kept for when it lands.
  let f = null;
  const onStart = (e) => { f = e.touches.length === 1 && !off(e) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, done: false } : null; };
  const onTouch = (e) => {
    if (!f || e.touches.length !== 1) { f = null; return; }
    const dx = e.touches[0].clientX - f.x, dy = f.y - e.touches[0].clientY;
    if (!f.done && scrollY <= 0 && dy < 0 && !gliding) { f = null; return; } // pulling down at the top: the browser's own refresh
    if (e.cancelable) e.preventDefault();
    if (f.done || Math.abs(dy) < SWIPE || Math.abs(dx) > Math.abs(dy)) return;
    f.done = true; step(Math.sign(dy));
  };

  const onKey = (e) => {
    if (e.defaultPrevented || off(e) || e.metaKey || e.altKey) return;
    const space = e.key === ' ' && !(e.target instanceof Element && e.target.closest('a, button, summary'));
    const dir = space ? (e.shiftKey ? -1 : 1) : KEYS[e.key];
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); if (!gliding) { const S = all(); at = nearest(S, scrollY); go(e.key === 'Home' ? 0 : S.length - 1, 1.6); } return; }
    if (!dir) return;
    e.preventDefault(); if (!(e.repeat && gliding)) step(dir);
  };

  // any other scroll (the scrollbar, the browser's own) comes to rest on the nearest stop
  let held = false;
  const onBar = (e) => { held = e.target === html; }, onUp = () => { if (held) { held = false; settle(); } };
  function settle() {
    clearTimeout(quiet);
    quiet = setTimeout(() => {
      if (gliding || held) return;
      const S = all(), i = nearest(S, scrollY);
      at = i; if (Math.abs(S[i] - scrollY) > 4) go(i, 0.6);
    }, 180);
  }
  const onScroll = () => { if (!gliding) settle(); };
  // a real resize moves the stops: stay on the same one
  let w = innerWidth, h = innerHeight, rs = 0;
  const onResize = () => {
    if (innerWidth === w && (!hasMouse() && Math.abs(innerHeight - h) < 200)) return;
    w = innerWidth; h = innerHeight; clearTimeout(rs);
    rs = setTimeout(() => { run++; gliding = false; next = 0; const S = all(); lenis.resize(); lenis.scrollTo(S[Math.min(at, S.length - 1)], { immediate: true, force: true }); }, 350);
  };

  addEventListener('wheel', onWheel, { passive: false, capture: true });
  addEventListener('touchstart', onStart, { passive: true });
  addEventListener('touchmove', onTouch, { passive: false });
  addEventListener('keydown', onKey);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('pointerdown', onBar); addEventListener('pointerup', onUp);
  addEventListener('resize', onResize);
  return () => {
    run++; clearTimeout(quiet); clearTimeout(rs);
    removeEventListener('wheel', onWheel, { capture: true }); removeEventListener('touchstart', onStart); removeEventListener('touchmove', onTouch);
    removeEventListener('keydown', onKey); removeEventListener('scroll', onScroll); removeEventListener('pointerdown', onBar); removeEventListener('pointerup', onUp);
    removeEventListener('resize', onResize);
  };
}
