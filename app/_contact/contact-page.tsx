'use client';
// Connect: the emblem on the left is drawn in its own dots, with loose dots circling it along its ∞ and dust drifting
// over the blue (./contact-run.js). The form's fields are soft boxes; click one and the box melts into a single indigo
// line while its label lifts to the top. Fields, wording and order are as on Figma. Tuned in public/connect-lab
// (b1-aura.html, f1-box-line.html). app/api/contact sends the message; FormAlert says how it went.
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {useLang} from '../i18n';
import FormAlert, {type FormAlertState} from './form-alert';
import './contact.css';
import './form-alert.css';

const EMAIL = 'connect@connected.group';
type Name = 'name' | 'phone' | 'email' | 'company' | 'interest' | 'inquiry';
type Errors = Partial<Record<Name, string>>;
// what each needed field says when it is empty (English; t() gives the Arabic)
const NEEDED: Errors = {name: 'Please add your name', email: 'Please add your email', interest: 'Please tell us what interests you', inquiry: 'Please write your inquiry'};

function Field({name, label, type = 'text', area = false, max = 200, auto, error}: {name: Name, label: string, type?: string, area?: boolean, max?: number, auto?: string, error?: string}) {
  const props = {name, placeholder: ' ', maxLength: max, autoComplete: auto, required: name in NEEDED, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `ct-${name}-error` : undefined};
  return (
    <div className="fld-box">
      <label className={'fld' + (area ? ' ta' : '')}>
        {area ? <textarea {...props}/> : <input type={type} {...props}/>}
        <span className="lb">{label}</span>
      </label>
      {error && <p id={`ct-${name}-error`} className="fld-error">{error}</p>}
    </div>
  );
}

