import { createHash, timingSafeEqual } from 'crypto';

/**
 * PIN panitia untuk daftar hadir / scan tiket.
 * Diatur lewat env COMMITTEE_PINS (pisahkan dengan koma). Kalau kosong, semua PIN ditolak.
 */
function digest(s: string) {
  return createHash('sha256').update(s).digest();
}

export function isValidCommitteePin(pin: string | null | undefined): boolean {
  if (!pin) return false;
  const configured = (process.env.COMMITTEE_PINS ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (configured.length === 0) return false;
  const given = digest(pin.trim());
  // bandingkan semua (tanpa berhenti di yang pertama cocok) agar waktu respons tetap
  let ok = false;
  for (const p of configured) ok = timingSafeEqual(given, digest(p)) || ok;
  return ok;
}
