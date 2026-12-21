import type { Metadata } from 'next';
import './globals.css';
import {Curtain} from './_curtain/curtain';
import {Cursor} from './_cursor/cursor';
// before the first paint: a visit that has seen the preloader starts with the curtain up; without JS it never shows
const SEEN = "try{if(sessionStorage.getItem('csIntro'))document.documentElement.classList.add('cs-seen')}catch(e){}";
export const metadata: Metadata = {title:'Connected Systems | Connections that revolutionise',description:'Making technology make sense.'};
const FONTS = 'https://fonts.googleapis.com/css2?family=Alexandria:wght@600;800&family=Inter:wght@400;500;600;700;800&display=swap';
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin=""/><link rel="stylesheet" href={FONTS}/>{/* a refresh always starts at the top of the page */}<script dangerouslySetInnerHTML={{__html:"if('scrollRestoration' in history)history.scrollRestoration='manual';window.scrollTo(0,0);"}}/><script dangerouslySetInnerHTML={{__html: SEEN}}/><noscript><style>{'.cur-ov{display:none}'}</style></noscript></head><body>{children}<Curtain/><Cursor/></body></html>}
