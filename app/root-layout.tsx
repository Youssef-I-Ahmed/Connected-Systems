import type { Metadata } from 'next';
import './globals.css';
import './rtl.css';
import {Curtain} from './_curtain/curtain';
import {Cursor} from './_cursor/cursor';
import {LangProvider} from './i18n';
import {tr, type Lang} from './lang';
// The page around both languages: app/(en)/layout.tsx and app/(ar)/layout.tsx are this, in their own language and direction.
// before the first paint: a visit that has seen the preloader starts with the curtain up; without JS it never shows
const SEEN = "try{if(sessionStorage.getItem('csIntro'))document.documentElement.classList.add('cs-seen')}catch(e){}";
export const metadataFor = (lang: Lang): Metadata => ({title:tr(lang,'Connected Systems | Connections that revolutionise'),description:tr(lang,'Making technology make sense.')});
// Arabic needs every weight of Alexandria: it is the text face there too
const FONTS = (lang: Lang) => 'https://fonts.googleapis.com/css2?family=Alexandria:wght@' + (lang === 'ar' ? '400;500;600;700;800' : '500;600;800') + '&family=Inter:wght@400;500;600;700;800&display=swap';
export function RootLayout({lang,children}:{lang:Lang,children:React.ReactNode}){return <html lang={lang} dir={lang==='ar'?'rtl':'ltr'} suppressHydrationWarning><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin=""/><link rel="stylesheet" href={FONTS(lang)}/>{/* a refresh always starts at the top of the page */}<script dangerouslySetInnerHTML={{__html:"if('scrollRestoration' in history)history.scrollRestoration='manual';window.scrollTo(0,0);"}}/><script dangerouslySetInnerHTML={{__html: SEEN}}/><noscript><style>{'.cur-ov{display:none}'}</style></noscript></head><body><LangProvider lang={lang}>{children}<Curtain/><Cursor/></LangProvider></body></html>}
