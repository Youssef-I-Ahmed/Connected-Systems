'use client';
import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import {Journey} from './home/journey';
import {AboutPage} from './_about/about-page';
import {WhyUsPage} from './_whyus/whyus-page';
import {ContactPage} from './_contact/contact-page';
import './_careers/careers.css';
import './standard.css';
import {SubsidiariesPage} from './_subs/subs-page';
import {STANDARD as STD} from './standard';
import {COMPANY_SITES} from './company-sites';
import {useLang} from './i18n';
import {hrefFor} from './lang';
import {EVERY} from './touch';
import {menuRail} from './menu-rail';
import {LINES,BARS,LOOP,foldNav,iconMotion,playByItself,tapAway} from './nav-fold';
const routes=[['HOME','/'],['ABOUT','/about'],['SUBSIDIARIES','/subsidiaries'],['SERVICES','/services'],['WHY US','/why-us'],['CAREERS','/careers'],['CONNECT','/contact']];
const companies=['Capital','Ventures','Identity','Knowledge','Potential','Conversions','Flow','Systems'];
const reasons=[['Business-Driven Thinking','We start by understanding your business, its challenges, and its objectives before identifying the technology that makes the most sense.'],['Connected Solutions','We bring platforms, systems, and digital capabilities together to create seamless experiences and more efficient operations.'],['Tailored Innovation','We develop solutions around your specific requirements, ensuring technology serves your business rather than forcing your business to adapt to it.'],['Expertise That Delivers','We combine technical knowledge, creative thinking, and practical execution to turn complex requirements into working solutions.'],["Designed for What's Next",'We create scalable digital solutions that adapt to changing needs, support expansion, and keep your business competitive.'],['One Connected Perspective','As the technology and digital innovation subsidiary of Connected Group, we benefit from an ecosystem of complementary expertise and business perspectives.']];
const CAREERS_COPY="At Connected Systems, we bring together developers, designers, engineers, and creative problem-solvers who believe technology should make a meaningful difference. We foster an environment where ideas are welcomed, expertise is valued, and collaboration turns complex challenges into practical solutions. Whether you're building digital experiences, developing intelligent systems, or exploring new technological possibilities, your contribution helps shape what comes next.";
// The header leaves on scroll down (past 140px) and is back on any scroll up. On home it waits for the dots to bring the logo
// into it first, since they fly to its place at the top.
const MINI=STD.fullMenu&&STD.smallMenu;
function Header({page}:{page:string}){const {lang,t,to}=useLang();const here=page==='home'?'/':'/'+page;
// the same page in the other language: a plain link, since the two languages have their own <html>
const Other=({className}:{className:string})=>lang==='ar'?<a className={className} href={here} hrefLang="en" lang="en" dir="ltr">{className!=='lang'?'English':MINI?<><span className="lang-short">EN</span><span className="lang-whole">English</span></>:'EN'}</a>:<a className={className} href={hrefFor('ar',here)} hrefLang="ar" lang="ar">العربية</a>;
const [open,setOpen]=useState(false);const head=useRef<HTMLElement>(null);
useEffect(()=>{const el=head.current;if(!STD.navHide||!el)return;const still=matchMedia('(prefers-reduced-motion: reduce)').matches,brand=el.querySelector<HTMLElement>('.brand')!;
const fold=STD.navFold?foldNav({host:el,nav:el.querySelector<HTMLElement>('.nav')!,lang:el.querySelector<HTMLElement>('.header-end .lang'),mark:{lines:LINES,bars:BARS,left:LOOP,logo:'<span class="fold-mark"><img src="/assets/logo.png" alt=""/></span>'}[STD.foldMark]}):null;let last=scrollY,raf=0;
const update=()=>{raf=0;const y=scrollY,logo=page!=='home'||+getComputedStyle(brand).opacity>.99;el.toggleAttribute('data-solid',y>140);
const b=brand.getBoundingClientRect(),by=brand.offsetTop+b.height/2, // its place in the header, also while it is away
bx=b.left+b.width/2;
el.toggleAttribute('data-light',[...document.querySelectorAll('.ab-about,.ab-vm.v,.ab-vm.m,.contact aside')].some(d=>{const r=d.getBoundingClientRect(),end=d.matches('.m')?r.top+innerHeight*.2:r.bottom;return r.top<=by&&end>by&&r.left<=bx&&r.right>bx;}));
const folds=!!fold?.wide();fold?.set(y>140&&logo);
if(folds||y<=140||y<last-4||el.hasAttribute('data-menu'))el.removeAttribute('data-away');else if(y>last+4&&logo&&!still)el.setAttribute('data-away','');last=y;};
const onScroll=()=>{if(!raf)raf=requestAnimationFrame(update);},onFocus=()=>el.removeAttribute('data-away');
addEventListener('scroll',onScroll,{passive:true});el.addEventListener('focusin',onFocus);update();addEventListener('resize',onScroll);return()=>{cancelAnimationFrame(raf);fold?.stop();removeEventListener('scroll',onScroll);removeEventListener('resize',onScroll);el.removeEventListener('focusin',onFocus);};},[page]);
useEffect(()=>{const btn=head.current?.querySelector<HTMLElement>('.menu');if(STD.menuIcon&&btn)return playByItself(iconMotion(btn),()=>btn.offsetWidth>0&&btn.ariaExpanded!=='true');},[]);
useEffect(()=>{const nav=head.current?.querySelector<HTMLElement>('.nav');if(MINI&&STD.menuRail&&nav)return menuRail({card:nav,isOpen:()=>nav.classList.contains('open'),every:STD.touchEvery});},[]);
useEffect(()=>{if(MINI)return tapAway(()=>!!head.current?.hasAttribute('data-menu'),'.site-header :is(a,button),.site-header .nav',()=>setOpen(false));},[]);
useEffect(()=>{if(!open)return;const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};addEventListener('keydown',esc);return()=>removeEventListener('keydown',esc);},[open]);
return <header ref={head} data-menu={open?'':undefined} className={'site-header'+(page==='home'?' is-home':'')+(STD.activeTab?' std-tab':'')+(STD.navHide?' std-hide':'')+(STD.menuStays?' std-stay':'')+(STD.fullMenu?' std-menu':'')+(MINI?' std-mini':'')}><Link className="brand" href={to('/')} aria-label={t('Connected Systems home')}><img src="/assets/logo.png" alt="Connected Systems" width={357} height={188}/></Link><nav id="nav" className={'nav'+(open?' open':'')} aria-label={t('Primary')}>{routes.map(([label,url],i)=><Link key={url} href={to(url)} style={{'--i':i} as React.CSSProperties} aria-current={here===url?'page':undefined} onClick={()=>setOpen(false)}>{t(label)}</Link>)}{STD.langSwitch&&!MINI&&<Other className="lang-m"/>}</nav><div className="header-end">{page!=='home'&&page!=='contact'&&<Link className="pill header-cta" href={to('/contact')}>{t('Get Started')}</Link>}{STD.langSwitch&&<Other className="lang"/>}<button className={'menu'+(STD.menuIcon?' has-icon':'')} type="button" aria-label={t(open?'Close menu':'Open menu')} aria-expanded={open} aria-controls="nav" onClick={()=>setOpen(!open)}><span/><span/><span/>{STD.menuIcon&&<i dangerouslySetInnerHTML={{__html:LINES}}/>}</button></div></header>}
// Footer: laid out after Connected Group's footer; the words are Figma's. The wordmark under it is drawn in dots
// that loop around the cursor (app/home/footer-word.js); on touch screens it moves by itself.
// each company's own colour, shown on hover in the footer list
const coColor:Record<string,string>={Flow:'#505A60',Capital:'#173F35',Ventures:'#33201A',Conversions:'#491017',Knowledge:'#034545',Systems:'#151E89',Identity:'#C08F22',Potential:'#4C3C70'};
// Without a link the icon is shown but isn't clickable; fill in href to turn it on.
const SOCIAL=[
{name:'Instagram',href:'',icon:<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/></svg>},
{name:'LinkedIn',href:'',icon:<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4v-11Z"/></svg>},
{name:'Facebook',href:'',icon:<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.7 22v-8.5h2.9l.5-3.5h-3.4V7.8c0-1 .4-1.8 1.9-1.8h1.7V2.9c-.4-.1-1.4-.2-2.5-.2-2.7 0-4.6 1.6-4.6 4.7V10h-3v3.5h3V22h3.5Z"/></svg>},
];
// the same order in every sister company's footer; each site leaves itself out
const FT_ORDER=['Flow','Capital','Ventures','Conversions','Knowledge','Systems','Identity','Potential'];
const NE=<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
function Footer(){const {t,to}=useLang();const word=useRef<HTMLParagraphElement>(null),foot=useRef<HTMLElement>(null);
// taller than the screen, it can't wait underneath: it goes back to the normal flow
useEffect(()=>{const el=foot.current;if(!STD.footerReveal||!el)return;const fit=()=>el.toggleAttribute('data-tall',el.offsetHeight>innerHeight);const ro=new ResizeObserver(fit);ro.observe(el);addEventListener('resize',fit);return()=>{ro.disconnect();removeEventListener('resize',fit);};},[]);
useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;let stop:(()=>void)|undefined,dead=false;import('./home/footer-word').then(({FooterWord})=>{if(!dead&&word.current)stop=FooterWord.init(word.current,()=>3,{every:EVERY});});return()=>{dead=true;stop?.();};},[]);
const toTop=()=>{const l=(window as unknown as {__csLenis?:{scrollTo:(y:number,o:object)=>void}}).__csLenis;if(l)l.scrollTo(0,{duration:2});else window.scrollTo({top:0,behavior:'smooth'});};
// .ft-line marks where the page ends: with the reveal on, the footer itself is always at the bottom of the screen
return <><div className="ft-line" aria-hidden="true"/><footer ref={foot} style={{'--touch-every':STD.touchEvery+'s'} as React.CSSProperties} className={'ft'+(STD.footerSizes?' std-foot':'')+(STD.footerSister?' std-sister':'')+(STD.footerWord?' std-word':'')+(STD.footerReveal?' std-reveal':'')}><div className="ft-in"><div className="ft-top"><div>
<div className="ft-brand"><img className="ft-mark" src="/assets/logo.png" alt="" width={357} height={188}/><span>{t('CONNECTED SYSTEMS')}</span></div>
<p className="ft-tag">{t('CONNECTIONS THAT REVOLUTIONISE.')}</p>
<a className="ft-group" href="https://www.connected.group" target="_blank" rel="noopener noreferrer">{t('Part of Connected Group')}{NE}</a>
<div className="ft-social">{SOCIAL.map(({name,href,icon})=>href?<a key={name} href={href} aria-label={name} target="_blank" rel="noopener noreferrer">{icon}</a>:<span key={name} role="img" aria-label={name}>{icon}</span>)}</div>
</div><nav className="ft-cols" aria-label={t('Footer')}><div><h3>{t('Sister Companies')}</h3><ul>{(STD.footerSister?FT_ORDER:companies).filter(x=>x!=='Systems').map(x=><li key={x}><a href={COMPANY_SITES[x]} target="_blank" rel="noopener noreferrer" data-text={'Connected '+x} style={{'--c':coColor[x]} as React.CSSProperties}>Connected {x}</a></li>)}</ul></div><div><h3>{t('Support')}</h3><ul><li><Link href={to('/contact')} data-text={t('Connect')}>{t('Connect')}</Link></li></ul></div></nav></div>
<div className="ft-bar"><span>{t('© 2026 Connected Systems. All rights reserved.').split(/(?<=\.) /).map(x=><span key={x} style={{display:'inline-block',whiteSpace:'pre'}}>{x} </span>)}</span><button className="ft-top-btn" type="button" onClick={toTop}>{t('Back to top')}<svg viewBox="0 0 12 12" width="12" fill="none" aria-hidden="true"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></button></div>
<p ref={word} className="ft-word" aria-hidden="true" data-text="CONNECTED SYSTEMS">CONNECTED SYSTEMS</p></div></footer></>}
export function Site({page}:{page:string}){const {t}=useLang();useEffect(()=>{if('scrollRestoration' in history)history.scrollRestoration='manual';scrollTo(0,0);},[]);return <><Header page={page}/><main className={STD.footerReveal?'std-main':undefined}>{page==='home'?<Journey/>:page==='about'?<AboutPage/>:page==='subsidiaries'?<SubsidiariesPage/>:page==='services'?<Journey services/>:page==='why-us'?<WhyUsPage reasons={reasons.map(r=>r.map(t))}/>:page==='careers'?<section className="cr" aria-labelledby="cr-t"><div className="cr-in"><div className="cr-head"><p className="cr-eyebrow">{t('CONNECTED SYSTEMS')}</p><h1 id="cr-t">{t('CAREERS')}</h1><p className="cr-lead">{t('Great technology starts with great minds!')}</p></div><div className="cr-body"><p>{t(CAREERS_COPY)}</p><p className="cr-close"><span>{t('Bring your ideas.')}</span> <span>{t('Connect your expertise.')}</span> <span>{t('Make technology make sense.')}</span></p></div></div></section>:<ContactPage/>}</main><Footer/></>}
