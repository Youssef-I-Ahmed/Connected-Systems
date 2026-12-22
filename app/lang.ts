// Looking up a language's words and addresses; used on the server too (page titles), so it has no React in it.
import {AR} from './ar';

export type Lang = 'en' | 'ar';
export const tr = (lang: Lang, s: string) => lang === 'ar' ? AR[s] ?? s : s;
export const hrefFor = (lang: Lang, path: string) => lang === 'ar' ? '/ar' + (path === '/' ? '' : path) : path;
