'use client';
// The two languages. English is the copy written in the pages; Arabic is looked up by that same English text, so a
// sentence with no translation yet shows in English instead of breaking. Arabic pages live under /ar (app/(ar)).
import {createContext, useContext, type ReactNode} from 'react';
import {hrefFor, tr, type Lang} from './lang';

const Ctx = createContext<Lang>('en');
export const LangProvider = ({lang, children}: {lang: Lang, children: ReactNode}) => <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
export function useLang() {
  const lang = useContext(Ctx);
  return {lang, t: (s: string) => tr(lang, s), to: (path: string) => hrefFor(lang, path)};
}
