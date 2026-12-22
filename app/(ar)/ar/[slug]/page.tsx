import {Site} from '../../../site';
import {notFound} from 'next/navigation';
export function generateStaticParams(){return ['about','subsidiaries','services','why-us','careers','contact'].map(slug=>({slug}));}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!['about','subsidiaries','services','why-us','careers','contact'].includes(slug))notFound();return <Site page={slug}/>}
