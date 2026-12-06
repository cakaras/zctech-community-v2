import { NextRequest, NextResponse } from 'next/server';
import { getRegistrationById, checkInRegistration } from '@/lib/db';
import { getEventBySlug } from '@/lib/events-store';
import { isValidCommitteePin } from '@/lib/committee';

function isAuthorized(request: NextRequest, bodyPin?: string): boolean {
  const pinHeader = request.headers.get('x-admin-pin');
  const { searchParams } = new URL(request.url);
  const pinQuery = searchParams.get('pin');
  const pin = pinHeader || pinQuery || bodyPin;

  return isValidCommitteePin(pin);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const ticketId = searchParams.get('ticket');

  if (!ticketId) {
    return NextResponse.json({ error: 'Kode tiket diperlukan.' }, { status: 400 });
  }

  const registration = await getRegistrationById(ticketId);
  if (!registration) {
    return NextResponse.json({ error: 'Tiket tidak ditemukan atau tidak valid.' }, { status: 404 });
  }

  // Rincian kegiatan untuk ditampilkan di halaman tiket (data publik; tanpa link meeting)
  const ev = await getEventBySlug(registration.eventSlug);
  const event = ev
    ? { title: ev.title, eventDate: ev.eventDate, endDate: ev.endDate, location: ev.location, mode: ev.mode }
    : null;

  return NextResponse.json({ success: true, registration, event });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ticketId, pin } = body;

    // Validasi keamanan: hanya panitia dengan PIN sah yang boleh memproses check-in
    if (!isAuthorized(request, pin)) {
      return NextResponse.json(
        { error: 'Akses ditolak. Konfirmasi kehadiran hanya dapat dilakukan oleh panitia dengan PIN resmi.' },
        { status: 401 }
      );
    }

    if (!ticketId) {
      return NextResponse.json({ error: 'Kode tiket diperlukan.' }, { status: 400 });
    }

    const updated = await checkInRegistration(ticketId);
    if (!updated) {
      return NextResponse.json({ error: 'Tiket tidak ditemukan.' }, { status: 404 });
    }

    const isDuplicate = Boolean(updated.alreadyAttended);

    return NextResponse.json({
      success: true,
      alreadyCheckedIn: isDuplicate,
      message: isDuplicate
        ? `Tiket SUDAH PERNAH digunakan oleh ${updated.fullName}`
        : `Peserta ${updated.fullName} berhasil di-check in!`,
      registration: updated,
    });
  } catch (error) {
    console.error('Check-in error:', error);
    return NextResponse.json({ error: 'Gagal melakukan check-in.' }, { status: 500 });
  }
}
