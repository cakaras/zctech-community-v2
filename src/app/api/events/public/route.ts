import { NextResponse } from 'next/server';
import { getEvents } from '@/lib/events-store';

export const dynamic = 'force-dynamic';

// Daftar kegiatan untuk komponen klien (mis. popup). Hanya berisi data yang memang tampil di situs.
export async function GET() {
  try {
    return NextResponse.json({ events: await getEvents() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[events/public]', err);
    return NextResponse.json({ events: [] }, { status: 500 });
  }
}
