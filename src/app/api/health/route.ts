import { NextResponse } from 'next/server';
import { query } from '@/lib/pg';

export const dynamic = 'force-dynamic';

// Dipakai healthcheck Docker. Tidak membocorkan detail error.
export async function GET() {
  try {
    // jangan menunggu lama: healthcheck harus cepat menyatakan database tidak siap
    await Promise.race([
      query('SELECT 1'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
    ]);
    return NextResponse.json({ status: 'ok' });
  } catch {
    return NextResponse.json({ status: 'database unavailable' }, { status: 503 });
  }
}
