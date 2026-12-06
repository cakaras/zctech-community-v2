'use client';

import { useEffect, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Reveal } from '@/components/ui/reveal';
import { Carousel_006 } from '@/components/ui/skiper-ui/skiper54';

const images = [
  { src: '/kegiatan/img-02.jpg', alt: 'Foto Bersama Peserta Seminar Cyber Security Samarinda', title: 'Foto Bersama Peserta Seminar Cyber Security Samarinda' },
  { src: '/kegiatan/img-01.jpg', alt: 'Meeting Internal Lomba CTF Zctech', title: 'Meeting Internal Lomba CTF Zctech' },
  { src: '/kegiatan/img-03.jpg', alt: 'Dokumentasi Perlombaan CTF', title: 'Dokumentasi Perlombaan CTF' },
  { src: '/kegiatan/img-08.jpg', alt: 'Materi Jenis-jenis Hacker', title: 'Materi Jenis-jenis Hacker' },
  { src: '/kegiatan/img-04.jpg', alt: 'Tim Internal Zctech', title: 'Tim Internal Zctech' },
  { src: '/kegiatan/img-05.jpg', alt: 'Dokumentasi Webinar Machine Learning', title: 'Dokumentasi Webinar Machine Learning' },
  { src: '/kegiatan/img-06.jpg', alt: 'Foto Bersama Dengan Smkn 7 samarinda ', title: 'Foto Bersama Dengan Smkn 7 samarinda' },
  { src: '/kegiatan/img-10.jpg', alt: 'Pemateri & Moderator di Panggung', title: 'Pemateri & Moderator di Panggung' },
  { src: '/kegiatan/img-07.jpg', alt: 'Dokumentasi Bersama Seminar Tech Future Expo 2026', title: 'Dokumentasi Bersama Seminar Tech Future Expo 2026' },
];

export function SkiperGallery() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoBoxRef = useRef<HTMLDivElement>(null);
  // video starts when ~50% visible and pauses when it leaves the screen
  const inView = useInView(videoBoxRef, { amount: 0.5 });

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (inView) {
      v.play().catch(() => {
        /* autoplay blocked: the user can still press play */
      });
    } else {
      v.pause();
    }
  }, [inView]);

  return (
    <section className="w-full overflow-hidden bg-transparent px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div>
          <Reveal direction="left">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">Galeri & Video</span>
          </Reveal>
          <Reveal direction="blur" delay={0.1}>
            <h2 className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">Momen Komunitas Kami</h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
              Dokumentasi kegiatan, meetup, dan workshop ZCTech Community.
            </p>
          </Reveal>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 50, filter: 'blur(12px)' }}
          whileInView={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12"
        >
          <Carousel_006
            images={images}
            className=""
            loop={true}
            showNavigation={true}
            showPagination={true}
            autoplay={false}
          />
        </motion.div>

        <motion.div
          ref={videoBoxRef}
          initial={{ opacity: 0, y: 60, scale: 0.92, filter: 'blur(12px)' }}
          whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12 overflow-hidden rounded-2xl border border-border bg-muted"
        >
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="metadata"
            controls
            poster="/kegiatan/img-01.jpg"
            className="h-auto w-full max-h-[70vh] bg-black object-contain"
          >
            <source src="/kegiatan/activity.mp4" type="video/mp4" />
            Browser Anda tidak mendukung pemutar video.
          </video>
        </motion.div>
      </div>
    </section>
  );
}
