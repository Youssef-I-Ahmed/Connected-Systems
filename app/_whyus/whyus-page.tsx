'use client';
// Why Us: WHY US? splits apart (WHY to the top left, US? to the bottom right) and the paragraph rises between them;
// then the six reasons, with a braid of dots running down to each one, which at the sixth draws the emblem and,
// at the footer, flies into its logo. The motion lives in ./whyus-run.js; with reduced motion the page is static.
// Tuned in public/whyus-lab/mix.html?i=split&l=i6.
import {useEffect, useRef} from 'react';
import './whyus.css';

const LEAD = "Choosing the right technology is about more than finding the right tools. It's about finding the right connections between your business needs, technological possibilities, and long-term ambitions. At Connected Systems, we bring these elements together to create digital solutions that are purposeful, practical, and built for what comes next.";

export function WhyUsPage({reasons}: {reasons: string[][]}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    import('./whyus-run').then(({startWhyUs}) => root.current && startWhyUs(root.current, () => dead)).then((s) => { if (!s) return; if (dead) s(); else stop = s; });
    return () => { dead = true; stop?.(); };
  }, []);
  return (
    <div ref={root} className="wy">
      <canvas className="wy-cv" aria-hidden="true"/>
      <section className="wy-split" aria-label="Why us">
        <div className="wy-pin">
          <h1 aria-label="WHY US?"><span className="w1" aria-hidden="true">WHY</span> <span className="w2" aria-hidden="true">US?</span></h1>
          <div className="wy-lead"><span className="wy-eyebrow">CONNECTED SYSTEMS</span><p>{LEAD}</p></div>
        </div>
      </section>
      <section className="wy-reasons" aria-label="Six reasons">
        <div className="wy-head"><span className="wy-eyebrow">SIX REASONS</span><span className="wy-num">01 — 06</span></div>
        <div className="wy-items">
          {reasons.map(([t, d], i) => (
            <article key={t} className={i % 2 ? 'r' : 'l'}>
              <span className="wy-num">{String(i + 1).padStart(2, '0')} / 06</span><h2>{t}</h2><p>{d}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
