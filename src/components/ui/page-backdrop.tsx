'use client';

import type { CSSProperties, ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTime, useTransform, type MotionValue } from 'framer-motion';

/**
 * Latar animasi per halaman (CSS murni, tanpa JavaScript, otomatis berhenti bila pengguna memilih "kurangi gerakan").
 *   events      : "aurora" hijau-teal-cyan, pita cahaya menyapu, grid dan bintang berkelip
 *   blog        : "tinta & kode" ungu-fuchsia-biru, cahaya conic berputar, simbol kode melayang naik
 * Latar bersifat fixed. Selain bergerak sendiri (CSS), tiap lapisan ikut bergerak mengikuti scroll, ke bawah maupun ke atas:
 * gumpalan cahaya bergeser (parallax berbeda per lapisan), cahaya conic berputar, lampu sorot berayun, grid mengalir.
 * Gerak memakai fungsi sinus dari posisi scroll, jadi selalu terbatas, mulus, dan berbalik arah saat scroll naik.
 */

type Variant = 'events' | 'blog';

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const STARS = (() => {
  const r = rng(7);
  return Array.from({ length: 34 }, () => ({
    left: r() * 100, top: r() * 100, size: 2 + r() * 3, delay: -r() * 9, dur: 3 + r() * 5, hide: r() > 0.55,
  }));
})();

const GLYPHS = ['</>', '{ }', '#', '//', '01', '=>', '( )', '*', '&&', '[ ]', '<?>', '::'];
const CODE = (() => {
  const r = rng(23);
  return Array.from({ length: 16 }, (_, i) => ({
    g: GLYPHS[i % GLYPHS.length],
    left: 2 + r() * 94, size: 14 + r() * 20, dur: 20 + r() * 22, delay: -r() * 40,
    sway: -50 + r() * 100, rot: -25 + r() * 50, o: 0.18 + r() * 0.22, hide: i % 3 === 2,
  }));
})();

type Ctx = { sy: MotionValue<number>; time: MotionValue<number>; reduce: boolean };

/** Geser berbentuk gelombang sinus dari posisi scroll (px) → nilai CSS berunit. */
function useWave(c: Ctx, amp: number, period: number, phase = 0, unit = 'vh') {
  return useTransform(c.sy, (v) => (c.reduce ? `0${unit}` : `${(Math.sin(v / period + phase) * amp).toFixed(2)}${unit}`));
}
/** Putaran terus-menerus mengikuti scroll (derajat per px). */
function useSpin(c: Ctx, perPx: number) {
  return useTransform(c.sy, (v) => (c.reduce ? 0 : v * perPx));
}
function useScale(c: Ctx, amp: number, period: number, phase = 0) {
  return useTransform(c.sy, (v) => (c.reduce ? 1 : 1 + Math.sin(v / period + phase) * amp));
}
/** Posisi latar yang mengalir sendiri (waktu) dan bergeser saat scroll; mulus karena berulang tiap `tile` px. */
function useFlow(c: Ctx, tile: number, perMs: number, perPx: number) {
  return useTransform([c.time, c.sy], ([t, v]: number[]) => (c.reduce ? '0px' : `${((t * perMs + v * perPx) % tile).toFixed(1)}px`));
}

type LayerProps = {
  x?: MotionValue<string>;
  y?: MotionValue<string>;
  rotate?: MotionValue<number>;
  scale?: MotionValue<number>;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};
/** Lapisan yang menutupi layar dan ikut bergerak mengikuti scroll; isinya tetap bisa punya animasi CSS sendiri. */
function Layer({ x, y, rotate, scale, className = 'absolute inset-0', style, children }: LayerProps) {
  return <motion.div className={className} style={{ x, y, rotate, scale, ...style }}>{children}</motion.div>;
}

const abs = 'absolute rounded-full';

