'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Quote } from 'lucide-react';
import { Reveal } from '@/components/ui/reveal';

type Voice = {
  id: string;
  text: string;
  name: string;
  role: string;
  avatar?: string;
};

const voices: Voice[] = [
  {
    id: 'amin',
    text: 'ZCTech Community hadir sebagai wadah belajar bersama untuk siapa saja yang ingin memulai dan berkembang di dunia cybersecurity. Saya percaya bahwa ilmu siber harus terbuka, praktis, dan dibagi dengan etika.',
    name: 'Amin',
    role: 'Ketua ZCTech',
    avatar: '/team/amin.jpg',
  },
  {
    id: 'raka',
    text: 'Jangan takut mencoba dan jangan malu bertanya. Setiap ahli keamanan siber pernah menjadi pemula, dan di ZCTech kita belajar bersama, saling menguatkan, dan tumbuh lebih cepat.',
    name: 'Raka Pratama',
    role: 'Wakil Ketua ZCTech',
  },
  {
    id: 'nadia',
    text: 'Percayalah pada kemampuanmu sendiri. Dengan semangat yang konsisten dan teman belajar yang tepat, tidak ada tantangan teknis yang terlalu besar. Yuk, belajar bersama kami!',
    name: 'Nadia Putri',
    role: 'Koordinator Edukasi',
  },
  {
    id: 'fajar',
    text: 'Setiap langkah kecil hari ini adalah bekal besar untuk masa depanmu. Tetap semangat, yakin dengan prosesmu, dan mari kita tumbuh bersama dalam komunitas yang saling mendukung.',
    name: 'Fajar Ramadhan',
    role: 'Koordinator Kegiatan',
  },
];

const INTERVAL = 8000;

const initials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

function Avatar({ voice, size }: { voice: Voice; size: string }) {
  return voice.avatar ? (
    <img src={voice.avatar} alt={voice.name} className={`${size} rounded-full object-cover`} />
  ) : (
    <span
      className={`${size} flex items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 font-bold text-white`}
    >
      {initials(voice.name)}
    </span>
  );
}

export function CommunityVoices() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0); // restarts the progress bar + timer on every change

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % voices.length), INTERVAL);
    return () => clearTimeout(t);
  }, [active, paused, cycle]);

  const select = (i: number) => {
    setActive(i);
    setCycle((c) => c + 1);
  };

  const current = voices[active];

  return (
    <section className="relative w-full overflow-hidden bg-transparent px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 text-center">
          <Reveal direction="zoom">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
              Sambutan
            </span>
          </Reveal>
          <Reveal direction="blur" delay={0.1}>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">Kata Sambutan</h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
              Semangat dan harapan dari para pengurus ZCTech Community.
            </p>
          </Reveal>
        </div>

        {/* gradient frame */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="rounded-[2rem] bg-gradient-to-br from-emerald-400/60 via-border to-teal-500/60 p-px shadow-2xl shadow-emerald-500/10"
        >
          <div className="relative overflow-hidden rounded-[calc(2rem-1px)] bg-background">
            {/* decorative background */}
            <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-teal-500/15 blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.04] dark:opacity-[0.07]"
              style={{
                backgroundImage:
                  'radial-gradient(currentColor 1px, transparent 1px)',
                backgroundSize: '22px 22px',
              }}
            />

            <div className="relative grid md:grid-cols-[17rem_1fr]">
              {/* people list */}
              <div className="flex gap-2 overflow-x-auto border-b border-border/60 p-4 md:flex-col md:overflow-visible md:border-b-0 md:border-r md:p-5">
                {voices.map((v, i) => {
                  const isActive = i === active;
                  return (
                    <button
                      key={v.id}
                      onClick={() => select(i)}
                      aria-label={`Sambutan ${v.name}`}
                      aria-current={isActive}
                      className="relative flex min-w-fit flex-shrink-0 items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors"
                    >
                      {isActive && (
                        <motion.span
                          layoutId="voice-active"
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className="absolute inset-0 rounded-2xl border border-emerald-500/30 bg-emerald-500/10"
                        />
                      )}
                      <span className={`relative rounded-full p-0.5 transition ${isActive ? 'ring-2 ring-emerald-500' : 'ring-1 ring-border'}`}>
                        <Avatar voice={v} size="size-10" />
                      </span>
                      <span className="relative">
                        <span className={`block text-sm font-semibold ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {v.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">{v.role}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* quote */}
              <div className="relative flex min-h-[22rem] flex-col justify-between p-7 sm:p-10">
                <Quote
                  aria-hidden
                  className="absolute right-6 top-6 h-24 w-24 rotate-180 text-emerald-500/10 sm:h-32 sm:w-32"
                  strokeWidth={1.5}
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="relative flex flex-1 flex-col justify-between"
                  >
                    <div>
                      <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-lg shadow-emerald-500/30">
                        <Quote className="h-5 w-5" />
                      </span>
                      <p className="text-lg font-medium leading-relaxed text-foreground sm:text-2xl sm:leading-relaxed">
                        {current.text}
                      </p>
                    </div>

                    <div className="mt-8 flex items-center gap-4">
                      <span className="rounded-full p-0.5 ring-2 ring-emerald-500/60">
                        <Avatar voice={current} size="size-14" />
                      </span>
                      <div>
                        <p className="text-base font-bold text-foreground">{current.name}</p>
                        <p className="text-sm text-emerald-600 dark:text-emerald-300">{current.role}</p>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* autoplay progress */}
                <div className="mt-7 h-1 w-full overflow-hidden rounded-full bg-muted">
                  <motion.div
                    key={`${active}-${cycle}-${paused}`}
                    initial={{ width: paused ? '0%' : '0%' }}
                    animate={{ width: paused ? '0%' : '100%' }}
                    transition={{ duration: paused ? 0 : INTERVAL / 1000, ease: 'linear' }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
