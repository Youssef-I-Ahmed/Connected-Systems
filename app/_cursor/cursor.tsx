'use client';
// The cursor, site-wide: a dot that sheds glitter as it moves, in the colours of the site's dots (see glitter.js).
// Only on a mouse; touch screens keep their own behaviour.
import {useEffect, useRef} from 'react';
import './cursor.css';

export function Cursor() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches) return;
    let stop: (() => void) | undefined, dead = false;
    import('./glitter').then(({glitterCursor}) => { if (!dead && cv.current) stop = glitterCursor(cv.current); });
    return () => { dead = true; stop?.(); };
  }, []);
  return <canvas ref={cv} className="cs-cursor" aria-hidden="true"/>;
}
