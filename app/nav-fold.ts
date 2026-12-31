// Folding header (switch: navFold), from 768px up: past the top the logo leaves and the nav gathers into one round button in
// the corner, with this site's own mark in it. Pointing at it, a tap or Enter pours the pages out beside it, the nearest word
// first, and the language button under it. The same idea on every site: docs/SITE-STANDARDS.md in connectedgroup-web.
// Styles: app/standard.css, "Folding header".
import {STANDARD as STD} from './standard';
/** the thinking of Connected Flow's waves: a menu first, three lines, and the lines are made of the logo and do what it does.
 *  Three lines of data in the site's dots, one signal in each. */
export const LINES = '<svg class="lines" viewBox="0 0 28 28" aria-hidden="true"><g class="m" style="--p:0"><circle cx="-25.2" cy="7" r="1.65"/><circle cx="-19.6" cy="7" r="1.65" class="hot"/><circle cx="-14" cy="7" r="1.65"/><circle cx="-8.4" cy="7" r="1.65"/><circle cx="-2.8" cy="7" r="1.65"/><circle cx="2.8" cy="7" r="1.65"/><circle cx="8.4" cy="7" r="1.65" class="hot"/><circle cx="14" cy="7" r="1.65"/><circle cx="19.6" cy="7" r="1.65"/><circle cx="25.2" cy="7" r="1.65"/></g><g class="m" style="--p:1"><circle cx="-25.2" cy="14" r="1.65"/><circle cx="-19.6" cy="14" r="1.65"/><circle cx="-14" cy="14" r="1.65"/><circle cx="-8.4" cy="14" r="1.65" class="hot"/><circle cx="-2.8" cy="14" r="1.65"/><circle cx="2.8" cy="14" r="1.65"/><circle cx="8.4" cy="14" r="1.65"/><circle cx="14" cy="14" r="1.65"/><circle cx="19.6" cy="14" r="1.65" class="hot"/><circle cx="25.2" cy="14" r="1.65"/></g><g class="m" style="--p:2"><circle cx="-25.2" cy="21" r="1.65"/><circle cx="-19.6" cy="21" r="1.65"/><circle cx="-14" cy="21" r="1.65" class="hot"/><circle cx="-8.4" cy="21" r="1.65"/><circle cx="-2.8" cy="21" r="1.65"/><circle cx="2.8" cy="21" r="1.65"/><circle cx="8.4" cy="21" r="1.65"/><circle cx="14" cy="21" r="1.65" class="hot"/><circle cx="19.6" cy="21" r="1.65"/><circle cx="25.2" cy="21" r="1.65"/></g></svg>';
/** A menu icon of three stripes in the site's dots (from Yousef's sketches). */
export const BARS = '<svg class="bars" viewBox="0 0 32 32" aria-hidden="true"><g class="b" style="--p:0"><circle cx="3.6" cy="8" r="1.9"/><circle cx="9.7" cy="8" r="1.9"/><circle cx="15.8" cy="8" r="1.9"/><circle cx="21.9" cy="8" r="1.9"/><circle cx="28" cy="8" r="1.9"/></g><g class="b" style="--p:1"><circle cx="7" cy="16" r="1.9"/><circle cx="12.25" cy="16" r="1.9"/><circle cx="17.5" cy="16" r="1.9"/><circle cx="22.75" cy="16" r="1.9"/><circle cx="28" cy="16" r="1.9"/></g><g class="b" style="--p:2"><circle cx="11.4" cy="24" r="1.9"/><circle cx="16.93" cy="24" r="1.9"/><circle cx="22.46" cy="24" r="1.9"/><circle cx="27.99" cy="24" r="1.9"/></g></svg>';
/** The left loop of the mark, drawn in the site's dots; --p is each dot's place round the loop. */
export const LOOP = '<svg viewBox="-18 -13 36 26" aria-hidden="true"><circle cx="15.8" cy="-2.5" r="1.25" style="--p:0.00"/><circle cx="13.1" cy="-0.2" r="1.25" style="--p:0.05"/><circle cx="10.4" cy="2.0" r="1.25" style="--p:0.09"/><circle cx="7.5" cy="4.1" r="1.25" style="--p:0.14"/><circle cx="4.6" cy="6.0" r="1.25" style="--p:0.18"/><circle cx="1.5" cy="7.7" r="1.25" style="--p:0.23"/><circle cx="-1.8" cy="8.9" r="1.25" style="--p:0.27"/><circle cx="-5.3" cy="9.6" r="1.25" style="--p:0.32"/><circle cx="-8.8" cy="9.5" r="1.25" style="--p:0.36"/><circle cx="-12.0" cy="8.2" r="1.25" style="--p:0.41"/><circle cx="-14.5" cy="5.8" r="1.25" style="--p:0.45"/><circle cx="-15.8" cy="2.5" r="1.25" style="--p:0.50"/><circle cx="-15.6" cy="-1.0" r="1.25" style="--p:0.55"/><circle cx="-14.0" cy="-4.1" r="1.25" style="--p:0.59"/><circle cx="-11.2" cy="-6.3" r="1.25" style="--p:0.64"/><circle cx="-7.9" cy="-7.5" r="1.25" style="--p:0.68"/><circle cx="-4.5" cy="-7.9" r="1.25" style="--p:0.73"/><circle cx="-0.9" cy="-7.7" r="1.25" style="--p:0.77"/><circle cx="2.5" cy="-7.1" r="1.25" style="--p:0.82"/><circle cx="5.9" cy="-6.2" r="1.25" style="--p:0.86"/><circle cx="9.3" cy="-5.1" r="1.25" style="--p:0.91"/><circle cx="12.6" cy="-3.8" r="1.25" style="--p:0.95"/><circle cx="5.7" cy="-1.3" r="1.25" style="--p:0.00"/><circle cx="2.5" cy="1.1" r="1.25" style="--p:0.10"/><circle cx="-1.0" cy="3.3" r="1.25" style="--p:0.20"/><circle cx="-4.8" cy="4.7" r="1.25" style="--p:0.30"/><circle cx="-8.8" cy="4.4" r="1.25" style="--p:0.40"/><circle cx="-11.3" cy="1.3" r="1.25" style="--p:0.50"/><circle cx="-9.9" cy="-2.3" r="1.25" style="--p:0.60"/><circle cx="-6.2" cy="-3.8" r="1.25" style="--p:0.70"/><circle cx="-2.1" cy="-3.7" r="1.25" style="--p:0.80"/><circle cx="1.9" cy="-2.7" r="1.25" style="--p:0.90"/></svg>';
/** Runs the icon's parts, and brings each one to rest at the end of its own round. */
export function iconMotion(btn: HTMLElement) {
  let moving = false;
  btn.addEventListener('animationiteration', (e) => {
    if (moving) return;
    const part = e.target as SVGElement;
    part.style.animationPlayState = 'paused';
    part.getAnimations().forEach((a) => (a.currentTime = 0)); // the event comes a frame or two late: rest exactly on the drawing
  });
  return (on: boolean) => {
    moving = on;
    if (on) btn.querySelectorAll<SVGElement>('.lines .m').forEach((p) => (p.style.animationPlayState = 'running'));
  };
}

