'use client';

import { useRef, type ReactNode } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';

/* ---------- deterministic "constellation" data (same on server + client) ---------- */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function makeLayer(seed: number, count: number, maxDist: number) {
  const rnd = seeded(seed);
  const nodes = Array.from({ length: count }, () => ({ x: rnd() * 100, y: rnd() * 100, r: 0.35 + rnd() * 0.6 }));
  const edges: [number, number][] = [];
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++)
      if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < maxDist) edges.push([i, j]);
  return { nodes, edges };
}

const LAYERS = [
  { ...makeLayer(11, 22, 22), from: 120, to: -200, rot: 4, opacity: 0.8 },
  { ...makeLayer(29, 16, 28), from: 260, to: -420, rot: -6, opacity: 0.55 },
  { ...makeLayer(47, 10, 38), from: 420, to: -760, rot: 8, opacity: 0.4 },
];

function Constellation({ layer, p }: { layer: (typeof LAYERS)[number]; p: MotionValue<number> }) {
  const y = useTransform(p, [0, 1], [layer.from, layer.to]);
  const rotate = useTransform(p, [0, 1], [-layer.rot, layer.rot]);
  return (
    <motion.svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      style={{ y, rotate, opacity: layer.opacity }}
      className="absolute inset-[-10%] h-[120%] w-[120%] will-change-transform"
    >
      {layer.edges.map(([a, b], i) => (
        <line
          key={i}
          x1={layer.nodes[a].x}
          y1={layer.nodes[a].y}
          x2={layer.nodes[b].x}
          y2={layer.nodes[b].y}
          stroke="rgb(52 211 153)"
          strokeWidth="1"
          strokeOpacity="0.55"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {layer.nodes.map((n, i) => (
        <circle key={i} cx={n.x} cy={n.y} r={n.r} fill="rgb(110 231 183)" />
      ))}
    </motion.svg>
  );
}

/* ---------- aurora ribbons ---------- */
const AURORAS = [
  { top: '12%', from: '-35%', to: '35%', rot: -14, color: 'from-indigo-500/30 via-emerald-400/30 to-cyan-400/20', h: 'h-56' },
  { top: '46%', from: '40%', to: '-40%', rot: 10, color: 'from-emerald-400/30 via-teal-400/25 to-indigo-500/25', h: 'h-64' },
  { top: '74%', from: '-25%', to: '45%', rot: -8, color: 'from-cyan-400/25 via-indigo-400/25 to-emerald-400/30', h: 'h-48' },
];

function Aurora({ a, p }: { a: (typeof AURORAS)[number]; p: MotionValue<number> }) {
  const x = useTransform(p, [0, 1], [a.from, a.to]);
  const rotate = useTransform(p, [0, 1], [a.rot, -a.rot]);
  const opacity = useTransform(p, [0, 0.5, 1], [0.35, 1, 0.35]);
  return (
    <motion.div
      style={{ top: a.top, x, rotate, opacity }}
      className={`absolute -inset-x-1/4 ${a.h} rounded-[100%] bg-gradient-to-r ${a.color} blur-3xl will-change-transform`}
    />
  );
}

/* ---------- rising particles ---------- */
const PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const r = seeded(100 + i);
  return { left: `${Math.round(r() * 96) + 2}%`, size: 3 + Math.round(r() * 5), from: 200 + r() * 500, to: -(300 + r() * 700) };
});

function Particle({ d, p }: { d: (typeof PARTICLES)[number]; p: MotionValue<number> }) {
  const y = useTransform(p, [0, 1], [d.from, d.to]);
  const opacity = useTransform(p, [0, 0.2, 0.8, 1], [0, 0.9, 0.9, 0]);
  return (
    <motion.span
      style={{ left: d.left, bottom: 0, y, opacity, width: d.size, height: d.size }}
      className="absolute rounded-full bg-emerald-400 shadow-[0_0_12px_2px_rgba(52,211,153,0.6)]"
    />
  );
}

/* ---------- floating "chat" tags ---------- */
const TAGS = [
  { t: '# diskusi', left: '7%', top: '18%', from: 60, to: -200, rot: -6 },
  { t: '@komunitas', left: '80%', top: '14%', from: 120, to: -260, rot: 5 },
  { t: '# ctf', left: '14%', top: '72%', from: 200, to: -140, rot: 7 },
  { t: '+1', left: '88%', top: '66%', from: 90, to: -300, rot: -9 },
  { t: '# belajar-bareng', left: '58%', top: '84%', from: 160, to: -220, rot: 4 },
  { t: 'GG', left: '40%', top: '8%', from: 100, to: -180, rot: -4 },
];

function Tag({ g, p }: { g: (typeof TAGS)[number]; p: MotionValue<number> }) {
  const y = useTransform(p, [0, 1], [g.from, g.to]);
  const rotate = useTransform(p, [0, 1], [-g.rot, g.rot]);
  const opacity = useTransform(p, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);
  return (
    <motion.span
      style={{ left: g.left, top: g.top, y, rotate, opacity }}
      className="absolute select-none rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-semibold text-emerald-700/70 backdrop-blur-sm dark:text-emerald-200/70"
    >
      {g.t}
    </motion.span>
  );
}

/* ---------- ripples ---------- */
function Ripple({ i, p }: { i: number; p: MotionValue<number> }) {
  const scale = useTransform(p, [0, 1], [0.2 + i * 0.35, 1.6 + i * 0.35]);
  const opacity = useTransform(p, [0, 0.5, 1], [0, 0.55 - i * 0.12, 0]);
  return (
    <motion.div
      style={{ scale, opacity }}
      className="absolute left-1/2 top-1/2 h-[42rem] w-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-400/40"
    />
  );
}

/**
 * Scroll-driven backdrop for the Blog -> Sambutan -> Discord block.
 * Theme: a living community network (aurora + connected nodes + chat tags).
 */
export function ScrollBackdropNetwork({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6 });

  const rayX1 = useTransform(p, [0, 1], ['-20vw', '90vw']);
  const rayX2 = useTransform(p, [0, 1], ['100vw', '-10vw']);
  const hue = useTransform(p, [0, 0.5, 1], [0, -25, 15]);
  const filter = useTransform(hue, (h) => `hue-rotate(${h}deg)`);

  return (
    <div ref={ref} className="relative isolate overflow-clip bg-gradient-to-b from-muted via-background to-muted">
      {!reduce && (
        <div
          aria-hidden
          className="pointer-events-none sticky top-0 -z-10 -mb-[100vh] h-screen w-full overflow-hidden"
        >
          <motion.div style={{ filter }} className="absolute inset-0">
            {AURORAS.map((a, i) => (
              <Aurora key={i} a={a} p={p} />
            ))}

            {/* sweeping light rays */}
            <motion.div
              style={{ x: rayX1 }}
              className="absolute inset-y-0 left-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-emerald-300/15 to-transparent blur-md"
            />
            <motion.div
              style={{ x: rayX2 }}
              className="absolute inset-y-0 left-0 w-16 skew-x-12 bg-gradient-to-r from-transparent via-indigo-300/15 to-transparent blur-md"
            />

            {/* connected network, three depth layers */}
            {LAYERS.map((l, i) => (
              <Constellation key={i} layer={l} p={p} />
            ))}

            {/* expanding signal ripples */}
            {[0, 1, 2].map((i) => (
              <Ripple key={i} i={i} p={p} />
            ))}

            {PARTICLES.map((d, i) => (
              <Particle key={i} d={d} p={p} />
            ))}

            {TAGS.map((g) => (
              <Tag key={g.t} g={g} p={p} />
            ))}
          </motion.div>
        </div>
      )}

      {/* edge fades into the sections above and below */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-64 bg-gradient-to-b from-muted via-muted/80 to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-56 bg-gradient-to-t from-muted via-muted/80 to-transparent"
      />

      <div className="relative z-0">{children}</div>
    </div>
  );
}

export default ScrollBackdropNetwork;
