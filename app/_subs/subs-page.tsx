'use client';
// Subsidiaries: each company's real logo mark (public/assets/subs/mark-N.svg, redrawn sharp from the logo files), one
// at a time; scrolling, the mark breaks into fine dots in its own colours, the dots gather into the next mark, and the
// real mark takes over again. Under the cursor the mark gives way in dots. The motion lives in ./subs-run.js (WebGL);
// with reduced motion the page is a plain list of the eight logos. Names and lines are the ones the logos carry.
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

// each mark's width, in the units subs-run.js lays them out in (its width in the logo file's pixels / 250)
const MARK_W = [0.628, 0.536, 0.548, 0.524, 0.532, 0.532, 0.536, 0.56];

export function SubsidiariesPage() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    import('./subs-run').then(({startSubs}) => root.current && startSubs(root.current, () => dead)).then((s) => { if (!s) return; if (dead) s(); else stop = s; });
    return () => { dead = true; stop?.(); };
  }, []);
  // The pinned screen is in the page from the start, showing the first company's mark, so a refresh never flashes the
  // list or a blank screen while the dots get ready.
  return (
    <div ref={root} className="sb">
      <section className="sb-run" aria-labelledby="sb-t">
        <div className="sb-pin">
          <div className="sb-head"><div><p className="sb-eyebrow">CONNECTED SYSTEMS</p><h1 id="sb-t">SUBSIDIARIES</h1></div><p className="sb-count" aria-hidden="true"><b>01</b> / 08</p></div>
          <div className="sb-marks" aria-hidden="true">{SUBS.map(([n], i) => <img key={n} src={'/assets/subs/mark-' + i + '.svg'} alt="" className={i ? undefined : 'on'} decoding="async" style={{'--w': MARK_W[i]} as React.CSSProperties}/>)}</div>
          <canvas aria-hidden="true"/>
          <div className="sb-now" aria-hidden="true"><p className="sb-name">{'Connected ' + SUBS[0][0]}</p><p className="sb-line" style={{color: SUBS[0][2]}}>{SUBS[0][1]}</p></div>
        </div>
        <ul className="sb-list">
        {SUBS.map(([n, line, color], i) => (
          <li key={n} data-color={color}>
            <img src={'/assets/subs/mark-' + i + '.svg'} alt="" width={157} height={68}/>
            <h2>Connected {n}</h2><p>{line}</p>
          </li>
        ))}
        </ul>
      </section>
    </div>
  );
}
