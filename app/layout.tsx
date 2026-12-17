import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'Connected Systems | Connections that revolutionise',description:'Making technology make sense.'};
const FONTS = 'https://fonts.googleapis.com/css2?family=Alexandria:wght@600;800&family=Inter:wght@400;500;600;700;800&display=swap';
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin=""/><link rel="stylesheet" href={FONTS}/></head><body>{children}</body></html>}
