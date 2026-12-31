'use client';
// The curtain: the preloader and the page change, in one cover that lives in the layout (so it stays across pages).
// Preloader, once per visit: on night indigo, CONNECTED SYSTEMS in dots, as in the footer, lights up white with a cyan
// glow from left to right as the page loads, inside a cyan aura of drifting dots; then the cover lifts away like a
// curtain, its rounded lower edge following. Page change: a click on any link inside the site drops the curtain with
// the next page's name; the page changes behind it, and it lifts again. With reduced motion there is neither.
// Kept light: everything is drawn once, up front; what moves is only transform, opacity and a mask, on the GPU.
import {useEffect, useRef} from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {gsap} from 'gsap';
import {useLang} from '../i18n';
import {hrefFor} from '../lang';
import {sharp} from '../touch';
import './curtain.css';

const NAMES: Record<string, string> = {'/': 'HOME', '/about': 'ABOUT', '/subsidiaries': 'SUBSIDIARIES', '/services': 'SERVICES', '/why-us': 'WHY US', '/careers': 'CAREERS', '/contact': 'CONNECT'};
const KEYS = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);

export function Curtain() {
  const {lang, t} = useLang();
  const ov = useRef<HTMLDivElement>(null), router = useRouter(), path = usePathname();
  const arrived = useRef<(() => void) | null>(null);
  useEffect(() => { arrived.current?.(); arrived.current = null; }, [path]);

  useEffect(() => {
    // the pages of this language, by address; the link to the other language is not among them: it loads that page afresh
    const names = Object.fromEntries(Object.entries(NAMES).map(([p, n]) => [hrefFor(lang, p), t(n)]));
    const root = ov.current!, cur = root.firstElementChild as HTMLElement, html = document.documentElement;
    const $ = <T extends Element>(s: string) => cur.querySelector(s) as T;
    const word = $<HTMLElement>('.cur-word'), ghost = $<HTMLCanvasElement>('.cur-ghost'), lit = $<HTMLCanvasElement>('.cur-lit');
    const aura = $<HTMLElement>('.cur-aura'), halo = $<HTMLElement>('.cur-halo'), nm = $<HTMLElement>('.cur-name'), num = $<HTMLElement>('.cur-n');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { html.classList.add('cs-seen'); return; }
    let dead = false, busy = false, built = false;

    // while the curtain is down nothing scrolls behind it
    const block = (e: Event) => { if (busy && !(e instanceof KeyboardEvent && !KEYS.has(e.key))) { e.preventDefault(); e.stopImmediatePropagation(); } };
    const lock = (on: boolean) => { busy = on; root.classList.toggle('on', on); const l = (window as any).__csLenis; if (l) on ? l.stop() : l.start(); };
    addEventListener('wheel', block, {capture: true, passive: false}); addEventListener('touchmove', block, {capture: true, passive: false}); addEventListener('keydown', block, true);

    // the drifting dots: drawn once into two tall layers that CSS slides upward forever (see .cur-aura i)
    const drawAura = () => {
      const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5), n = w < 700 ? 45 : 90;
      aura.querySelectorAll('canvas').forEach((c, li) => {
        c.width = w * dpr; c.height = h * 2 * dpr; const g = c.getContext('2d')!; g.scale(dpr, dpr);
        for (let i = 0; i < n; i++) {
          const x = Math.random() * w, y = Math.random() * h, r = (li ? .5 : .8) + Math.random() * (li ? 1 : 1.6), rgb = Math.random() < .55 ? '92,225,255' : '255,255,255';
          const near = Math.max(0, 1 - Math.hypot((x - w / 2) / (w * .55), (y - h / 2) / (h * .5))), a = .25 + .75 * near;
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 4);
          gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.25, `rgba(${rgb},${a * .5})`); gr.addColorStop(1, `rgba(${rgb},0)`);
          // twice, a screen apart, so the layer loops without a seam
          for (const oy of [0, h]) { g.save(); g.translate(x, y + oy); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 4, 0, 6.283); g.fill(); g.restore(); }
        }
      });
    };
    // the wordmark's dots, as in the footer, drawn once twice over: a faint ghost, and the lit white-and-cyan with its
    // glow baked in; the fill is a mask sliding across the lit one
    const build = () => {
      const dpr = sharp(), W = Math.round(Math.min(innerWidth * .88, 1100)), two = innerWidth < 700;
      const fs = two ? W / 6.4 : W / 11.2, H = Math.round(fs * (two ? 2.1 : 1.05)), pad = 24;
      const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d', {willReadFrequently: true})!;
      g.font = `800 ${fs}px Alexandria, Inter, sans-serif`; (g as any).letterSpacing = `${-fs * .04}px`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (two) { g.fillText('CONNECTED', W / 2, H * .27); g.fillText('SYSTEMS', W / 2, H * .75); } else g.fillText('CONNECTED SYSTEMS', W / 2, H / 2);
      const d = g.getImageData(0, 0, W, H).data, step = W < 600 ? 2.5 : 3.5, r = step * .3;
      const dots = document.createElement('canvas'); dots.width = (W + pad * 2) * dpr; dots.height = (H + pad * 2) * dpr; const dg = dots.getContext('2d')!;
      for (const c of [ghost, lit]) { c.width = dots.width; c.height = dots.height; c.style.width = W + pad * 2 + 'px'; c.style.height = H + pad * 2 + 'px'; }
      const gg = ghost.getContext('2d')!; gg.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr); gg.fillStyle = 'rgba(255,255,255,.1)';
      dg.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
      for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) if (d[((y | 0) * W + (x | 0)) * 4 + 3] > 128) {
        gg.fillRect(x - r, y - r, r * 2, r * 2); dg.fillStyle = Math.random() > .82 ? '#5CE1FF' : '#fff'; dg.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const lg = lit.getContext('2d')!; lg.globalCompositeOperation = 'lighter';
      lg.filter = `blur(${6 * dpr}px)`; lg.globalAlpha = .9; lg.drawImage(dots, 0, 0);
      lg.filter = `blur(${2 * dpr}px)`; lg.globalAlpha = .8; lg.drawImage(dots, 0, 0);
      lg.filter = 'none'; lg.globalAlpha = 1; lg.drawImage(dots, 0, 0);
      drawAura(); built = true;
    };
    const setFill = (f: number) => word.style.setProperty('--f', (f * 112 - 6).toFixed(2) + '%');
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const up = (dur: number, delay = 0) => gsap.to(cur, {yPercent: -101, duration: dur, delay, ease: 'expo.inOut', onComplete: () => root.classList.remove('live')});

    // the preloader: ~1.6 s at least, and never done before the window's own load
    const intro = async () => {
      lock(true); root.classList.add('live');
      await Promise.race([document.fonts ? document.fonts.load('800 40px Alexandria') : null, wait(1500)]);
      if (dead) return; build(); setFill(0); gsap.set(word, {opacity: 1}); gsap.set([aura, halo], {opacity: .3});
      let loaded = document.readyState === 'complete'; const onLoad = () => { loaded = true; }; addEventListener('load', onLoad);
      await new Promise<void>((done) => { const t0 = performance.now();
        const tick = () => { if (dead) return done(); const k = Math.min(1, (performance.now() - t0) / 1600), p = loaded ? k : Math.min(k, .9), e = 1 - (1 - p) ** 2.2;
          setFill(e); aura.style.opacity = halo.style.opacity = String(.3 + .7 * e); num.textContent = String(Math.round(e * 100)).padStart(3, '0');
          if (p >= 1) done(); else requestAnimationFrame(tick); };
        tick(); });
      removeEventListener('load', onLoad); if (dead) return;
      try { sessionStorage.setItem('csIntro', '1'); } catch {}
      gsap.to(halo, {scale: 1.2, duration: .6, ease: 'power2.out'});
      await wait(350);
      await up(1.1);
      html.classList.add('cs-seen'); lock(false);
    };

    // the page change
    const go = async (href: string, name: string) => {
      if (!built) build(); lock(true); root.classList.add('live');
      nm.textContent = name; gsap.set([word, num], {opacity: 0}); gsap.set(nm, {opacity: 1, y: 30}); gsap.set([aura, halo], {opacity: 1, scale: 1});
      gsap.set(cur, {yPercent: -101});
      gsap.to(nm, {y: 0, duration: .9, delay: .2, ease: 'expo.out'});
      await gsap.to(cur, {yPercent: 0, duration: .75, ease: 'expo.inOut'});
      if (dead) return;
      // change the page behind it, and wait for it to arrive (or 3 s at most)
      await Promise.race([new Promise<void>((r) => { arrived.current = r; router.push(href); }), wait(3000)]);
      await wait(300); if (dead) return;
      gsap.to(nm, {y: -40, opacity: 0, duration: .5, ease: 'power2.in'});
      await up(1, .1);
      lock(false);
    };
    // any click on a link to another page of this site (left button, no modifier, same tab)
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !(u.pathname in names) || u.pathname === location.pathname) return;
      e.preventDefault(); if (busy) return;
      go(u.pathname + u.search + u.hash, names[u.pathname]);
    };
    document.addEventListener('click', onClick, true);
    const onResize = () => { if (built) build(); }; addEventListener('resize', onResize);

    // y: 0 drops the offset gsap would read from the CSS that keeps the curtain up before this runs
    gsap.set(cur, {y: 0, yPercent: html.classList.contains('cs-seen') ? -101 : 0});
    if (!html.classList.contains('cs-seen')) intro();
    return () => {
      dead = true; document.removeEventListener('click', onClick, true); removeEventListener('resize', onResize);
      removeEventListener('wheel', block, true); removeEventListener('touchmove', block, true); removeEventListener('keydown', block, true);
      gsap.killTweensOf([cur, nm, halo]);
    };
  }, [router, lang]);

  return (
    <div ref={ov} className="cur-ov" aria-hidden="true">
      <div className="cur">
        <div className="cur-aura"><i><canvas/></i><i><canvas/></i></div><div className="cur-halo"/>
        <div className="cur-word"><canvas className="cur-ghost"/><canvas className="cur-lit"/></div>
        <p className="cur-name"/><p className="cur-n"/>
      </div>
    </div>
  );
}
