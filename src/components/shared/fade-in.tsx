'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface FadeInProps {
  children: ReactNode;
  className?: string;
  direction?: 'up' | 'left' | 'right';
  delay?: number;
}

export function FadeIn({ children, className, direction = 'up', delay = 0 }: FadeInProps) {
  const x = direction === 'left' ? -70 : direction === 'right' ? 70 : 0;
  const y = direction === 'up' ? 40 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, x, y, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, x: 0, y: 0, filter: 'blur(0px)' }}
      transition={{ delay, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      viewport={{ once: true, amount: 0.2 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
