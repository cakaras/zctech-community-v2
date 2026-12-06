'use client';

import React from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  MotionValue,
} from 'framer-motion';
import { ArrowRight, Terminal } from 'lucide-react';

export const HeroParallax = ({
  products,
}: {
  products?: {
    title: string;
    link: string;
    thumbnail: string;
  }[];
}) => {
  const defaultProducts = [
    { title: 'Persiapan Panggung Seminar Cyber Security', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-01.jpg' },
    { title: 'Foto Bersama Peserta Seminar', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-02.jpg' },
    { title: 'Dokumentasi Bersama Peserta', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-03.jpg' },
    { title: 'Foto Bersama Pemateri & Peserta', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-04.jpg' },
    { title: 'Pemaparan Materi Seminar', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-05.jpg' },
    { title: 'Sesi Pemaparan oleh Pemateri', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-06.jpg' },
    { title: 'Peserta Menyimak Materi', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-07.jpg' },
    { title: 'Materi Jenis-jenis Hacker', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-08.jpg' },
    { title: 'Suasana Seminar dari Sisi Peserta', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-09.jpg' },
    { title: 'Pemateri & Moderator di Panggung', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-10.jpg' },
    { title: 'Antusiasme Peserta Seminar', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-11.jpg' },
    { title: 'Introducing to Bug Bounty: Hunting for Treasure', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-01.jpg' },
    { title: 'Komunitas ZCTech Berkumpul', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-02.jpg' },
    { title: 'Momen Kebersamaan Peserta', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-03.jpg' },
    { title: 'Dokumentasi Seminar Cyber Security', link: 'https://discord.gg/s67RfATTBk', thumbnail: '/kegiatan/img-04.jpg' },
  ];

  const items = products && products.length >= 15 ? products : defaultProducts;

  const firstRow = items.slice(0, 5);
  const secondRow = items.slice(5, 10);
  const thirdRow = items.slice(10, 15);
  const ref = React.useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });

  const springConfig = { stiffness: 300, damping: 30, bounce: 100 };

  const translateX = useSpring(
    useTransform(scrollYProgress, [0, 1], [0, 400]),
    springConfig
  );
  const translateXReverse = useSpring(
    useTransform(scrollYProgress, [0, 1], [0, -400]),
    springConfig
  );
  const rotateX = useSpring(
    useTransform(scrollYProgress, [0, 0.2], [8, 0]),
    springConfig
  );
  const opacity = useSpring(
    useTransform(scrollYProgress, [0, 0.2], [0.6, 1]),
    springConfig
  );
  const rotateZ = useSpring(
    useTransform(scrollYProgress, [0, 0.2], [8, 0]),
    springConfig
  );
  const translateY = useSpring(
    useTransform(scrollYProgress, [0, 0.2], [0, 120]),
    springConfig
  );

  return (
    <div
      ref={ref}
      className="min-h-[110vh] overflow-hidden antialiased relative flex flex-col self-auto [perspective:1000px] [transform-style:preserve-3d] bg-background"
    >
      <Header />
      <motion.div
        style={{
          rotateX,
          rotateZ,
          translateY,
          opacity,
          willChange: 'transform, opacity',
        }}
        className="absolute inset-0 z-0 w-full h-full flex flex-col justify-center"
      >
        <motion.div className="flex flex-row-reverse space-x-reverse space-x-8 mb-8" style={{ willChange: 'transform' }}>
          {firstRow.map((product, idx) => (
            <ProductCard
              product={product}
              translate={translateX}
              key={product.title + idx}
            />
          ))}
        </motion.div>
        <motion.div className="flex flex-row mb-8 space-x-8" style={{ willChange: 'transform' }}>
          {secondRow.map((product, idx) => (
            <ProductCard
              product={product}
              translate={translateXReverse}
              key={product.title + idx}
            />
          ))}
        </motion.div>
        <motion.div className="flex flex-row-reverse space-x-reverse space-x-8" style={{ willChange: 'transform' }}>
          {thirdRow.map((product, idx) => (
            <ProductCard
              product={product}
              translate={translateX}
              key={product.title + idx}
            />
          ))}
        </motion.div>
      </motion.div>
      {/* soft fade so the photo rows melt into the next section instead of being cut off */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-56 bg-gradient-to-b from-transparent via-background/70 to-background sm:h-72"
      />
    </div>
  );
};

export const Header = () => {
  return (
    <div className="max-w-7xl relative mx-auto pt-20 pb-8 md:pt-28 md:pb-12 px-6 w-full left-0 top-0 z-30">
      <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 backdrop-blur-xl mb-6">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span className="text-xs font-mono font-semibold tracking-wider text-emerald-600 dark:text-emerald-300 uppercase">
          Official ZCTech Community Hub
        </span>
      </div>

      <h1 className="text-4xl md:text-7xl font-extrabold text-foreground leading-[1.1] max-w-4xl tracking-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
        Pusat Ekosistem <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
          Cybersecurity & Tech Talent
        </span>
      </h1>
      <p className="max-w-2xl text-base md:text-xl mt-6 text-foreground font-normal leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
        Wadah terbuka bagi para antusias keamanan siber, pentester, dan pengembang teknologi Indonesia. Mari berbagi wawasan, ikuti kegiatan komunitas, dan tingkatkan keahlian teknis Anda.
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-4 mt-10">
        <a
          href="https://discord.gg/s67RfATTBk"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto px-8 py-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-black font-extrabold text-xs tracking-wide transition-all shadow-[0_0_25px_rgba(52,211,153,0.4)] hover:scale-105 flex items-center justify-center gap-2 group"
        >
          <span>Gabung Discord Server</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </a>

        <a
          href="/events"
          className="w-full sm:w-auto px-8 py-4 rounded-full bg-card hover:bg-secondary text-foreground border border-border font-semibold text-xs transition-all flex items-center justify-center gap-2"
        >
          <span>Lihat Kegiatan</span>
        </a>
      </div>
    </div>
  );
};

export const ProductCard = ({
  product,
  translate,
}: {
  product: {
    title: string;
    link: string;
    thumbnail: string;
  };
  translate: MotionValue<number>;
}) => {
  return (
    <motion.div
      style={{
        x: translate,
        willChange: 'transform',
      }}
      whileHover={{
        y: -10,
      }}
      key={product.title}
      className="group/product h-64 w-[22rem] sm:h-72 sm:w-[26rem] relative flex-shrink-0 rounded-2xl overflow-hidden border border-border bg-muted shadow-2xl"
    >
      <a
        href={product.link}
        target="_blank"
        rel="noopener noreferrer"
        className="block group-hover/product:shadow-2xl w-full h-full"
      >
        <img
          src={product.thumbnail}
          alt={product.title}
          loading="lazy"
          className="object-cover object-center absolute h-full w-full inset-0 opacity-80 group-hover/product:opacity-100 transition-opacity duration-300"
        />
      </a>
      <div className="absolute inset-0 h-full w-full opacity-40 bg-background pointer-events-none"></div>
      <h2 className="font-bold text-foreground absolute bottom-4 left-4 opacity-0 group-hover/product:opacity-100 transition-opacity duration-300 text-sm z-10">
        {product.title}
      </h2>
    </motion.div>
  );
};

export default HeroParallax;
