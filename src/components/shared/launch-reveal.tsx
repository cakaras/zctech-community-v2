'use client';

import { useEffect, useState } from 'react';

const COLS = 4;
const ROWS = 1;
const TOTAL_MS = 3000; // total launch time
const TILE_MS = 1800; // fade duration of each tile

export function LaunchReveal() {
  const [delays, setDelays] = useState<number[] | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // random delays are generated on the client only (avoids hydration mismatch)
    // wait two frames so hydration work is finished before the animation starts
    // (starting mid-hydration is what makes the first frames stutter)
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setDelays(
          Array.from({ length: COLS * ROWS }, () => Math.random() * (TOTAL_MS - TILE_MS - 100))
        );
      });
    });
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => {
      document.body.style.overflow = '';
      setDone(true);
    }, TOTAL_MS + 150);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(t);
      document.body.style.overflow = '';
    };
  }, []);

  if (done) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[9999]"
      style={{
        // solid black until tiles take over, so the page never flashes before launch
        backgroundColor: delays ? 'transparent' : '#000',
        display: 'grid',
        gridTemplateColumns: `repeat(${COLS}, 1fr)`,
        gridTemplateRows: `repeat(${ROWS}, 1fr)`,
      }}
    >
      <style>{`@keyframes launch-tile-out{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,-102%,0)}}`}</style>
      {delays?.map((d, i) => (
        <div
          key={i}
          style={{
            backgroundColor: '#000',
            willChange: 'transform',
            backfaceVisibility: 'hidden',
            // tiny overlap avoids hairline gaps between tiles
            marginRight: '-1px',
            marginBottom: '-1px',
            animation: `launch-tile-out ${TILE_MS}ms cubic-bezier(.65,0,.35,1) ${d}ms forwards`,
          }}
        />
      ))}
    </div>
  );
}