function Events({ c }: { c: Ctx }) {
  const b1 = { x: useWave(c, 12, 900, 0, 'vw'), y: useWave(c, 20, 700, 0) };
  const b2 = { x: useWave(c, 14, 1000, 2, 'vw'), y: useWave(c, 24, 800, 2) };
  const b3 = { x: useWave(c, 16, 850, 4, 'vw'), y: useWave(c, 28, 650, 4) };
  const r1 = useWave(c, 45, 900, 0, 'vw');
  const r2 = useWave(c, 40, 1100, 3, 'vw');
  const starsY = useWave(c, 14, 520, 1);
  const stars2Y = useWave(c, 9, 760, 4);
  const grid = useFlow(c, 64, 0.004, 0.35);
  const glow = useScale(c, 0.12, 700);
  return (
    <>
      <Layer scale={glow}>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-5%,rgba(16,185,129,0.22),transparent_70%),radial-gradient(ellipse_60%_50%_at_100%_100%,rgba(6,182,212,0.18),transparent_70%),radial-gradient(ellipse_50%_45%_at_0%_85%,rgba(20,184,166,0.16),transparent_70%)]" />
      </Layer>
      <Layer {...b1}><div className={`${abs} pb-float-a -left-[10vmax] -top-[12vmax] h-[55vmax] w-[55vmax] bg-emerald-400/25 blur-[110px] dark:bg-emerald-500/20`} /></Layer>
      <Layer {...b2}><div className={`${abs} pb-float-b -right-[12vmax] top-[18vh] h-[50vmax] w-[50vmax] bg-cyan-400/25 blur-[110px] dark:bg-cyan-500/20`} /></Layer>
      <Layer {...b3}><div className={`${abs} pb-float-c bottom-[-14vmax] left-[22vw] h-[48vmax] w-[48vmax] bg-teal-400/25 blur-[110px] dark:bg-teal-500/20`} /></Layer>
      {/* pita aurora: menyapu sendiri dan bergeser saat scroll */}
      <Layer x={r1} className="absolute inset-y-0 left-0 w-1/3">
        <div className="pb-sweep h-full w-full bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent blur-2xl" />
      </Layer>
      <Layer x={r2} className="absolute inset-y-0 left-0 w-1/4">
        <div className="pb-sweep h-full w-full bg-gradient-to-r from-transparent via-cyan-300/20 to-transparent blur-2xl" style={{ animationDelay: '-11s', animationDuration: '30s' }} />
      </Layer>
      {/* grid halus yang mengalir */}
      <motion.div className="absolute inset-0 opacity-[0.55] [background-image:linear-gradient(to_right,rgba(16,185,129,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.12)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,black,transparent)]"
        style={{ backgroundPositionY: grid }} />
      <Layer y={starsY}>
        {STARS.filter((_, i) => i % 2 === 0).map((s, i) => (
          <span key={i} className={`${abs} pb-twinkle bg-emerald-300 ${s.hide ? 'hidden sm:block' : ''}`}
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s`, boxShadow: '0 0 10px 2px rgba(52,211,153,0.5)' }} />
        ))}
      </Layer>
      <Layer y={stars2Y}>
        {STARS.filter((_, i) => i % 2 === 1).map((s, i) => (
          <span key={i} className={`${abs} pb-twinkle bg-cyan-300 ${s.hide ? 'hidden sm:block' : ''}`}
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s`, boxShadow: '0 0 10px 2px rgba(34,211,238,0.5)' }} />
        ))}
      </Layer>
    </>
  );
}

