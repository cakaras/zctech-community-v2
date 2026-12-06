import type { Event } from './types';

// Aturan absensi kegiatan online (QR feedback + absen). Murni (tanpa database) agar bisa dipakai di server dan klien.
//   QR aktif   : sejak jam mulai kegiatan
//   QR ditutup : jam selesai + attendanceCloseAfterEndMin (default 240 menit)

const MIN = 60_000;
export const DEFAULT_CLOSE_AFTER_END_MIN = 240;
const DEFAULT_DURATION_MS = 3 * 60 * MIN; // sama dengan getEventEffectiveStatus bila tanpa jam selesai

export function eventEndMs(e: Pick<Event, 'eventDate' | 'endDate'>): number {
  const start = new Date(e.eventDate).getTime();
  return e.endDate ? new Date(e.endDate).getTime() : start + DEFAULT_DURATION_MS;
}

export function attendanceWindow(e: Pick<Event, 'eventDate' | 'endDate' | 'attendanceCloseAfterEndMin'>) {
  const opensAt = new Date(e.eventDate).getTime();
  const closesAt = eventEndMs(e) + (e.attendanceCloseAfterEndMin ?? DEFAULT_CLOSE_AFTER_END_MIN) * MIN;
  return { opensAt, closesAt };
}

export type AttendanceState = 'not_open' | 'open' | 'closed';

export function attendanceState(e: Parameters<typeof attendanceWindow>[0], now = Date.now()): AttendanceState {
  const { opensAt, closesAt } = attendanceWindow(e);
  if (now < opensAt) return 'not_open';
  if (now >= closesAt) return 'closed';
  return 'open';
}
