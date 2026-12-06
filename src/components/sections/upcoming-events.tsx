'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Calendar, MapPin, Users } from 'lucide-react';
import { getEventEffectiveStatus, isEventRegistrationClosed } from '@/lib/content';
import type { Event } from '@/lib/types';
import { formatEventDateWITA } from '@/lib/date';
import { Reveal } from '@/components/ui/reveal';

type Quota = { isQuotaFull: boolean; isRegistrationClosed: boolean; remainingSlots: number };

// day + short month for the date badge (WITA, same timezone used across the site)
function dateParts(iso: string) {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat('id-ID', { day: '2-digit', timeZone: 'Asia/Makassar' }).format(d);
  const month = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'Asia/Makassar' }).format(d);
  const year = new Intl.DateTimeFormat('id-ID', { year: 'numeric', timeZone: 'Asia/Makassar' }).format(d);
  return { day, month: month.replace('.', ''), year };
}

export function UpcomingEvents({ events }: { events: Event[] }) {
  const [quotas, setQuotas] = useState<Record<string, Quota>>({});

  useEffect(() => {
    events.forEach((e) => {
      if (e.maxParticipants) {
        fetch(`/api/events/quota?slug=${e.slug}`)
          .then((res) => res.json())
          .then((data) => {
            if (data && !data.error) {
              setQuotas((prev) => ({ ...prev, [e.slug]: data }));
            }
          })
          .catch(() => {});
      }
    });
  }, [events]);

  const sortedEvents = [...events].sort(
    (a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
  );

  if (sortedEvents.length === 0) return null;

  const single = sortedEvents.length === 1;

  return (
    <section className="relative w-full overflow-hidden bg-muted px-4 py-24 sm:px-6 lg:px-8">
      {/* soft decorative glow */}
      <div className="pointer-events-none absolute top-16 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl">
        <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Reveal direction="zoom"><span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Kegiatan Komunitas
            </span></Reveal>
            <Reveal direction="blur" delay={0.1}><h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">Agenda Terkini</h2></Reveal>
            <Reveal delay={0.2}><p className="mt-2 max-w-md text-sm text-muted-foreground">
              Ikuti kegiatan terbaru ZCTech dan jadi bagian dari komunitasnya.
            </p></Reveal>
          </div>
          <Reveal direction="right" delay={0.3}>
          <Link
            href="/events"
            className="group inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-300"
          >
            Lihat semua kegiatan
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          </Reveal>
        </div>

        <div
          className={
            single
              ? 'grid grid-cols-1'
              : 'flex snap-x gap-6 overflow-x-auto pb-4 sm:grid sm:grid-cols-2 sm:overflow-visible'
          }
        >
          {sortedEvents.map((event, index) => {
            const effectiveStatus = getEventEffectiveStatus(event);
            const isCompleted = effectiveStatus === 'completed';
            const q = quotas[event.slug];
            const isClosed = q ? q.isRegistrationClosed : isEventRegistrationClosed(event);
            const isQuotaFull = q ? q.isQuotaFull : false;
            const { day, month, year } = dateParts(event.eventDate);

            const filled =
              event.maxParticipants && q?.remainingSlots !== undefined
                ? Math.min(100, Math.max(0, ((event.maxParticipants - q.remainingSlots) / event.maxParticipants) * 100))
                : null;

            const statusLabel =
              effectiveStatus === 'upcoming'
                ? isClosed
                  ? isQuotaFull
                    ? 'Kuota Penuh'
                    : 'Pendaftaran Ditutup'
                  : 'Pendaftaran Dibuka'
                : effectiveStatus === 'ongoing'
                ? 'Sedang Berlangsung'
                : 'Selesai';

            const statusColor =
              effectiveStatus === 'upcoming'
                ? isClosed
                  ? 'bg-rose-500'
                  : 'bg-emerald-500'
                : effectiveStatus === 'ongoing'
                ? 'bg-amber-500'
                : 'bg-zinc-500';

            const ctaClass =
              'inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 hover:shadow-emerald-500/40';

            return (
              <motion.article
                key={event.slug}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: index * 0.12, ease: [0.22, 1, 0.36, 1] }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -6 }}
                className={`group relative flex overflow-hidden rounded-3xl border bg-background transition-colors duration-300 ${
                  isCompleted
                    ? 'border-border/60'
                    : 'border-border hover:border-emerald-500/40 hover:shadow-2xl hover:shadow-emerald-500/10'
                } ${single ? 'flex-col md:flex-row' : 'w-[85vw] flex-shrink-0 snap-start flex-col sm:w-auto'}`}
              >
                {/* image */}
                <div
                  className={`relative overflow-hidden ${
                    single ? 'h-64 md:h-auto md:w-1/2' : 'h-60 w-full'
                  }`}
                >
                  <img
                    src={event.coverImage}
                    alt={event.title}
                    className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 ${
                      isCompleted ? 'grayscale-[60%] brightness-90 group-hover:grayscale-0' : ''
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                  {/* date badge */}
                  <div className="absolute left-4 top-4 flex w-14 flex-col items-center rounded-2xl bg-white/95 py-2 text-center shadow-lg backdrop-blur dark:bg-zinc-900/90">
                    <span className="text-xl font-extrabold leading-none text-foreground">{day}</span>
                    <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {month}
                    </span>
                    <span className="text-[9px] font-medium text-muted-foreground">{year}</span>
                  </div>

                  {/* status */}
                  <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
                    <span className="relative flex h-2 w-2">
                      {effectiveStatus !== 'completed' && (
                        <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${statusColor}`} />
                      )}
                      <span className={`relative inline-flex h-2 w-2 rounded-full ${statusColor}`} />
                    </span>
                    {statusLabel}
                  </span>
                </div>

                {/* content */}
                <div className={`flex flex-1 flex-col p-6 ${single ? 'md:p-8' : ''}`}>
                  <Reveal delay={0.35}>
                  <h3
                    className={`text-xl font-bold leading-snug transition-colors sm:text-2xl ${
                      isCompleted
                        ? 'text-muted-foreground group-hover:text-foreground'
                        : 'text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-300'
                    }`}
                  >
                    {event.title}
                  </h3>
                  </Reveal>
                  <Reveal delay={0.45}>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{event.description}</p>
                  </Reveal>

                  <Reveal delay={0.55} direction="left">
                  <div className="mt-5 grid gap-2.5 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
                        <Calendar className="h-4 w-4 text-emerald-500" />
                      </span>
                      {formatEventDateWITA(event.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
                        <MapPin className="h-4 w-4 text-emerald-500" />
                      </span>
                      {event.location}
                    </span>
                  </div>
                  </Reveal>

                  {event.maxParticipants && (
                    <div className="mt-5">
                      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-teal-500" />
                          Kuota {event.maxParticipants} orang
                        </span>
                        {q?.remainingSlots !== undefined && (
                          <span className="font-semibold text-foreground">{q.remainingSlots} sisa</span>
                        )}
                      </div>
                      {filled !== null && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${filled}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 1.2, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                            className={`h-full rounded-full ${filled >= 90 ? 'bg-rose-500' : 'bg-gradient-to-r from-emerald-400 to-teal-500'}`}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <Reveal delay={0.7} direction="zoom" className="mt-auto">
                  <div className="flex items-center justify-between gap-3 pt-6">
                    <Link
                      href={`/events/${event.slug}`}
                      className="group/link inline-flex items-center gap-1 text-sm font-semibold text-foreground transition-colors hover:text-emerald-600 dark:hover:text-emerald-300"
                    >
                      Lihat detail
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
                    </Link>

                    {event.regLink && !isCompleted && (
                      isClosed ? (
                        <Link
                          href={event.regLink}
                          className="rounded-full border border-border bg-muted px-4 py-2 text-xs font-bold text-muted-foreground transition hover:bg-muted/70"
                        >
                          {isQuotaFull ? 'Kuota Penuh' : 'Ditutup (Cek Tiket)'}
                        </Link>
                      ) : event.regLink.startsWith('http') ? (
                        <a href={event.regLink} target="_blank" rel="noopener noreferrer" className={ctaClass}>
                          Daftar Gratis <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <Link href={event.regLink} className={ctaClass}>
                          Daftar Gratis <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )
                    )}
                  </div>
                  </Reveal>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