/** Touch screens have no hover, so the icon plays by itself every STD.touchEvery seconds while ready(); keep() = something else wants it running. */
export function playByItself(move: (on: boolean) => void, ready: () => boolean, keep: () => boolean = () => false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let rest = 0;
  const play = () => {
    if (document.hidden || !ready()) return;
    move(true);
    clearTimeout(rest);
    rest = window.setTimeout(() => keep() || move(false), 1600);
  };
  const first = window.setTimeout(play, 1200), loop = window.setInterval(play, STD.touchEvery * 1000);
  return () => { clearTimeout(first); clearTimeout(rest); clearInterval(loop); };
}

type Parts = {host: HTMLElement; nav: HTMLElement; lang?: HTMLElement | null; mark: string};
export function foldNav({host, nav, lang, mark}: Parts) {
  const ar = document.documentElement.lang === 'ar';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fold-btn';
  btn.innerHTML = mark;
  const label = (on: boolean) => {
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', ar ? (on ? 'إخفاء الصفحات' : 'عرض الصفحات') : on ? 'Hide pages' : 'Show pages');
  };
  label(false);
  host.prepend(btn);
  host.setAttribute('data-folds', '');
  const words = [...nav.children] as HTMLElement[];
  [...words].reverse().forEach((a, i) => a.style.setProperty('--d', `${i * 0.03}s`));

  // how far each piece travels from its own place to the button, measured with everything at rest
  const pieces = [btn, nav, lang].filter(Boolean) as HTMLElement[];
  const measure = () => {
    if (!wide.matches) return;
    pieces.forEach((p) => {
      p.style.transition = 'none';
      p.style.translate = p.style.scale = 'none';
    });
    const b = btn.getBoundingClientRect(),
      n = nav.getBoundingClientRect(),
      rtl = document.documentElement.dir === 'rtl';
    const put = (name: string, px: number) => host.style.setProperty(name, `${px}px`);
    put('--nav-x', rtl ? b.right + 8 - n.left : b.left - 8 - n.right);
    put('--nav-y', b.top + b.height / 2 - n.top - n.height / 2);
    if (lang) {
      const l = lang.getBoundingClientRect();
      put('--lang-x', b.left + b.width / 2 - l.left - l.width / 2);
      put('--lang-y', b.bottom + 8 - l.top);
    }
    pieces.forEach((p) => {
      p.style.removeProperty('translate');
      p.style.removeProperty('scale');
      void p.offsetWidth;
      p.style.removeProperty('transition');
    });
  };
  const wide = matchMedia('(min-width: 768px)');
  let stopped = false;
  measure();
  document.fonts.ready.then(() => !stopped && measure());
  addEventListener('resize', measure);

  let folded = false,
    open = false,
    leaving = 0,
    finger = false;
  // lines: the icon moves while the header folds and for as long as it is open, then each part finishes its round and rests
  const move = iconMotion(btn);
  const show = (on: boolean) => {
    clearTimeout(leaving);
    on = on && folded;
    if (on === open) return;
    open = on;
    host.toggleAttribute('data-fold-open', on);
    move(on);
    label(on);
  };
  const inside = (t: EventTarget | null) => pieces.some((p) => p.contains(t as Node));
  const enter = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') show(true);
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    clearTimeout(leaving);
    leaving = window.setTimeout(() => show(false), 320);
  };
  const down = (e: PointerEvent) => {
    finger = e.pointerType === 'touch';
    if (!inside(e.target)) show(false);
  };
  const click = (e: MouseEvent) => show(e.detail && !finger ? true : !open); // a mouse has already opened it by pointing
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !open) return;
    if (inside(document.activeElement)) btn.focus();
    show(false);
  };
  const out = (e: FocusEvent) => {
    if (e.relatedTarget && !host.contains(e.relatedTarget as Node)) show(false);
  };
  pieces.forEach((p) => {
    p.addEventListener('pointerenter', enter);
    p.addEventListener('pointerleave', leave);
  });
  btn.addEventListener('click', click);
  const still = matchMedia('(hover: none)').matches ? playByItself(move, () => folded && !open, () => open) : null; // iPad
  document.addEventListener('pointerdown', down);
  document.addEventListener('keydown', key);
  host.addEventListener('focusout', out);

  return {
    btn,
    /** true where the header folds; narrower screens keep the header that hides and comes back */
    wide: () => wide.matches,
    set(on: boolean) {
      on = on && wide.matches;
      if (on === folded) return;
      folded = on;
      if (!on) show(false);
      host.toggleAttribute('data-folded', on);
      move(on);
      if (on) setTimeout(() => open || move(false), 900);
    },
    stop() {
      stopped = true;
      clearTimeout(leaving);
      still?.();
      removeEventListener('resize', measure);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
      host.removeEventListener('focusout', out);
      pieces.forEach((p) => {
        p.removeEventListener('pointerenter', enter);
        p.removeEventListener('pointerleave', leave);
      });
      ['data-folds', 'data-folded', 'data-fold-open'].forEach((a) => host.removeAttribute(a));
      btn.remove();
    },
  };
}

/** Phones' small menu: a touch anywhere else puts it away, and that touch does nothing more (it must not follow a link lying under it). */
export function tapAway(isOpen: () => boolean, inside: string, close: () => void) {
  let at = -1e4;
  const down = (e: PointerEvent) => {
    at = -1e4;
    if (!isOpen() || (e.target as Element).closest(inside)) return;
    at = e.timeStamp;
    close();
  };
  const click = (e: MouseEvent) => { if (e.timeStamp - at < 600) { e.preventDefault(); e.stopPropagation(); } at = -1e4; };
  document.addEventListener('pointerdown', down);
  document.addEventListener('click', click, true);
  return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('click', click, true); };
}
