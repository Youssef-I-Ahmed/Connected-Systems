'use client';
// Connect: the emblem on the left is drawn in its own dots, with loose dots circling it along its ∞ and dust drifting
// over the blue (./contact-run.js). The form's fields are soft boxes; click one and the box melts into a single indigo
// line while its label lifts to the top. Fields, wording and order are as on Figma. Tuned in public/connect-lab
// (b1-aura.html, f1-box-line.html).
import {useEffect, useRef, useState} from 'react';
import './contact.css';

function Field({name, label, type = 'text', area = false, required = false}: {name: string, label: string, type?: string, area?: boolean, required?: boolean}) {
  return (
    <label className={'fld' + (area ? ' ta' : '')}>
      {area ? <textarea name={name} placeholder=" " required={required}/> : <input type={type} name={name} placeholder=" " required={required}/>}
      <span className="lb">{label}</span>
    </label>
  );
}

export function ContactPage() {
  const [status, setStatus] = useState('');
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    import('./contact-run').then(({startContact}) => root.current && startContact(root.current, () => dead)).then((s) => { if (!s) return; if (dead) s(); else stop = s; });
    return () => { dead = true; stop?.(); };
  }, []);
  return (
    <section ref={root} className="contact">
      <aside>
        <canvas className="dc" aria-hidden="true"/>
        <h1>LET’S CONNECT!</h1><p>☎　+1012 3456 789</p><p>✉　demo@gmail.com</p><p>⌖　132 Dartmouth Street</p>
        <div className="emb"><img src="/assets/contact.png" alt="Blue infinity sculpture"/></div>
      </aside>
      <form className="fx" onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const body = Array.from(d.entries()).map(([k, v]) => `${k}: ${v}`).join('\n');
        window.location.href = 'mailto:demo@gmail.com?subject=' + encodeURIComponent('Connected Systems inquiry') + '&body=' + encodeURIComponent(body);
        setStatus('Your email app should open with your inquiry. Please review and send it there.');
      }}>
        <div className="form-row"><Field name="Full name" label="Full Name" required/><Field name="Phone" label="Phone Number" type="tel"/></div>
        <Field name="Email" label="Email" type="email" required/>
        <Field name="Company" label="Company / Organization"/>
        <Field name="Interest" label="What are you interested in?" area required/>
        <Field name="Inquiry" label="Tell us more about your inquiry..." area required/>
        <button className="pill" type="submit"><span>Send Message</span></button>
        <p className="form-note" role="status">{status || 'This demo opens your email application; no message is sent automatically.'}</p>
      </form>
    </section>
  );
}
