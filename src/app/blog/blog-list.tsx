'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock } from 'lucide-react';
import type { Post } from '@/lib/types';
import { Reveal } from '@/components/ui/reveal';

const categories = ['Semua', 'writeup', 'tutorial', 'news', 'opinion'];

const label: Record<string, string> = {
  writeup: 'Writeup',
  tutorial: 'Tutorial',
  news: 'News',
  opinion: 'Opini',
};

export function BlogList({ posts }: { posts: Post[] }) {
  const [category, setCategory] = useState('Semua');

  const filtered = useMemo(() => {
    if (category === 'Semua') return posts;
    return posts.filter((p) => p.category === category);
  }, [posts, category]);

  return (
    <section className="w-full px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((c, ci) => (
            <Reveal key={c} direction="zoom" delay={ci * 0.07}>
            <button
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                category === c
                  ? 'bg-emerald-400 text-black'
                  : 'border border-border bg-background text-muted-foreground hover:bg-card'
              }`}
            >
              {label[c] || c}
            </button>
            </Reveal>
          ))}
        </div>

        <motion.div layout className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {filtered.map((post, index) => (
              <motion.article
                key={post.slug}
                layout
                initial={{ opacity: 0, y: 60, scale: 0.92, filter: 'blur(10px)' }}
                whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.8, delay: (index % 3) * 0.12, ease: [0.22, 1, 0.36, 1] }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="group flex flex-col rounded-2xl border border-border bg-background p-4"
              >
                <Link href={`/blog/${post.slug}`} className="block">
                  <div className="relative h-48 overflow-hidden rounded-xl">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-4">
                    <Reveal direction="left" delay={0.3}>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                        {label[post.category]}
                      </span>
                    </Reveal>
                    <Reveal delay={0.4}>
                      <h3 className="mt-2 text-lg font-bold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-300">
                        {post.title}
                      </h3>
                    </Reveal>
                    <Reveal delay={0.5}>
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
                    </Reveal>
                    <Reveal delay={0.6}>
                      <div className="mt-4 flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{post.author}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {post.readingTime} menit baca
                        </span>
                      </div>
                    </Reveal>
                  </div>
                </Link>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