export function ContactPage() {
  const {t, lang} = useLang();
  const [alert, setAlert] = useState<FormAlertState | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const busy = useRef(false);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    import('./contact-run').then(({startContact}) => root.current && startContact(root.current, () => dead)).then((s) => { if (!s) return; if (dead) s(); else stop = s; });
    return () => { dead = true; stop?.(); };
  }, []);
  const read = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;
  function check(data: Record<string, string>) {
    const wrong: Errors = {};
    for (const name of Object.keys(NEEDED) as Name[]) if (!data[name]?.trim()) wrong[name] = t(NEEDED[name]!);
    if (!wrong.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) wrong.email = t('Please check this email, e.g. name@example.com');
    return wrong;
  }
  // a marked field lets go as soon as it is right
  function onInput(e: FormEvent<HTMLFormElement>) {
    const marked = Object.keys(errors) as Name[];
    if (!marked.length) return;
    const now = check(read(e.currentTarget));
    setErrors(Object.fromEntries(marked.filter((name) => now[name]).map((name) => [name, now[name]])));
  }
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    const form = e.currentTarget, data = read(form), wrong = check(data), names = Object.keys(wrong) as Name[];
    setErrors(wrong);
    if (names.length) {
      setAlert({kind: 'check', title: t('Almost there'), text: names.length === 1 ? wrong[names[0]] + '.' : t('A few fields still need you. We marked them for you.')});
      form.querySelector<HTMLElement>(`[name="${names[0]}"]`)?.focus();
      return;
    }
    busy.current = true;
    setAlert({kind: 'sending', title: t('Sending…'), text: t('Your message is on its way.')});
    try {
      const r = await fetch('/api/contact', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({...data, lang})});
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      setAlert({kind: 'sent', title: t('Message sent'), text: t('Thank you for reaching out. We will get back to you soon.')});
    } catch {
      setAlert({kind: 'failed', title: t('Message not sent'), text: t('Something went wrong. Please try again or email us at'), email: EMAIL});
    }
    busy.current = false;
  }
  return (
    <section ref={root} className="contact">
      <aside>
        <canvas className="dc" aria-hidden="true"/>
        <h1>{t('LET’S CONNECT!')}</h1>
        {/* the details and icons of Connected Group's own Connect page */}
        <ul className="ct-list">
          <li><svg viewBox="0 0 21.6 20.3" aria-hidden="true"><path d="M11.34 5.46C13.73 5.46 14.75 6.48 14.75 8.86L17.01 8.86C17.01 5.21 15 3.19 11.34 3.19L11.34 5.46ZM15.22 11.63C15.01 11.44 14.72 11.33 14.42 11.34C14.13 11.35 13.85 11.47 13.65 11.68L10.93 14.47C10.28 14.35 8.97 13.94 7.61 12.59C6.26 11.24 5.85 9.92 5.73 9.27L8.52 6.56C8.73 6.35 8.85 6.07 8.86 5.78C8.87 5.48 8.77 5.2 8.57 4.98L4.38 0.37C4.18 0.15 3.9 0.02 3.61 0C3.31 -0.02 3.02 0.08 2.8 0.27L0.34 2.38C0.14 2.58 0.03 2.84 0.01 3.12C-0.01 3.4 -0.33 10.12 4.88 15.33C9.42 19.87 15.11 20.21 16.68 20.21C16.91 20.21 17.05 20.2 17.09 20.2C17.36 20.18 17.63 20.06 17.82 19.87L19.93 17.4C20.12 17.18 20.22 16.89 20.2 16.6C20.18 16.3 20.05 16.02 19.83 15.83L15.22 11.63L15.22 11.63Z"/><path transform="translate(11.34 0)" d="M7.95 10.21L10.22 10.21C10.22 4.39 5.83 0 0 0L0 2.27C4.61 2.27 7.95 5.61 7.95 10.21Z"/></svg><a href="tel:+97137333677" dir="ltr">+971 3 733 3677</a></li>
          <li><svg viewBox="0 0 22.68 18.15" aria-hidden="true"><path d="M22.68 0L0 0L0 18.15L22.68 18.15L22.68 0ZM20.42 4.54L11.34 10.21L2.27 4.54L2.27 2.27L11.34 7.94L20.42 2.27L20.42 4.54Z"/></svg><a href="mailto:connect@connected.group">connect@connected.group</a></li>
          <li><svg viewBox="0 0 18.71 23.82" aria-hidden="true"><path d="M9.36 0C6.88 0 4.5 0.99 2.74 2.74C0.99 4.5 0 6.88 0 9.36C0 11.38 0.66 13.36 1.89 14.97C1.89 14.97 2.14 15.31 2.18 15.36L9.36 23.82L16.54 15.35C16.57 15.31 16.83 14.97 16.83 14.97L16.83 14.97C18.06 13.35 18.72 11.38 18.71 9.36C18.71 6.88 17.72 4.5 15.97 2.74C14.22 0.99 11.84 0 9.36 0L9.36 0ZM9.36 12.76C8.68 12.76 8.03 12.56 7.47 12.19C6.91 11.81 6.47 11.28 6.21 10.66C5.96 10.04 5.89 9.35 6.02 8.69C6.15 8.03 6.48 7.43 6.95 6.95C7.43 6.48 8.03 6.15 8.69 6.02C9.35 5.89 10.04 5.96 10.66 6.21C11.28 6.47 11.81 6.91 12.19 7.47C12.56 8.03 12.76 8.68 12.76 9.36C12.76 10.26 12.4 11.12 11.76 11.76C11.12 12.4 10.26 12.76 9.36 12.76L9.36 12.76Z"/></svg><span>{t('Al Khibeesi, Al Shallah street, Al Ain, Abu Dhabi UAE')}</span></li>
        </ul>
        <div className="emb"><img src="/assets/contact.png" alt={t('Blue infinity sculpture')}/></div>
      </aside>
      <form className="fx" noValidate onSubmit={onSubmit} onInput={onInput}>
        <div className="form-row"><Field name="name" label={t('Full Name')} auto="name" error={errors.name}/><Field name="phone" label={t('Phone Number')} type="tel" max={60} auto="tel"/></div>
        <Field name="email" label={t('Email')} type="email" auto="email" error={errors.email}/>
        <Field name="company" label={t('Company / Organization')} auto="organization"/>
        <Field name="interest" label={t('What are you interested in?')} area max={3000} error={errors.interest}/>
        <Field name="inquiry" label={t('Tell us more about your inquiry...')} area max={5000} error={errors.inquiry}/>
        {/* for robots only: people never see it, and a message that fills it is dropped */}
        <input className="fld-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"/>
        <button className="pill" type="submit" disabled={alert?.kind === 'sending'}><span>{t('Send Message')}</span></button>
      </form>
      <FormAlert alert={alert} onClose={() => setAlert(null)} closeLabel={t('Close')}/>
    </section>
  );
}
