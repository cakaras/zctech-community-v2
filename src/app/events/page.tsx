import type { Metadata } from 'next';
import { EventsList } from './events-list';
import { EventCountdown } from '@/components/sections/event-countdown';
import { JsonLd } from '@/components/shared/json-ld';
import { Reveal } from '@/components/ui/reveal';
import { PageBackdrop } from '@/components/ui/page-backdrop';
import { siteConfig, isEventRegistrationClosed } from '@/lib/content';
import { getEvents } from '@/lib/events-store';
import { getRegistrationCountByEvent } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Kegiatan',
  description: `Kegiatan komunitas ZCTech yang fokus pada hands-on cybersecurity.`,    
  openGraph: { images: ['/kegiatan/img-01.jpg'] },
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function EventsPage() {
  const events = await getEvents();
  const enrichedEvents = await Promise.all(
    events.map(async (event) => {
      const count = await getRegistrationCountByEvent(event.slug);
      const isClosed = isEventRegistrationClosed(event, count);
      return {
        ...event,
        currentParticipants: count,
        isRegistrationClosed: isClosed,
      };
    })
  );

  return (
    <PageBackdrop variant="events">
      <JsonLd
        schema={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Kegiatan ZCTech',
          url: `${siteConfig.url}/events`,
          description: 'Kegiatan komunitas ZCTech Community',
        }}
      />

      <section className="w-full px-4 pb-8 pt-32 text-center sm:px-6 lg:px-8">
        <Reveal direction="zoom"><span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">Jadwal Kegiatan</span></Reveal>
        <Reveal direction="blur" delay={0.1}>
          <h1 className="mx-auto mt-3 max-w-3xl text-4xl font-extrabold text-foreground sm:text-5xl">
            Kegiatan Komunitas
          </h1>
        </Reveal>
        <Reveal delay={0.2}>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Kegiatan hands-on untuk belajar cybersecurity bersama anggota ZCTech.
          </p>
        </Reveal>
      </section>

      <EventCountdown events={events} />

      <EventsList events={enrichedEvents} />
    </PageBackdrop>
  );
}
