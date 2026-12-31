// About page · the ∞ in glittering dots on a night-blue sky beside the About text, whose light and aura breathe slowly; it moves aside for VISION (on blue, the dots turn white) and MISSION
// (on white, indigo again: each dot takes the colour of the section under it), then, as on the home page, each dot flies
// down into the footer's logo. Tuned in public/about-lab/g-lobes.html.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Field, fieldImage } from './field';
import { oneScroll } from '../one-scroll';
import { EVERY, hasMouse, iphoneLight } from '../touch';

gsap.registerPlugin(ScrollTrigger);

// split a paragraph into word spans, keeping the copy exactly as written
function words(el) {
  const t = el.textContent.trim(); el.textContent = '';
  // Arabic: a Latin name (Connected Systems) and the word before it stay one piece
  return t.split(document.documentElement.dir === 'rtl' ? /\s+(?![A-Za-z])/ : /\s+/).map((w, i, a) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; el.append(s); if (i < a.length - 1) el.append(' '); return s; });
}

export async function startAbout(root, cancelled = () => false) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ftMark = document.querySelector('.ft .ft-mark');
  if (reduce) return () => {};
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = '/assets/mark.png'; }).catch(() => null);
  if (!img || cancelled() || !root.isConnected) return () => {};   // nothing started: the page left (or remounted) meanwhile

  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true }); window.__csLenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const lr = (t) => lenis.raf(t * 1000); gsap.ticker.add(lr); gsap.ticker.lagSmoothing(0);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const canvas = root.querySelector('.ab-dots');
  const narrow = () => innerWidth <= 760;
  const rtl = document.documentElement.dir === 'rtl', side = (x) => innerWidth * (rtl ? 1 - x : x);   // Arabic: the words on the right, the mark on the left
  const F = Field(canvas, { n: narrow() ? (iphoneLight() ? 4500 : 7000) : 12000 });
  const sec = { v: root.querySelector('.ab-vm.v'), m: root.querySelector('.ab-vm.m') };

  const ctx = gsap.context(() => {
    // About: the mark beside the words (on phones: above them)
    // on phones it sits in the space above the words and scrolls away with them, so the words never pass under it
    const about = root.querySelector('.ab-about');
    F.add('mark', fieldImage(img, () => { const w = narrow() ? innerWidth * .86 : Math.min(innerWidth * .44, 640);
      if (narrow()) { const r = about.getBoundingClientRect(), pt = parseFloat(getComputedStyle(about).paddingTop) || innerHeight * .46;
        return { x: innerWidth / 2, y: r.top + pt * .52, w }; }
      return { x: side(.72), y: innerHeight * .52, w }; }), { live: narrow() });
    // VISION / MISSION: the mark keeps the right, the words the left
    F.add('side', fieldImage(img, () => { const w = narrow() ? innerWidth * .8 : Math.min(innerWidth * .4, 600);
      return { x: narrow() ? innerWidth / 2 : side(.73), y: narrow() ? innerHeight * .3 : innerHeight * .52, w }; }));
    // the footer's logo: follows the page as it scrolls
    F.add('foot', fieldImage(img, () => { const r = ftMark.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; }), { live: true });
    F.W.mark = 1;
    F.S.darkEls = [root.querySelector('.ab-about'), sec.v,
      () => { const r = sec.m.getBoundingClientRect(); return { top: r.top, bottom: r.top + innerHeight * .2 }; }]; // MISSION's top, where the blue fades out // over the night-blue About and the blue VISION the dots are glitter; indigo on white
    F.S.flyFrom = 'side'; F.S.flyTo = 'foot';
    // no hover: the dots stay put under the cursor. The light: Breathe, as chosen in public/glow-lab/b-breathe.html (light 1.3, aura 1, speed 1.7, white; on white: light 2, aura .9)
    Object.assign(F.S, { hover: false, mode: 'breathe', speed: 1.7, light: 1.3, aura: 1, whiteLight: 2, whiteAura: .9 });
    if (EVERY && !hasMouse()) F.S.speed = 5.5 / EVERY; // one breath per pass, as everything else on touch screens

    gsap.to(F.S, { gather: 1, duration: 1.6, ease: 'power2.out', delay: .2 });
    gsap.to(F.S, { glow: 1, duration: 1.4, ease: 'power1.inOut', delay: 1.4 });     // then the light starts running round the ∞
    gsap.from(root.querySelectorAll('.ab-about h1, .ab-about .ab-eyebrow'), { y: 40, opacity: 0, stagger: .1, duration: 1.1, ease: 'expo.out', delay: .1 });
    gsap.from(words(root.querySelector('.ab-about .ab-copy')), { opacity: 0, y: 10, stagger: .006, duration: .6, ease: 'power2.out', delay: .35 });

    // VISION / MISSION: the outline fills, the sentence rises
    root.querySelectorAll('.ab-vm').forEach((s) => {
      gsap.timeline({ scrollTrigger: { trigger: s, start: 'top top', end: 'bottom bottom', scrub: .6 } })
        .to(s.querySelector('.fill'), { clipPath: 'inset(0 0% 0 0%)', ease: 'none', duration: 1 }, 0)
        .from(words(s.querySelector('p')), { opacity: 0, y: 14, stagger: .03, duration: .3 }, .35);
    });
    // the mark moves aside as VISION comes up
    gsap.timeline({ scrollTrigger: { trigger: sec.v, start: 'top 85%', end: 'top top', scrub: .8 } })
      .to(F.W, { mark: 0, side: 1, duration: 1, ease: 'power1.inOut' });
    // the footer: as on the home page, the mark comes down and settles into the footer's logo, then the real logo takes over
    if (ftMark) {
      gsap.set(ftMark, { opacity: 0 });
      gsap.timeline({ scrollTrigger: { trigger: document.querySelector('.ft-line'), start: 'top bottom', end: () => '+=' + ftMark.closest('.ft').offsetHeight, scrub: .6 } })
        // timed and eased as on the home page, and the dots hold their places in the shape, so it travels whole, not as a trail
        .to(F.S, { rigid: 1, duration: .06 }, 0)
        .to(F.S, { fly: 1, duration: 1, ease: 'power2.inOut' }, 0)
        .to(ftMark, { opacity: 1, duration: .12 }, .96)
        .to(F.S, { out: 1, duration: .12 }, .98);
    }
  }, root);
  ScrollTrigger.refresh();
  // one scroll, one scene: About (its foot too, where it is taller than the screen), VISION filled, MISSION filled, the footer
  const endOf = (el) => el.getBoundingClientRect().bottom + scrollY - innerHeight;
  const loose = oneScroll(lenis, () => [0, endOf(root.querySelector('.ab-about')), endOf(sec.v), endOf(sec.m)], (a, b) => (Math.max(a, b) === 1 ? 1.4 : 1.8));

  return () => {
    loose();
    ctx.revert(); F.stop(); gsap.ticker.remove(lr); lenis.destroy();
    if (window.__csLenis === lenis) delete window.__csLenis;
    if (ftMark) ftMark.style.opacity = '';
  };
}
