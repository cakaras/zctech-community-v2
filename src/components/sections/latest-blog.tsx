'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import type { Post } from '@/lib/types';
import { Reveal } from '@/components/ui/reveal';

export function LatestBlog({ posts: latest }: { posts: Post[] }) {

  return (
    <section className="w-full bg-transparent px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Reveal direction="left"><span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">Artikel Terbaru</span></Reveal>
            <Reveal direction="blur" delay={0.1}><h2 className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">Dari Blog Komunitas</h2></Reveal>
          </div>
          <Reveal direction="right" delay={0.2}>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition hover:text-emerald-500"
            >
              Lihat semua artikel
              <span className="text-lg">→</span>
            </Link>
          </Reveal>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {latest.map((post, index) => (
            <motion.article
              key={post.slug}
              initial={{ opacity: 0, y: 60, scale: 0.92, filter: 'blur(10px)' }}
              whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 0.8, delay: index * 0.12, ease: [0.22, 1, 0.36, 1] }}
              viewport={{ once: true, amount: 0.25 }}
              className="group rounded-2xl border border-border bg-muted p-4 transition hover:border-border"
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
                  <Reveal direction="left" delay={index * 0.12 + 0.3}>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                      {post.category}
                    </span>
                  </Reveal>
                  <Reveal delay={index * 0.12 + 0.4}>
                    <h3 className="mt-2 text-lg font-bold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-300">
                      {post.title}
                    </h3>
                  </Reveal>
                  <Reveal delay={index * 0.12 + 0.5}>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
                  </Reveal>
                  <Reveal delay={index * 0.12 + 0.6}>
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
        </div>
      </div>
    </section>
  );
}
