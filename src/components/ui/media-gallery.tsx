'use client';

import React from 'react';
import { Film, Image as ImageIcon } from 'lucide-react';

export function MediaGallery() {
  const photos = [
    { src: '/kegiatan/img-01.jpg', title: 'Persiapan Panggung Seminar Cyber Security', tag: 'Persiapan', col: 'md:col-span-1' },
    { src: '/kegiatan/img-02.jpg', title: 'Foto Bersama Peserta Seminar', tag: 'Dokumentasi', col: 'md:col-span-1' },
    { src: '/kegiatan/img-03.jpg', title: 'Dokumentasi Bersama Peserta', tag: 'Dokumentasi', col: 'md:col-span-1' },
    { src: '/kegiatan/img-04.jpg', title: 'Foto Bersama Pemateri & Peserta', tag: 'Dokumentasi', col: 'md:col-span-2' },
    { src: '/kegiatan/img-05.jpg', title: 'Pemaparan Materi Seminar', tag: 'Seminar', col: 'md:col-span-1' },
    { src: '/kegiatan/img-06.jpg', title: 'Sesi Pemaparan oleh Pemateri', tag: 'Seminar', col: 'md:col-span-1' },
    { src: '/kegiatan/img-07.jpg', title: 'Peserta Menyimak Materi', tag: 'Peserta', col: 'md:col-span-2' },
    { src: '/kegiatan/img-08.jpg', title: 'Materi Jenis-jenis Hacker', tag: 'Materi', col: 'md:col-span-1' },
    { src: '/kegiatan/img-09.jpg', title: 'Suasana Seminar dari Sisi Peserta', tag: 'Peserta', col: 'md:col-span-1' },
    { src: '/kegiatan/img-10.jpg', title: 'Pemateri & Moderator di Panggung', tag: 'Seminar', col: 'md:col-span-1' },
    { src: '/kegiatan/img-11.jpg', title: 'Antusiasme Peserta Seminar', tag: 'Peserta', col: 'md:col-span-3' },
  ];

  return (
    <section id="portfolio" className="py-20 px-6 max-w-7xl mx-auto border-b border-zinc-900">
      <div className="text-center mb-14">
        <span className="px-3.5 py-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/10 text-cyan-400 text-xs font-mono font-bold tracking-widest uppercase flex items-center justify-center gap-1.5 w-max mx-auto">
          <ImageIcon className="w-3.5 h-3.5" /> Media & Dokumentasi Lengkap
        </span>
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mt-4 mb-3">
          Galeri Kegiatan & Rekaman Video
        </h2>
        <p className="text-zinc-400 text-xs sm:text-sm max-w-lg mx-auto">
          Seluruh 11 foto dokumentasi dan video rekaman kegiatan ZCTech Community.
        </p>
      </div>

      {/* 1. Video Theater Highlight */}
      <div className="mb-8 rounded-3xl overflow-hidden border border-white/10 bg-zinc-950 shadow-2xl relative">
        <video
          controls
          playsInline
          autoPlay
          muted
          loop
          preload="auto"
          className="w-full h-[400px] md:h-[500px] object-cover block"
        >
          <source src="/kegiatan/activity.mp4" type="video/mp4" />
          Browser Anda tidak mendukung pemutar video HTML5.
        </video>
        <div className="absolute top-4 left-4 z-20 pointer-events-none">
          <span className="px-3 py-1.5 rounded-full bg-zinc-950/90 border border-white/10 text-xs font-mono text-emerald-400 flex items-center gap-1.5 shadow-lg">
            <Film className="w-3.5 h-3.5" /> Video Dokumentasi Utama
          </span>
        </div>
      </div>

      {/* 2. Photo Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {photos.map((item, idx) => (
          <div
            key={idx}
            className={`group relative rounded-3xl overflow-hidden border border-white/10 bg-zinc-950 h-[300px] shadow-xl ${item.col}`}
          >
            {/* Image - 100% Opacity Instant Visible */}
            <img
              src={item.src}
              alt={item.title}
              loading="eager"
              className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500 opacity-100 block"
            />

            {/* Tag Badge */}
            <div className="absolute top-4 left-4 z-20 pointer-events-none">
              <span className="px-3 py-1 rounded-full bg-zinc-950/90 border border-white/10 text-[10px] font-mono text-emerald-300 shadow-md">
                {item.tag}
              </span>
            </div>

            {/* Title Overlay */}
            <div className="absolute bottom-0 inset-x-0 p-5 z-20 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent pointer-events-none">
              <h3 className="text-base font-bold text-white">
                {item.title}
              </h3>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default MediaGallery;
