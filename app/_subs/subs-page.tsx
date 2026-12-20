'use client';
// Subsidiaries: one cloud of fine dots draws each company's logo in turn, in its own colours; scrolling, the dots let go
// of one logo and gather into the next, and they give way around the cursor. The motion lives in ./subs-run.js
// (WebGL); with reduced motion, or before it starts, the page is a plain list of the eight logos. Names and lines are
// the ones the logos carry. Tuned in public/subs-lab/d-morph.html.
import {useEffect, useRef} from 'react';
import './subs.css';

const SUBS: [string, string, string][] = [
  ['Capital', 'Funding Access & Financial Solutions', '#173F35'],
  ['Ventures', 'Business Building & Development', '#33201A'],
  ['Identity', 'Brand Strategy & Communication', '#C08F22'],
  ['Knowledge', 'Personal Learning & Professional Growth', '#034545'],
  ['Potential', 'Organisational Learning & Capability Advancement', '#4C3C70'],
  ['Conversions', 'Customer Acquisition & Conversion', '#491017'],
  ['Flow', 'Business Automation & Integration', '#505A60'],
  ['Systems', 'Technology & Digital Innovation', '#151E89'],
];

export function SubsidiariesPage() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    import('./subs-run').then(({startSubs}) => root.current && startSubs(root.current, () => dead)).then((s) => { if (!s) return; if (dead) s(); else stop = s; });
    return () => { dead = true; stop?.(); };
  }, []);
  return (
    <div ref={root} className="sb">
      <section className="sb-run" aria-hidden="true">
        <div className="sb-pin">
          <canvas/>
          <div className="sb-now"><p className="sb-name"/><p className="sb-line"/></div>
        </div>
      </section>
      <div className="sb-head"><div><p className="sb-eyebrow">CONNECTED SYSTEMS</p><h1>SUBSIDIARIES</h1></div><p className="sb-count" aria-hidden="true"/></div>
      <ul className="sb-list">
        {SUBS.map(([n, line, color], i) => (
          <li key={n} data-color={color}>
            <img src={'/assets/subs/logo-' + i + '.png'} alt="" width={240} height={97}/>
            <h2>Connected {n}</h2><p>{line}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
