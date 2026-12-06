'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

type Direction = 'up' | 'down' | 'left' | 'right' | 'zoom' | 'blur' | 'none';

const HIDDEN: Record<Direction, Record<string, string | number>> = {
  up: { y: 40 },
  down: { y: -40 },
  left: { x: -70 },
  right: { x: 70 },
  zoom: { scale: 0.82 },
  blur: { filter: 'blur(14px)', y: 16 },
  none: {},
};

const SHOWN = { opacity: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)' };

/**
 * Scroll-reveal wrapper: fades + slides/zooms its children in when they enter
 * the viewport (works for mouse wheel and touch swipe). Plays once.
 */
export function Reveal({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.75,
  amount = 0.2,
  className,
}: {
  children: ReactNode;
  direction?: Direction;
  delay?: number;
  duration?: number;
  amount?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, ...HIDDEN[direction] }}
      whileInView={SHOWN}
      viewport={{ once: true, amount }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default Reveal;
