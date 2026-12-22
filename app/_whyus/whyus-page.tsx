'use client';
// Why Us: WHY US? splits apart (WHY to the top left, US? to the bottom right) and the paragraph rises between them;
// then the six reasons, with a braid of dots running down to each one, which at the sixth draws the emblem and,
// at the footer, flies into its logo. The motion lives in ./whyus-run.js; with reduced motion the page is static.
// Tuned in public/whyus-lab/mix.html?i=split&l=i6.
import {useEffect, useRef} from 'react';
import {useLang} from '../i18n';
import './whyus.css';

const LEAD = "Choosing the right technology is about more than finding the right tools. It's about finding the right connections between your business needs, technological possibilities, and long-term ambitions. At Connected Systems, we bring these elements together to create digital solutions that are purposeful, practical, and built for what comes next.";

export function WhyUsPage({reasons}: {reasons: string[][]}) {
  const {t} = useLang();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    import('./whyus-run').then(({startWhyUs}) => root.current && startWhyUs(root.current, () => dead)).then((s) => { if (!s) return; if (dead) s(); else stop = s; });
    return () => { dead = true; stop?.(); };
  }, []);
  return (
    <div ref={root} className="wy">
      <canvas className="wy-cv" aria-hidden="true"/>
      <section className="wy-split" aria-label={t('Why us')}>
        <div className="wy-pin">
          <h1 aria-label={t('WHY US?')}><span className="w1" aria-hidden="true">{t('WHY')}</span> <span className="w2" aria-hidden="true">{t('US?')}</span></h1>
          <div className="wy-lead"><span className="wy-eyebrow">{t('CONNECTED SYSTEMS')}</span><p>{t(LEAD)}</p></div>
        </div>
      </section>
      <section className="wy-reasons" aria-label={t('Six reasons')}>
        <div className="wy-head"><span className="wy-eyebrow">{t('SIX REASONS')}</span><span className="wy-num" dir="ltr">01 — 06</span></div>
        <div className="wy-items">
          {reasons.map(([name, d], i) => (
            <article key={name} className={i % 2 ? 'r' : 'l'}>
              <span className="wy-num" dir="ltr">{String(i + 1).padStart(2, '0')} / 06</span><h2>{name}</h2><p>{d}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
