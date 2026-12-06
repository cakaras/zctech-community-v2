'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Users } from 'lucide-react';
import { getEventEffectiveStatus, isEventRegistrationClosed } from '@/lib/content';
import { formatEventWithTimeWITA } from '@/lib/date';
import type { Event } from '@/lib/types';
import { Reveal } from '@/components/ui/reveal';

export function EventsList({ events }: { events: Event[] }) {
  if (events.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-muted-foreground">Belum ada kegiatan yang dijadwalkan.</p>
      </div>
    );
  }

  const formatDate = (iso: string) => formatEventWithTimeWITA(iso);

  return (
    <section className="w-full px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="grid gap-6 sm:grid-cols-2">
          {events.map((event, index) => {
            const effectiveStatus = getEventEffectiveStatus(event);
            const isCompleted = effectiveStatus === 'completed';
            const isClosed = isEventRegistrationClosed(event);
            const isQuotaFull =
              event.maxParticipants !== undefined &&
              event.currentParticipants !== undefined &&
              event.currentParticipants >= event.maxParticipants;

            return (
              <motion.div
                key={event.slug}
                initial={{ opacity: 0, y: 60, scale: 0.92, filter: 'blur(10px)' }}
                whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.8, delay: (index % 2) * 0.12, ease: [0.22, 1, 0.36, 1] }}
                className={`group overflow-hidden rounded-2xl border transition-all ${
                  isCompleted
                    ? 'border-border/60 bg-card/60 opacity-80 filter grayscale hover:grayscale-0 hover:opacity-100'
                    : 'border-border bg-background hover:border-emerald-500/30'
                }`}
              >
                <div className="relative h-48 w-full overflow-hidden bg-muted">
                  <img
                    src={event.coverImage}
                    alt={event.title}
                    className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                      isCompleted ? 'contrast-90 brightness-90' : ''
                    }`}
                  />
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-md shadow-sm ${
                      effectiveStatus === 'upcoming'
                        ? isClosed
                          ? 'bg-rose-500/90 text-white font-bold'
                          : 'bg-emerald-500/90 text-white font-bold'
                        : effectiveStatus === 'ongoing'
                        ? 'bg-amber-500/90 text-white font-bold animate-pulse'
                        : 'bg-zinc-800/80 text-zinc-300'
                    }`}
                  >
                    {effectiveStatus === 'upcoming'
                      ? isClosed
                        ? isQuotaFull
                          ? 'Kuota Penuh'
                          : 'Pendaftaran Ditutup'
                        : 'Upcoming'
                      : effectiveStatus === 'ongoing'
                      ? 'Sedang Berlangsung'
                      : 'Selesai'}
                  </span>
                </div>
                <div className="p-5 sm:p-6">
                  <Reveal delay={0.3}>
                  <h3 className={`text-lg font-bold transition ${
                    isCompleted
                      ? 'text-muted-foreground group-hover:text-foreground'
                      : 'text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-300'
                  }`}>
                    {event.title}
                  </h3>
                  </Reveal>
                  <Reveal delay={0.4}>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground leading-relaxed">{event.description}</p>
                  </Reveal>
                  <Reveal delay={0.5} direction="left">
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 font-medium">
                      <Calendar className="h-3.5 w-3.5 text-emerald-500" />
                      {formatDate(event.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                      {event.location}
                    </span>
                    {event.maxParticipants && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20 px-2 py-1 font-semibold">
                        <Users className="h-3.5 w-3.5 text-teal-500" />
                        Kuota: {event.maxParticipants} Peserta {event.currentParticipants !== undefined ? `(${Math.max(0, event.maxParticipants - event.currentParticipants)} sisa)` : ''}
                      </span>
                    )}
                  </div>
                  </Reveal>
                  <Reveal delay={0.6} direction="zoom">
                  <div className="mt-5 flex items-center justify-between pt-3 border-t border-border/50">
                    <Link
                      href={`/events/${event.slug}`}
                      className={`text-sm font-semibold transition ${
                        isCompleted
                          ? 'text-muted-foreground hover:text-foreground'
                          : 'text-emerald-600 hover:text-emerald-500 dark:text-emerald-300 dark:hover:text-emerald-200'
                      }`}
                    >
                      Lihat detail →
                    </Link>
                    {event.regLink && !isCompleted && (
                      isClosed ? (
                        <Link
                          href={event.regLink}
                          className="rounded-lg bg-muted text-muted-foreground px-3 py-1.5 text-xs font-bold border border-border transition hover:bg-muted/80"
                        >
                          {isQuotaFull ? 'Kuota Penuh' : 'Ditutup (Cek Tiket)'}
                        </Link>
                      ) : (
                        <Link
                          href={event.regLink}
                          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600"
                        >
                          Daftar
                        </Link>
                      )
                    )}
                  </div>
                  </Reveal>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
