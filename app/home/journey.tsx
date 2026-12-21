'use client';
// Home: hero → logo → services network → the mark lands in the footer. The scene lives in ./journey-run.js;
// with reduced motion or no WebGL the page stays a plain photo hero followed by the five services.
import Link from 'next/link';
import {useEffect, useRef} from 'react';
import {SERVICES} from './services';
import './journey.css';

const Arrow = () => <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3 9h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// services: the Services page — the same network and cards, without the hero: the dots gather into the mark, open into
// the network, and the scroll tours the five services, then lands in the footer's logo.
export function Journey({services = false}: {services?: boolean}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false, gen = 0;
    const start = () => { const my = ++gen;
      import('./journey-run').then(({startJourney}) => root.current && startJourney(root.current, {services}))
        .then((s) => { if (!s) return; if (dead || my !== gen) s(); else stop = s; }); };
    start();
    // each screen shape has its own photo (PHOTOS in journey-run.js): crossing from one to another rebuilds the scene
    const shapes = ['(max-aspect-ratio: 13/20)', '(max-aspect-ratio: 1/1)'].map((q) => matchMedia(q));
    const reshape = () => { stop?.(); stop = undefined; start(); };
    shapes.forEach((m) => m.addEventListener('change', reshape));
    return () => { dead = true; shapes.forEach((m) => m.removeEventListener('change', reshape)); stop?.(); };
  }, [services]);

  const Title = services ? 'h1' : 'h2';
  return (
    <div ref={root} className={'jy' + (services ? ' jy-svc-page' : '')}>
      <canvas className="jy-gl" aria-hidden="true"/>
      <section className="jy-hero" aria-labelledby="jy-title">
        <div className="jy-pin">
          {!services && <>
          <picture>
            <source media="(max-aspect-ratio: 13/20)" srcSet="/assets/hero-mobile.webp" width={941} height={1472}/>
            <source media="(max-aspect-ratio: 1/1)" srcSet="/assets/hero-tablet.webp" width={1086} height={1448}/>
            <img className="jy-photo" src="/assets/hero-original.jpg" width={2560} height={1440}
                 alt="Architectural visualisation of the Connected Systems ∞ mark as a building in a city"/>
          </picture>
          <div className="jy-wash" aria-hidden="true"/>
          <div className="jy-grid">
            <div className="jy-copy">
              <h1 id="jy-title">CONNECTIONS THAT<br/> REVOLUTIONISE.</h1>
              <p className="jy-sub">MAKING TECHNOLOGY<br/> MAKE SENSE!</p>
              <div className="jy-cta">
                <Link className="btn" href="/contact">Get Started<span className="arrow"><Arrow/><Arrow/></span></Link>
              </div>
            </div>
          </div>
          <div className="jy-caption" aria-hidden="true"><p className="c1">Look closer. <em>It was always made of connections.</em></p></div>
          </>}
          <div className="jy-top"><Title id="jy-svc">SERVICES</Title><span className="jy-count" aria-hidden="true"><b>01</b> / 05</span></div>
          <div className="jy-panel" aria-labelledby="jy-svc">
            {SERVICES.map((s) => (
              <article className="jy-card" key={s.n}>
                <span className="n">{s.n}</span><h3>{s.name}</h3><p>{s.desc}</p>
                {!services && <Link className="more" href="/services">Learn more<svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7h9m-3.5-3.5L11 7l-3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></Link>}
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
