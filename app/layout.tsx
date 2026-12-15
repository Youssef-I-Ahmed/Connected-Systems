import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'Connected Systems | Connections that revolutionise',description:'Making technology make sense.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
