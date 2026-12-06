import type { EventRegistration } from './db';
import type { Event } from './types';
import { TIMEZONE_WITA } from './date';

export interface EventSummary {
  event: Event;
  registered: number;
  attended: number;
  /** persen kehadiran dari pendaftar (0–100) */
  rate: number;
  /** perubahan pendaftar dibanding kegiatan sebelumnya (urut waktu); null bila tidak ada pembanding */
  delta: number | null;
}

/** Perubahan persen cur terhadap prev. null = tidak bisa dibandingkan (prev 0). */
export function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return cur === 0 ? 0 : null;
  return Math.round(((cur - prev) / prev) * 100);
}

/** Ringkasan per kegiatan, diurutkan dari yang paling lama ke terbaru. */
export function summarizeEvents(events: Event[], regs: EventRegistration[]): EventSummary[] {
  const bySlug = new Map<string, { registered: number; attended: number }>();
  for (const r of regs) {
    const key = r.eventSlug.toLowerCase();
    const cur = bySlug.get(key) ?? { registered: 0, attended: 0 };
    cur.registered += 1;
    if (r.status === 'attended') cur.attended += 1;
    bySlug.set(key, cur);
  }
  const sorted = [...events].sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
  return sorted.map((event, i) => {
    const c = bySlug.get(event.slug.toLowerCase()) ?? { registered: 0, attended: 0 };
    const prev = i > 0 ? bySlug.get(sorted[i - 1].slug.toLowerCase())?.registered ?? 0 : null;
    return {
      event,
      ...c,
      rate: c.registered ? Math.round((c.attended / c.registered) * 100) : 0,
      delta: prev === null ? null : pctChange(c.registered, prev),
    };
  });
}

const monthKey = (d: Date) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE_WITA, year: 'numeric', month: '2-digit' }).formatToParts(d);
  return `${p.find((x) => x.type === 'year')!.value}-${p.find((x) => x.type === 'month')!.value}`;
};

/** Jumlah pendaftar per bulan untuk `months` bulan terakhir (termasuk bulan ini). */
export function registrationsByMonth(regs: EventRegistration[], months = 6): { label: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const r of regs) {
    const d = new Date(r.createdAt);
    if (isNaN(d.getTime())) continue;
    const k = monthKey(d);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const [y, m] = monthKey(new Date()).split('-').map(Number);
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (months - 1 - i), 15));
    return {
      label: new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', month: 'short', year: '2-digit' }).format(d),
      value: counts.get(monthKey(d)) ?? 0,
    };
  });
}
