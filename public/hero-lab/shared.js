// Connected Systems · hero lab · shared behaviour (classic script, runs after GSAP)
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // The hero image as a WebGL texture. Opened straight from disk (file://), browsers refuse
  // to hand local images to WebGL, so fall back to an embedded copy.
  function heroSrc() {
    if (location.protocol !== 'file:') return Promise.resolve('assets/hero.jpg');
    if (window.CS_HERO_DATA) return Promise.resolve(window.CS_HERO_DATA);
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'assets/hero-data.js';
      s.onload = () => resolve(window.CS_HERO_DATA);
      s.onerror = () => resolve('assets/hero.jpg');
      document.head.append(s);
    });
  }
  window.CS = { reduce, finePointer, heroSrc };
  // Lab pages always start at the top so the scroll story plays from the beginning.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  if (window.gsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
  }

  // Smooth scroll keeps native scrolling underneath (no hijack); off for reduced motion.
  if (!reduce && window.Lenis && window.gsap) {
    const lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.CS.lenis = lenis;
  }

  // Buttons: fill origin follows pointer; gentle magnetic pull on fine pointers.
  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', `${e.clientX - r.left}px`);
      btn.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
    if (!finePointer || reduce || !window.gsap) return;
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' });
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.18);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.28);
    });
    btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
})();
