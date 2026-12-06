'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { siteConfig, getEventEffectiveStatus, isEventRegistrationClosed } from '@/lib/content';
import type { Event } from '@/lib/types';
import { formatEventWithTimeWITA } from '@/lib/date';
import { Reveal } from '@/components/ui/reveal';

function getNearestUpcoming(events: Event[]) {
  return events
    .filter((e) => getEventEffectiveStatus(e) !== 'completed')
    .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())[0];
}

function useCountdown(target: string) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const targetTime = new Date(target).getTime();

    const tick = () => {
      const diff = targetTime - new Date().getTime();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ days, hours, minutes, seconds });
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  return timeLeft;
}

export function EventCountdown({ events }: { events: Event[] }) {
  const event = getNearestUpcoming(events);
  const { days, hours, minutes, seconds } = useCountdown(event?.eventDate ?? '');
  const [quotaData, setQuotaData] = useState<{
    isQuotaFull: boolean;
    isRegistrationClosed: boolean;
    remainingSlots?: number;
    maxParticipants?: number;
  } | null>(null);

  useEffect(() => {
    if (!event) return;
    fetch(`/api/events/quota?slug=${event.slug}`)
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.error) setQuotaData(data);
      })
      .catch(() => {});
  }, [event]);

  if (!event) return null;

  const isClosed = quotaData?.isRegistrationClosed ?? isEventRegistrationClosed(event);
  const isQuotaFull = quotaData?.isQuotaFull ?? false;
  const formatDate = (iso: string) => formatEventWithTimeWITA(iso);

  return (
    <section className="w-full px-4 py-24 sm:px-6 lg:px-8">
      <Reveal direction="zoom" duration={0.9} className="mx-auto max-w-4xl rounded-3xl border border-border bg-gradient-to-br from-emerald-500/10 to-background p-8 sm:p-12 dark:from-emerald-950/30">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
          <Calendar className="h-3.5 w-3.5" />
          Event Terdekat
        </div>

        <Reveal direction="blur" delay={0.15}><h2 className="text-2xl font-bold text-foreground sm:text-4xl">{event.title}</h2></Reveal>

        <Reveal delay={0.3}>
        <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>{formatDate(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>{event.location}</span>
          </div>
          {event.maxParticipants && (
            <div className="flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-0.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
              <span>👥 Kuota: {event.maxParticipants} Peserta {quotaData?.remainingSlots !== undefined ? `(${quotaData.remainingSlots} slot tersisa)` : ''}</span>
            </div>
          )}
        </div>
        </Reveal>

        <div className="mt-8 grid grid-cols-4 gap-3 sm:gap-6">
          {[
            { value: days, label: 'Hari' },
            { value: hours, label: 'Jam' },
            { value: minutes, label: 'Menit' },
            { value: seconds, label: 'Detik' },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 30, scale: 0.8 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center rounded-2xl border border-border bg-muted p-3 sm:p-5"
            >
              <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-300 sm:text-4xl">
                {String(item.value).padStart(2, '0')}
              </span>
              <span className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground sm:text-xs">
                {item.label}
              </span>
            </motion.div>
          ))}
        </div>

        <Reveal delay={0.8} direction="zoom">
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {isClosed ? (
            <Link
              href={event.regLink || `/events/${event.slug}`}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-muted border border-border/80 px-6 py-3 text-sm font-bold text-muted-foreground transition hover:bg-muted/60"
            >
              {isQuotaFull ? '🔒 Kuota Penuh (Cek E-Tiket)' : '🔒 Pendaftaran Ditutup (Cek E-Tiket)'}
            </Link>
          ) : (
            <a
              href={event.regLink || siteConfig.discordInvite}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-bold text-black transition hover:bg-emerald-300"
            >
              Daftar / Gabung
            </a>
          )}
          <Link
            href={`/events/${event.slug}`}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-muted px-6 py-3 text-sm font-semibold text-foreground transition hover:bg-secondary"
          >
            Detail Kegiatan
          </Link>
        </div>
        </Reveal>
      </Reveal>
    </section>
  );
}
