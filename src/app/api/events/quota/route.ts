import { NextRequest, NextResponse } from 'next/server';
import { isEventRegistrationClosed } from '@/lib/content';
import { getEventBySlug } from '@/lib/events-store';
import { getRegistrationCountByEvent } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');
  if (!slug) {
    return NextResponse.json({ error: 'Parameter slug diperlukan' }, { status: 400 });
  }

  const event = await getEventBySlug(slug);
  if (!event) {
    return NextResponse.json({ error: 'Event tidak ditemukan' }, { status: 404 });
  }

  const currentCount = await getRegistrationCountByEvent(event.slug);
  // Tanpa kuota (maxParticipants kosong) = pendaftaran tidak dibatasi jumlahnya.
  const maxParticipants = event.maxParticipants;
  const isQuotaFull = maxParticipants !== undefined && currentCount >= maxParticipants;
  const isClosed = isEventRegistrationClosed(event, currentCount);
  const remainingSlots = maxParticipants !== undefined ? Math.max(0, maxParticipants - currentCount) : undefined;

  return NextResponse.json(
    {
      slug: event.slug,
      title: event.title,
      maxParticipants,
      currentCount,
      remainingSlots,
      isQuotaFull,
      isRegistrationClosed: isClosed,
      registrationDeadline: event.registrationDeadline,
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0, must-revalidate',
      },
    }
  );
}
