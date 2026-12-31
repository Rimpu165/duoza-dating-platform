import { useEffect, useState } from 'react';

export function useMotionCapabilities() {
  const [caps, setCaps] = useState({
    reducedMotion: false,
    coarsePointer: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(pointer: coarse)');

    const update = () => {
      setCaps({
        reducedMotion: rmQuery.matches,
        coarsePointer: pointerQuery.matches,
      });
    };

    update();
    rmQuery.addEventListener?.('change', update);
    pointerQuery.addEventListener?.('change', update);

    return () => {
      rmQuery.removeEventListener?.('change', update);
      pointerQuery.removeEventListener?.('change', update);
    };
  }, []);

  return caps;
}
