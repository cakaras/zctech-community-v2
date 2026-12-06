'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';

/* ---------- static data (deterministic, so server and client render the same) ---------- */

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

type Node = { x: number; y: number; r: number; delay: number };
type Edge = { a: Node; b: Node; from: number; to: number };

// three depth layers: far (slow, small, faint) -> near (fast, bigger, brighter)
const LAYERS = [
  { count: 16, r: [1.5, 2.2], speed: 60, opacity: 0.35, link: 230, seed: 7 },
  { count: 12, r: [2.2, 3.2], speed: 140, opacity: 0.6, link: 280, seed: 21 },
  { count: 8, r: [3.2, 4.4], speed: 260, opacity: 0.9, link: 340, seed: 53 },
].map((l) => {
  const rand = rng(l.seed);
  const nodes: Node[] = Array.from({ length: l.count }, () => ({
    x: 40 + rand() * 1360,
    y: 20 + rand() * 1000,
    r: l.r[0] + rand() * (l.r[1] - l.r[0]),
    delay: rand() * 4,
  }));
  // connect each node to its two nearest neighbours (no duplicates)
  const seen = new Set<string>();
  const edges: Edge[] = [];
  nodes.forEach((a, i) => {
    nodes
      .map((b, j) => ({ b, j, d: Math.hypot(a.x - b.x, a.y - b.y) }))
      .filter((o) => o.j !== i && o.d < l.link)
      .sort((m, n) => m.d - n.d)
      .slice(0, 2)
      .forEach((o) => {
        const key = i < o.j ? `${i}-${o.j}` : `${o.j}-${i}`;
        if (seen.has(key)) return;
        seen.add(key);
        const start = 0.08 + rand() * 0.55;
        edges.push({ a, b: o.b, from: start, to: start + 0.18 });
      });
  });
  return { ...l, nodes, edges };
});

// big flowing curves; a glowing "pen tip" rides the end of the drawn line
const CURVES = [
  { d: 'M-60 700 C 260 440, 520 860, 820 580 S 1280 300, 1500 500', from: 0.04, to: 0.95, w: 1.6, o: 0.7 },
  { d: 'M-60 260 C 240 520, 560 120, 860 360 S 1260 740, 1500 540', from: 0.14, to: 1, w: 1.1, o: 0.45 },
];

/* ---------- pieces ---------- */

function EdgeLine({ e, p }: { e: Edge; p: MotionValue<number> }) {
  const pathLength = useTransform(p, [e.from, e.to], [0, 1], { clamp: true });
  return (
    <motion.line
      x1={e.a.x}
      y1={e.a.y}
      x2={e.b.x}
      y2={e.b.y}
      stroke="currentColor"
      strokeWidth={1}
      style={{ pathLength }}
    />
  );
}

function Curve({ c, p }: { c: (typeof CURVES)[number]; p: MotionValue<number> }) {
  const pathRef = useRef<SVGPathElement>(null);
  const pathLength = useTransform(p, [c.from, c.to], [0, 1], { clamp: true });
  const point = (t: number, axis: 'x' | 'y') => {
    const el = pathRef.current;
    if (!el) return 0;
    return el.getPointAtLength(el.getTotalLength() * t)[axis];
  };
  const x = useTransform(pathLength, (t) => point(t, 'x'));
  const y = useTransform(pathLength, (t) => point(t, 'y'));
  const tipOpacity = useTransform(pathLength, [0, 0.03, 0.97, 1], [0, 1, 1, 0]);
  return (
    <>
      <motion.path
        ref={pathRef}
        d={c.d}
        stroke="url(#sb-line)"
        strokeWidth={c.w}
        strokeLinecap="round"
        strokeOpacity={c.o}
        style={{ pathLength }}
      />
      <motion.g style={{ x, y, opacity: tipOpacity }}>
        <circle r="16" className="fill-emerald-400/20" />
        <circle r="5" className="fill-emerald-400" />
      </motion.g>
    </>
  );
}

function Layer({ layer, p }: { layer: (typeof LAYERS)[number]; p: MotionValue<number> }) {
  const y = useTransform(p, [0, 1], [0, -layer.speed]);
  return (
    <motion.g style={{ y }} opacity={layer.opacity} className="text-emerald-500">
      {layer.edges.map((e, i) => (
        <EdgeLine key={i} e={e} p={p} />
      ))}
      {layer.nodes.map((n, i) => (
        <circle
          key={i}
          cx={n.x}
          cy={n.y}
          r={n.r}
          className="sb-twinkle fill-emerald-500"
          style={{ animationDelay: `${n.delay}s` }}
        />
      ))}
    </motion.g>
  );
}

