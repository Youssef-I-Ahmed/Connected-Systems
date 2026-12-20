'use client';
// The curtain: the preloader and the page change, in one cover that lives in the layout (so it stays across pages).
// Preloader, once per visit: on night indigo, CONNECTED SYSTEMS in dots, as in the footer, lights up white with a cyan
// glow from left to right as the page loads, inside a cyan aura of drifting dots that brightens with it; then the cover
// lifts away like a curtain, its lower edge rounding as it goes.
// Page change: a click on any link inside the site drops the curtain, rounded edge first, with the next page's name in
// the middle; the page changes behind it, and it lifts again. With reduced motion there is neither.
// Tuned in public/intro-lab/c2-aura.html.
import {useEffect, useRef} from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {gsap} from 'gsap';
import './curtain.css';

const NAMES: Record<string, string> = {'/': 'HOME', '/about': 'ABOUT', '/subsidiaries': 'SUBSIDIARIES', '/services': 'SERVICES', '/why-us': 'WHY US', '/careers': 'CAREERS', '/contact': 'CONNECT'};
const KEYS = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);

export function Curtain() {
  const ov = useRef<HTMLDivElement>(null), router = useRouter(), path = usePathname();
  const arrived = useRef<(() => void) | null>(null);
  useEffect(() => { arrived.current?.(); arrived.current = null; }, [path]);

  useEffect(() => {
    const root = ov.current!, cur = root.firstElementChild as HTMLElement, cv = cur.querySelector('.cur-word') as HTMLCanvasElement, ctx = cv.getContext('2d')!;
    const av = cur.querySelector('.cur-aura') as HTMLCanvasElement, ax = av.getContext('2d')!, halo = cur.querySelector('.cur-halo') as HTMLElement;
    const glow = document.createElement('canvas'), gx = glow.getContext('2d')!;
    const nm = cur.querySelector('.cur-name') as HTMLElement, num = cur.querySelector('.cur-n') as HTMLElement, html = document.documentElement;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { html.classList.add('cs-seen'); return; }
    let dead = false, busy = false, P: [number, number, number][] = [], W = 0, H = 0, dpr = 1, step = 4, fill = 0, aura = .3, word = false;

    // while the curtain is down nothing scrolls behind it
    const block = (e: Event) => { if (busy && !(e instanceof KeyboardEvent && !KEYS.has(e.key))) { e.preventDefault(); e.stopImmediatePropagation(); } };
    const lock = (on: boolean) => { busy = on; root.classList.toggle('on', on); const l = (window as any).__csLenis; if (l) on ? l.stop() : l.start(); };
    addEventListener('wheel', block, {capture: true, passive: false}); addEventListener('touchmove', block, {capture: true, passive: false}); addEventListener('keydown', block, true);

    // the wordmark's dots, as in the footer: one every few pixels of the set text (two lines on a phone)
    const build = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = Math.round(Math.min(innerWidth * .88, 1100));
      const two = innerWidth < 700, fs = two ? W / 6.4 : W / 11.2; H = Math.round(fs * (two ? 2.1 : 1.05));
      cv.width = glow.width = W * dpr; cv.height = glow.height = H * dpr; cv.style.height = H + 'px'; av.width = innerWidth * dpr; av.height = innerHeight * dpr;
      const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d', {willReadFrequently: true})!;
      g.font = `800 ${fs}px Alexandria, Inter, sans-serif`; (g as any).letterSpacing = `${-fs * .04}px`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (two) { g.fillText('CONNECTED', W / 2, H * .27); g.fillText('SYSTEMS', W / 2, H * .75); } else g.fillText('CONNECTED SYSTEMS', W / 2, H / 2);
      const d = g.getImageData(0, 0, W, H).data; step = W < 600 ? 2.5 : 3.5; P = [];
      for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) if (d[((y | 0) * W + (x | 0)) * 4 + 3] > 128) P.push([x, y, Math.random()]);
    };
    // lit dots are white (a few cyan), unlit ones a faint ghost; the lit ones are drawn again, blurred, as their glow
    const draw = (f: number, t: number) => {
      const r = step * .3, edge = f * (W + 80) - 40;
      gx.setTransform(dpr, 0, 0, dpr, 0, 0); gx.clearRect(0, 0, W, H); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.1)';
      for (const [x, y, k] of P) if (x >= edge - k * 40) ctx.fillRect(x - r, y - r, r * 2, r * 2);
      for (const [x, y, k] of P) if (x < edge - k * 40) { const tw = .75 + .25 * Math.sin(t * 3 + k * 40); gx.fillStyle = k > .82 ? `rgba(92,225,255,${tw})` : `rgba(255,255,255,${tw})`; gx.fillRect(x - r, y - r, r * 2, r * 2); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
      ctx.filter = `blur(${6 * dpr}px)`; ctx.globalAlpha = .9; ctx.drawImage(glow, 0, 0);
      ctx.filter = `blur(${2 * dpr}px)`; ctx.globalAlpha = .8; ctx.drawImage(glow, 0, 0);
      ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(glow, 0, 0); ctx.globalCompositeOperation = 'source-over';
    };
    // the aura: dots drifting up, brighter near the middle; drawn only while the curtain is down
    const A = Array.from({length: innerWidth < 700 ? 110 : 220}, () => ({x: Math.random(), y: Math.random(), s: .2 + Math.random(), r: .6 + Math.random() * 1.8, c: Math.random() < .55, ph: Math.random() * 6.283}));
    const frame = (t: number) => {
      if (!busy) return;
      const w = innerWidth, h = innerHeight; ax.setTransform(dpr, 0, 0, dpr, 0, 0); ax.clearRect(0, 0, w, h); ax.globalCompositeOperation = 'lighter'; ax.shadowBlur = 8;
      for (const q of A) {
        q.y -= .0006 * q.s; if (q.y < -.02) { q.y = 1.02; q.x = Math.random(); }
        const x = q.x * w + Math.sin(t * .6 + q.ph) * 18, y = q.y * h, near = Math.max(0, 1 - Math.hypot((x - w / 2) / (w * .55), (y - h / 2) / (h * .5)));
        const a = (.15 + .85 * near) * aura * (.55 + .45 * Math.sin(t * 2 + q.ph));
        ax.fillStyle = ax.shadowColor = q.c ? `rgba(92,225,255,${a})` : `rgba(255,255,255,${a * .9})`; ax.beginPath(); ax.arc(x, y, q.r, 0, 6.283); ax.fill();
      }
      ax.shadowBlur = 0; ax.globalCompositeOperation = 'source-over';
      if (word && P.length) draw(fill, t);
    };
    gsap.ticker.add(frame);
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    // the preloader: ~1.6 s at least, and never done before the window's own load
    const intro = async () => {
      lock(true);
      await Promise.race([document.fonts ? document.fonts.load('800 40px Alexandria') : null, wait(1500)]);
      if (dead) return; build(); word = true; gsap.set(halo, {opacity: .15, scale: .7});
      let loaded = document.readyState === 'complete'; const onLoad = () => { loaded = true; }; addEventListener('load', onLoad);
      await new Promise<void>((done) => { const t0 = performance.now();
        const tick = () => { if (dead) return done(); const k = Math.min(1, (performance.now() - t0) / 1600), p = loaded ? k : Math.min(k, .9), e = 1 - (1 - p) ** 2.2;
          fill = e; aura = .3 + .7 * e; gsap.set(halo, {opacity: .15 + .85 * e, scale: .7 + .3 * e}); num.textContent = String(Math.round(e * 100)).padStart(3, '0'); if (p >= 1) done(); else requestAnimationFrame(tick); };
        tick(); });
      removeEventListener('load', onLoad); if (dead) return;
      try { sessionStorage.setItem('csIntro', '1'); } catch {}
      gsap.to(halo, {scale: 1.25, duration: .5, ease: 'power2.out'});
      await wait(350);
      gsap.to(cur, {'--r': '48px', duration: .5, ease: 'power2.out'});
      await gsap.to(cur, {yPercent: -101, duration: 1.1, ease: 'expo.inOut'});
      html.classList.add('cs-seen'); lock(false);
    };

    // the page change
    const go = async (href: string, name: string) => {
      if (!W) build(); lock(true); word = false; aura = 1; nm.textContent = name; gsap.set([cv, num], {opacity: 0}); gsap.set(halo, {opacity: .8, scale: .9}); gsap.set(nm, {opacity: 1, y: 30});
      gsap.set(cur, {yPercent: -101, '--r': '48px'});
      gsap.to(cur, {'--r': '0px', duration: .4, delay: .35, ease: 'power2.in'});
      gsap.to(nm, {y: 0, duration: .9, delay: .2, ease: 'expo.out'});
      gsap.to(halo, {scale: 1.15, duration: 1.4, delay: .3, ease: 'sine.out'});
      await gsap.to(cur, {yPercent: 0, duration: .75, ease: 'expo.inOut'});
      if (dead) return;
      // change the page behind it, and wait for it to arrive (or 3 s at most)
      await Promise.race([new Promise<void>((r) => { arrived.current = r; router.push(href); }), wait(3000)]);
      await wait(300); if (dead) return;
      gsap.to(nm, {y: -40, opacity: 0, duration: .5, ease: 'power2.in'});
      gsap.to(cur, {'--r': '48px', duration: .4, ease: 'power2.out'});
      await gsap.to(cur, {yPercent: -101, duration: 1, delay: .1, ease: 'expo.inOut'});
      lock(false);
    };
    // any click on a link to another page of this site (left button, no modifier, same tab)
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !(u.pathname in NAMES) || u.pathname === location.pathname) return;
      e.preventDefault(); if (busy) return;
      go(u.pathname + u.search + u.hash, NAMES[u.pathname]);
    };
    document.addEventListener('click', onClick, true);

    // y: 0 drops the offset gsap would read from the CSS that keeps the curtain up before this runs
    gsap.set(cur, {y: 0, yPercent: html.classList.contains('cs-seen') ? -101 : 0});
    if (!html.classList.contains('cs-seen')) intro();
    return () => {
      dead = true; gsap.ticker.remove(frame); document.removeEventListener('click', onClick, true);
      removeEventListener('wheel', block, true); removeEventListener('touchmove', block, true); removeEventListener('keydown', block, true);
      gsap.killTweensOf([cur, nm, halo]);
    };
  }, [router]);

  return (
    <div ref={ov} className="cur-ov" aria-hidden="true">
      <div className="cur"><canvas className="cur-aura"/><div className="cur-halo"/><canvas className="cur-word"/><p className="cur-name"/><p className="cur-n"/></div>
    </div>
  );
}
