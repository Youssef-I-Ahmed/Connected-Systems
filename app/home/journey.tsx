'use client';
// Home: hero → logo → services network → the mark lands in the footer. The scene lives in ./journey-run.js;
// with reduced motion or no WebGL the page stays a plain photo hero followed by the five services.
import Link from 'next/link';
import {useEffect, useRef} from 'react';
import {useLang} from '../i18n';
import {SERVICES} from './services';
import {STANDARD} from '../standard';
import './journey.css';

const UP = STANDARD.heroTop ? '-tall' : ''; // as PHOTOS in journey-run.js
const Arrow = () => <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3 9h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// services: the Services page — the same network and cards, without the hero: the dots gather into the mark, open into
// the network, and the scroll tours the five services, then lands in the footer's logo.
export function Journey({services = false}: {services?: boolean}) {
  const {lang, t, to} = useLang();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false, gen = 0;
    const start = () => { const my = ++gen;
      import('./journey-run').then(({startJourney}) => root.current && startJourney(root.current, {services, lang}))
        .then((s) => { if (!s) return; if (dead || my !== gen) s(); else stop = s; }); };
    start();
    // each screen shape has its own photo (PHOTOS in journey-run.js): crossing from one to another rebuilds the scene
    const shapes = ['(max-aspect-ratio: 13/20)', '(max-aspect-ratio: 1/1)'].map((q) => matchMedia(q));
    const reshape = () => { stop?.(); stop = undefined; start(); };
    shapes.forEach((m) => m.addEventListener('change', reshape));
    return () => { dead = true; shapes.forEach((m) => m.removeEventListener('change', reshape)); stop?.(); };
  }, [services, lang]);

  const Title = services ? 'h1' : 'h2';
  return (
    <div ref={root} className={'jy' + (services ? ' jy-svc-page' : '')}>
      <canvas className="jy-gl" aria-hidden="true"/>
      <section className="jy-hero" aria-labelledby="jy-title">
        <div className="jy-pin">
          {!services && <>
          <picture>
            <source media="(max-aspect-ratio: 13/20)" srcSet={`/assets/hero-mobile${UP}.webp`} width={941} height={UP ? 1752 : 1472}/>
            <source media="(max-aspect-ratio: 1/1)" srcSet={`/assets/hero-tablet${UP}.webp`} width={1086} height={UP ? 1531 : 1448}/>
            <img className="jy-photo" src="/assets/hero-original.jpg" width={2560} height={1440}
                 alt={t('Architectural visualisation of the Connected Systems ∞ mark as a building in a city')}/>
          </picture>
          <div className="jy-wash" aria-hidden="true"/>
          <div className="jy-grid">
            <div className="jy-copy">
              <h1 id="jy-title">{t('CONNECTIONS THAT')}<br/> {t('REVOLUTIONISE.')}</h1>
              <p className="jy-sub">{t('MAKING TECHNOLOGY')}<br/> {t('MAKE SENSE!')}</p>
              <div className="jy-cta">
                <Link className="btn" href={to('/contact')}>{t('Get Started')}<span className="arrow"><Arrow/><Arrow/></span></Link>
              </div>
            </div>
          </div>
          <div className="jy-caption" aria-hidden="true"><p className="c1">{t('Look closer.')} <em>{t('It was always made of connections.')}</em></p></div>
          </>}
          <div className="jy-top"><Title id="jy-svc">{t('SERVICES')}</Title><span className="jy-count" dir="ltr" aria-hidden="true"><b>01</b> / 05</span></div>
          <div className="jy-panel" aria-labelledby="jy-svc">
            {SERVICES.map((s) => (
              <article className="jy-card" key={s.n}>
                <span className="n">{s.n}</span><h3>{t(s.name)}</h3><p>{t(s.desc)}</p>
                {!services && <Link className="more" href={to('/services')}>{t('Learn more')}<svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7h9m-3.5-3.5L11 7l-3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></Link>}
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
