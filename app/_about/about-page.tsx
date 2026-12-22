'use client';
// About: the About text beside the ∞ in dots, then VISION (on blue) and MISSION (on white); the dots end in the
// footer's logo. The motion lives in ./about-run.js; with reduced motion the page is static.
import {useEffect, useRef} from 'react';
import {useLang} from '../i18n';
import './about.css';

const ABOUT = 'As the technology and digital innovation subsidiary of Connected Group, Connected Systems connects business needs with technological possibilities, turning complex challenges into practical digital solutions. Through software development, digital implementation, and customised technology solutions, we bring together the expertise, systems, and innovations businesses need to operate smarter and evolve. From websites and mobile applications to e-commerce platforms and integrated management systems, we transform ideas into connected, scalable digital capabilities. Because technology should do more than work. It should work together, make sense, and make a difference.';

export function AboutPage() {
  const {t} = useLang();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    import('./about-run').then(({startAbout}) => root.current && startAbout(root.current, () => dead)).then((s) => { if (!s) return; if (dead) s(); else stop = s; });
    return () => { dead = true; stop?.(); };
  }, []);
  return (
    <div ref={root} className="ab">
      <canvas className="ab-dots" aria-hidden="true"/>
      <section className="ab-about" aria-labelledby="ab-t">
        <div>
          <h1 id="ab-t">{t('About')}</h1>
          <p className="ab-eyebrow">{t('CONNECTED SYSTEMS')}</p>
          <p className="ab-copy">{t(ABOUT)}</p>
        </div>
      </section>
      <section className="ab-vm v dark" aria-labelledby="ab-v">
        <div className="ab-vm-pin"><div className="ab-vm-in">
          <h2 id="ab-v">{t('VISION')}<span className="fill" aria-hidden="true">{t('VISION')}</span></h2>
          <div><span className="ab-num">01</span><p>{t('To create a world where technology connects possibilities, removes limitations, and revolutionises the way businesses operate and evolve.')}</p></div>
        </div></div>
      </section>
      <section className="ab-vm m" aria-labelledby="ab-m">
        <div className="ab-vm-pin"><div className="ab-vm-in">
          <h2 id="ab-m">{t('MISSION')}<span className="fill" aria-hidden="true">{t('MISSION')}</span></h2>
          <div><span className="ab-num">02</span><p>{t('To bridge the gap between business needs and technological possibilities by connecting the right expertise, systems, and innovations to deliver intelligent, integrated, and impactful digital solutions.')}</p></div>
        </div></div>
      </section>
    </div>
  );
}
