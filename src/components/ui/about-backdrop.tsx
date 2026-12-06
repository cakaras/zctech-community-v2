'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

/**
 * Backdrop for the About page.
 * Theme: "deep ocean of light" — slow rotating colour core, layered flowing waves,
 * a perspective grid floor and rising glowing orbs. Different from the home page network.
 */

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// seamless wave: whole number of cycles over 1440 units, tiled twice (2880 wide)
function wavePath(amp: number, cycles: number, phase: number, base: number) {
  const pts: string[] = [];
  for (let x = 0; x <= 2880; x += 20) {
    const y = base + Math.sin((x / 1440) * Math.PI * 2 * cycles + phase) * amp;
    pts.push(`${x} ${y.toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

const WAVES = [
  { amp: 38, cycles: 2, phase: 0, base: 110, dur: 38, rev: false, color: 'from-emerald-400 via-cyan-400 to-emerald-400', o: 0.55, top: '58%', par: -90 },
  { amp: 26, cycles: 3, phase: 1.6, base: 110, dur: 26, rev: true, color: 'from-cyan-400 via-violet-400 to-cyan-400', o: 0.45, top: '64%', par: -150 },
  { amp: 18, cycles: 4, phase: 3.1, base: 110, dur: 18, rev: false, color: 'from-teal-300 via-emerald-300 to-sky-400', o: 0.4, top: '71%', par: -220 },
].map((w) => ({ ...w, d: wavePath(w.amp, w.cycles, w.phase, w.base) }));

const ORBS = (() => {
  const r = rng(11);
  return Array.from({ length: 18 }, () => ({
    left: 3 + r() * 94,
    size: 4 + r() * 12,
    dur: 14 + r() * 18,
    delay: -r() * 30,
    hue: Math.floor(r() * 3),
    sway: 10 + r() * 30,
  }));
})();

const ORB_COLORS = [
  'bg-emerald-300/70 shadow-[0_0_18px_6px_rgba(52,211,153,0.35)]',
  'bg-cyan-300/70 shadow-[0_0_18px_6px_rgba(34,211,238,0.35)]',
  'bg-violet-300/70 shadow-[0_0_18px_6px_rgba(167,139,250,0.35)]',
];

export function AboutBackdrop({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 80, damping: 24, mass: 0.6 });

  const spin = useTransform(p, [0, 1], [0, 220]);
  const coreY = useTransform(p, [0, 1], ['-12vh', '18vh']);
  const coreScale = useTransform(p, [0, 0.5, 1], [0.85, 1.25, 0.9]);
  const gridY = useTransform(p, [0, 1], ['0px', '240px']);
  const hue = useTransform(p, [0, 0.5, 1], [0, 35, -20]);
  const filter = useTransform(hue, (h) => `hue-rotate(${h}deg)`);

  const w0 = useTransform(p, [0, 1], [0, WAVES[0].par]);
  const w1 = useTransform(p, [0, 1], [0, WAVES[1].par]);
  const w2 = useTransform(p, [0, 1], [0, WAVES[2].par]);
  const waveY = [w0, w1, w2];

  return (
    <div ref={ref} className="relative isolate overflow-clip bg-background">
      {!reduce && (
        <div aria-hidden className="pointer-events-none sticky top-0 -z-10 -mb-[100vh] h-screen w-full overflow-hidden">
          <motion.div style={{ filter }} className="absolute inset-0">
            {/* rotating colour core */}
            <motion.div style={{ y: coreY, scale: coreScale }} className="absolute left-1/2 top-1/3 h-[90vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2">
              <motion.div
                style={{ rotate: spin }}
                className="h-full w-full rounded-full opacity-40 blur-3xl dark:opacity-30"
              >
                <div
                  className="about-spin h-full w-full rounded-full"
                  style={{
                    background:
                      'conic-gradient(from 0deg, rgba(16,185,129,0.9), rgba(34,211,238,0.8), rgba(139,92,246,0.8), rgba(244,114,182,0.5), rgba(16,185,129,0.9))',
                  }}
                />
              </motion.div>
            </motion.div>

            {/* perspective grid floor */}
            <div
              className="absolute inset-x-0 bottom-0 h-[55%] opacity-50 [mask-image:linear-gradient(to_top,black,transparent)]"
              style={{ perspective: '600px' }}
            >
              <motion.div
                style={{
                  backgroundPositionY: gridY,
                  transform: 'rotateX(62deg)',
                  transformOrigin: 'bottom',
                  backgroundImage:
                    'linear-gradient(rgba(52,211,153,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(52,211,153,0.35) 1px, transparent 1px)',
                  backgroundSize: '64px 64px',
                }}
                className="about-grid absolute -inset-x-1/2 bottom-0 h-[160%]"
              />
            </div>

            {/* flowing waves */}
            {WAVES.map((w, i) => (
              <motion.div key={i} style={{ y: waveY[i], top: w.top, opacity: w.o }} className="absolute inset-x-0 h-40">
                <svg
                  viewBox="0 0 2880 220"
                  preserveAspectRatio="none"
                  className={`${w.rev ? 'about-wave-rev' : 'about-wave'} h-full w-[200%]`}
                  style={{ animationDuration: `${w.dur}s` }}
                >
                  <defs>
                    <linearGradient id={`aw${i}`} x1="0" x2="1" y1="0" y2="0">
                      <stop offset="0" stopColor={['#34d399', '#22d3ee', '#5eead4'][i]} />
                      <stop offset="0.5" stopColor={['#22d3ee', '#a78bfa', '#34d399'][i]} />
                      <stop offset="1" stopColor={['#34d399', '#22d3ee', '#38bdf8'][i]} />
                    </linearGradient>
                    <linearGradient id={`af${i}`} x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0" stopColor={['#34d399', '#22d3ee', '#5eead4'][i]} stopOpacity="0.18" />
                      <stop offset="1" stopColor="#000" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={`${w.d} L2880 220 L0 220 Z`} fill={`url(#af${i})`} />
                  <path d={w.d} fill="none" stroke={`url(#aw${i})`} strokeWidth={2 + i * 0.4} vectorEffect="non-scaling-stroke" />
                </svg>
              </motion.div>
            ))}

            {/* rising orbs */}
            {ORBS.map((o, i) => (
              <span
                key={i}
                className={`about-rise absolute bottom-0 rounded-full ${ORB_COLORS[o.hue]}`}
                style={{
                  left: `${o.left}%`,
                  width: o.size,
                  height: o.size,
                  animationDuration: `${o.dur}s`,
                  animationDelay: `${o.delay}s`,
                  ['--sway' as string]: `${o.sway}px`,
                }}
              />
            ))}
          </motion.div>
        </div>
      )}

      {/* soft fades into navbar area (top) and footer (bottom) */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-0 h-72 bg-gradient-to-b from-background via-background/80 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-72 bg-gradient-to-t from-muted via-muted/80 to-transparent" />

      <div className="relative z-0">{children}</div>
    </div>
  );
}

export default AboutBackdrop;
