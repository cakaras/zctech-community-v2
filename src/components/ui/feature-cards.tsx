'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Reveal } from '@/components/ui/reveal';
import { Calendar, BookOpen, Users, Flag, ArrowRight } from 'lucide-react';

export function FeatureCards() {
  const programs = [
    {
      title: 'Events & Meetups',
      path: '/events',
      linkLabel: 'Lihat Kegiatan',
      desc: 'Gathering rutin, webinar, dan sesi diskusi bersama praktisi industri.',
      icon: <Calendar className="w-5 h-5" />,
      tag: 'Regular Agenda',
    },
    {
      title: 'Community & Networking',
      path: 'https://discord.gg/s67RfATTBk',
      linkLabel: 'Gabung Discord',
      desc: 'Ruang diskusi, tanya jawab, dan berjejaring bersama anggota ZCTech.',
      icon: <Users className="w-5 h-5" />,
      tag: 'Komunitas',
    },
    {
      title: 'Tech Blog & Insights',
      path: '/blog',
      linkLabel: 'Baca Writeup',
      desc: 'Artikel edukatif, analisis celah keamanan (writeups), dan tutorial teknis.',
      icon: <BookOpen className="w-5 h-5" />,
      tag: 'Technical Writeups',
    },
    {
      title: 'CTF & Competition',
      path: 'https://discord.gg/s67RfATTBk',
      linkLabel: 'Ikuti Info CTF',
      desc: 'Latihan mandiri, Solve CTF, dan informasi kompetisi Capture The Flag (CTF) untuk mengasah skill hacking secara etis.',
      icon: <Flag className="w-5 h-5" />,
      tag: 'Capture The Flag',
    },
  ];

  return (
    <section className="w-full bg-transparent px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12">
          <Reveal direction="left">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">Pilar Kami</span>
          </Reveal>
          <Reveal direction="blur" delay={0.1}>
            <h2 className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">Pilar Komunitas ZCTech</h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-3 max-w-lg text-sm text-muted-foreground">
              Wadah belajar, berbagi, dan berjejaring bagi para antusias cybersecurity.
            </p>
          </Reveal>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {programs.map((prog, i) => {
            const external = prog.path.startsWith('http');
            return (
              <motion.article
                key={prog.title}
                initial={{ opacity: 0, y: 60, scale: 0.92, filter: 'blur(10px)' }}
                whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: 0.8, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                viewport={{ once: true, amount: 0.25 }}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-muted p-6 transition hover:border-border"
              >
                <div>
                  <div className="mb-4 text-emerald-600 dark:text-emerald-300">{prog.icon}</div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                    {prog.tag}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-300">
                    {prog.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">{prog.desc}</p>
                </div>
                <Link
                  href={prog.path}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition hover:text-emerald-500"
                >
                  {prog.linkLabel}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default FeatureCards;