/**
 * Scroll-driven background for a block of sections. Layers, back to front:
 * drifting aurora, a light beam sweeping across, a faint grid + dot field,
 * a three-depth constellation that connects as you scroll, and flowing lines
 * drawn by a glowing tip. Scrolling back up un-draws everything.
 * Only transforms/opacity animate, so it stays smooth on phones.
 */
export function ScrollBackdrop({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 80, damping: 26, mass: 0.7 });

  // whole backdrop fades in at the start of the block and out at the end
  const layerOpacity = useTransform(p, [0.03, 0.18, 0.82, 0.97], [0, 1, 1, 0]);

  const aAx = useTransform(p, [0, 1], ['-10%', '12%']);
  const aAy = useTransform(p, [0, 1], ['-10%', '40%']);
  const aBx = useTransform(p, [0, 1], ['14%', '-12%']);
  const aBy = useTransform(p, [0, 1], ['50%', '-8%']);
  const aCx = useTransform(p, [0, 1], ['-6%', '8%']);
  const aCy = useTransform(p, [0, 1], ['70%', '15%']);
  const aScale = useTransform(p, [0, 0.5, 1], [0.9, 1.2, 0.95]);

  const beamX = useTransform(p, [0, 1], ['-45vw', '130vw']);
  const gridY = useTransform(p, [0, 1], ['0%', '-8%']);
  const dotsY = useTransform(p, [0, 1], ['0%', '-18%']);

  return (
    <div ref={ref} className="relative isolate overflow-clip bg-background">
      {!reduce && (
        <motion.div
          aria-hidden
          style={{ opacity: layerOpacity }}
          className="pointer-events-none sticky top-0 -z-10 -mb-[100vh] h-screen w-full overflow-hidden"
        >
          {/* aurora: three colour fields, radial gradients (no blur filters) */}
          <motion.div style={{ x: aAx, y: aAy, scale: aScale }} className="absolute -left-[10%] top-0 h-[80vh] w-[70vw] will-change-transform">
            <div className="sb-drift h-full w-full bg-[radial-gradient(closest-side,rgba(16,185,129,0.3),transparent)]" />
          </motion.div>
          <motion.div style={{ x: aBx, y: aBy, scale: aScale }} className="absolute -right-[12%] top-0 h-[75vh] w-[65vw] will-change-transform">
            <div className="sb-drift h-full w-full bg-[radial-gradient(closest-side,rgba(20,184,166,0.26),transparent)] [animation-delay:-6s]" />
          </motion.div>
          <motion.div style={{ x: aCx, y: aCy, scale: aScale }} className="absolute left-[25%] top-0 h-[60vh] w-[55vw] will-change-transform">
            <div className="sb-drift h-full w-full bg-[radial-gradient(closest-side,rgba(56,189,248,0.2),transparent)] [animation-delay:-12s]" />
          </motion.div>

          {/* light beam sweeping across with scroll */}
          <motion.div
            style={{ x: beamX }}
            className="absolute -top-[10%] h-[120%] w-[26vw] -skew-x-[20deg] bg-gradient-to-r from-transparent via-emerald-400/[0.09] to-transparent will-change-transform"
          />

          {/* large faint grid + fine dots, moving at different speeds for depth */}
          <div
            className="absolute inset-0"
            style={{
              maskImage: 'radial-gradient(ellipse 85% 75% at 50% 50%, black 25%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 50%, black 25%, transparent 100%)',
            }}
          >
            <motion.div
              style={{
                y: gridY,
                backgroundImage:
                  'linear-gradient(to right, rgba(16,185,129,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.09) 1px, transparent 1px)',
                backgroundSize: '120px 120px',
              }}
              className="absolute inset-x-0 -top-[5%] h-[115%] will-change-transform"
            />
            <motion.div
              style={{
                y: dotsY,
                backgroundImage: 'radial-gradient(circle, rgba(16,185,129,0.45) 1px, transparent 1.6px)',
                backgroundSize: '30px 30px',
              }}
              className="absolute inset-x-0 -top-[5%] h-[130%] will-change-transform"
            />
          </div>

          {/* constellation + flowing lines */}
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
            <defs>
              <linearGradient id="sb-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#10b981" stopOpacity="0" />
                <stop offset="0.25" stopColor="#10b981" />
                <stop offset="0.75" stopColor="#14b8a6" />
                <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
              </linearGradient>
            </defs>
            {LAYERS.map((l, i) => (
              <Layer key={i} layer={l} p={p} />
            ))}
            {CURVES.map((c, i) => (
              <Curve key={i} c={c} p={p} />
            ))}
          </svg>
        </motion.div>
      )}

      {/* edge fades: blend the backdrop into the sections above and below */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-0 h-80 bg-gradient-to-b from-background via-background/85 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-72 bg-gradient-to-t from-muted via-muted/85 to-transparent" />

      <div className="relative z-0">{children}</div>
    </div>
  );
}

export default ScrollBackdrop;
