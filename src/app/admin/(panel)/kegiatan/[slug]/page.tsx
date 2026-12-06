import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getRegistrations, getFeedbackByEvent } from '@/lib/db';
import { getEventBySlug, getFeedbackToken } from '@/lib/events-store';
import { DeleteEventButton } from '@/components/admin/delete-event-button';
import { formatEventFullDateWITA } from '@/lib/date';
import { EventAttendance, type Participant } from '@/components/admin/event-attendance';
import { FeedbackPanel } from '@/components/admin/feedback-panel';

export const dynamic = 'force-dynamic';

export default async function AdminKegiatanDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(decodeURIComponent(slug));
  if (!event) notFound();

  const regs = (await getRegistrations()).filter((r) => r.eventSlug.toLowerCase() === event.slug.toLowerCase());
  // qrCodeDataUrl besar dan tidak dipakai di klien (QR dimuat dari /api/events/qrcode)
  const participants: Participant[] = regs.map((r) => {
    const copy: Partial<typeof r> = { ...r };
    delete copy.qrCodeDataUrl;
    return copy as Participant;
  });

  const online = event.mode === 'online';
  const token = online ? await getFeedbackToken(event.slug) : null;
  const feedback = online ? await getFeedbackByEvent(event.slug) : [];

  return (
    <div className="max-w-6xl">
      <Link href="/admin/kegiatan" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Semua kegiatan
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{event.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatEventFullDateWITA(event.eventDate)} · {event.location}
            <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${online ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400' : 'bg-border text-muted-foreground'}`}>{online ? 'Online' : 'Offline'}</span>
          </p>
        </div>
        <div className="flex items-start gap-2">
          <Link href={`/events/${encodeURIComponent(event.slug)}`} target="_blank" className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground">
            Lihat di situs
          </Link>
          <Link href={`/admin/kegiatan/${encodeURIComponent(event.slug)}/edit`} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500">
            Edit
          </Link>
          <DeleteEventButton id={event.id} title={event.title} />
        </div>
      </div>
      {online && token && (
        <FeedbackPanel
          eventSlug={event.slug}
          eventTitle={event.title}
          token={token}
          timing={{ eventDate: event.eventDate, endDate: event.endDate, attendanceCloseAfterEndMin: event.attendanceCloseAfterEndMin }}
          feedback={feedback}
        />
      )}
      <EventAttendance eventSlug={event.slug} eventTitle={event.title} quota={event.maxParticipants} participants={participants} online={online} />
    </div>
  );
}
