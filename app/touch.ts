// What touch screens do differently, in one place (switches: app/standard.ts).
import {STANDARD as STD} from './standard';
/** Seconds between two passes of an effect that plays by itself; 0 = they are off. */
export const EVERY = STD.touchLoop ? STD.touchEvery : 0;
/** How long one pass may last, so there is always a short rest before the next. */
export const pass = (seconds: number) => Math.min(seconds, STD.touchEvery * 0.8);
export const hasMouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
/** iPhones get lighter canvases. Every browser on an iPhone runs on Safari's engine, so all of them count. */
export const iphoneLight = () => STD.iphoneLight && /iP(hone|od)/.test(navigator.userAgent);
/** Pixels drawn per CSS px on a canvas. Phones have 3: drawing 2 and stretching them made the dots and marks look pixelated. */
export const sharp = (max = 2) => Math.min(devicePixelRatio || 1, STD.phoneSharp && !iphoneLight() && !hasMouse() && Math.min(innerWidth, innerHeight) < 600 ? 3 : max);