function Blog({ c }: { c: Ctx }) {
  const spin = useSpin(c, 0.12);
  const b1 = { x: useWave(c, 10, 800, 1, 'vw'), y: useWave(c, 22, 700, 1) };
  const b2 = { x: useWave(c, 12, 950, 3, 'vw'), y: useWave(c, 26, 820, 5) };
  const s1 = useWave(c, 50, 900, 0, 'vw');
  const s2 = useWave(c, 42, 1050, 2, 'vw');
  const dots = useFlow(c, 26, 0.003, 0.3);
  const glyphY = useWave(c, 12, 560, 0);
  const glyphX = useWave(c, 4, 700, 2, 'vw');
  const glow = useScale(c, 0.12, 760, 1);
  return (
    <>
      <Layer scale={glow}>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_20%_-5%,rgba(139,92,246,0.24),transparent_70%),radial-gradient(ellipse_65%_55%_at_100%_30%,rgba(236,72,153,0.16),transparent_70%),radial-gradient(ellipse_60%_50%_at_30%_105%,rgba(59,130,246,0.2),transparent_70%)]" />
      </Layer>
      <div className="absolute left-1/2 top-[38%] h-[120vmax] w-[120vmax] -translate-x-1/2 -translate-y-1/2">
        <motion.div className="h-full w-full" style={{ rotate: spin }}>
          <div className="pb-spin h-full w-full rounded-full bg-[conic-gradient(from_0deg,rgba(139,92,246,0.28),rgba(236,72,153,0.2),rgba(59,130,246,0.26),rgba(217,70,239,0.2),rgba(139,92,246,0.28))] opacity-70 blur-[90px] dark:opacity-60" />
        </motion.div>
      </div>
      <Layer {...b1}><div className={`${abs} pb-float-a -left-[8vmax] top-[10vh] h-[34vmax] w-[34vmax] bg-fuchsia-400/20 blur-[100px]`} /></Layer>
      <Layer {...b2}><div className={`${abs} pb-float-b -right-[8vmax] bottom-[6vh] h-[38vmax] w-[38vmax] bg-indigo-400/25 blur-[100px]`} /></Layer>
      {/* sorot diagonal */}
      <Layer x={s1} className="absolute inset-y-0 left-0 w-1/4">
        <div className="pb-sweep h-full w-full bg-gradient-to-r from-transparent via-violet-300/25 to-transparent blur-xl" style={{ animationDuration: '26s' }} />
      </Layer>
      <Layer x={s2} className="absolute inset-y-0 left-0 w-1/5">
        <div className="pb-sweep h-full w-full bg-gradient-to-r from-transparent via-fuchsia-300/20 to-transparent blur-xl" style={{ animationDuration: '34s', animationDelay: '-14s' }} />
      </Layer>
      {/* pola titik yang mengalir */}
      <motion.div className="absolute inset-0 opacity-70 [background-image:radial-gradient(rgba(139,92,246,0.28)_1.2px,transparent_1.2px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,black,transparent)]"
        style={{ backgroundPositionY: dots }} />
      {/* simbol kode melayang */}
      <Layer x={glyphX} y={glyphY}>
        {CODE.map((g, i) => (
          <span key={i} className={`pb-rise absolute -bottom-[8vh] select-none font-mono font-bold text-violet-500 dark:text-violet-300 ${g.hide ? 'hidden sm:block' : ''}`}
            style={{ left: `${g.left}%`, fontSize: g.size, animationDuration: `${g.dur}s`, animationDelay: `${g.delay}s`, ['--sway' as string]: `${g.sway}px`, ['--rot' as string]: `${g.rot}deg`, ['--o' as string]: g.o } as CSSProperties}>
            {g.g}
          </span>
        ))}
      </Layer>
    </>
  );
}

export function PageBackdrop({ variant, children }: { variant: Variant; children: ReactNode }) {
  const reduce = !!useReducedMotion();
  const { scrollY } = useScroll();
  const sy = useSpring(scrollY, { stiffness: 110, damping: 26, mass: 0.5 });
  const time = useTime();
  const c: Ctx = { sy, time, reduce };
  return (
    <div className="relative isolate">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
        {variant === 'events' && <Events c={c} />}
        {variant === 'blog' && <Blog c={c} />}
      </div>
      {children}
    </div>
  );
}
