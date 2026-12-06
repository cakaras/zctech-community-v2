import { notFound } from 'next/navigation';
import { getEventBySlug } from '@/lib/events-store';
import { EventForm } from '@/components/admin/event-form';

export const dynamic = 'force-dynamic';

export default async function EditEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(decodeURIComponent(slug), { includePrivate: true });
  if (!event) notFound();
  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-2xl font-bold text-foreground">Edit kegiatan</h1>
      <EventForm event={event} />
    </div>
  );
}
