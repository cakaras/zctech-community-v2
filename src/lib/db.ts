import { query, withTransaction } from './pg';

export interface EventRegistration {
  id: string; // e.g. ZCT-2026-EXP-XXXX
  eventSlug: string;
  eventTitle: string;
  fullName: string;
  email: string;
  whatsapp: string;
  institution: string;
  category: string;
  studentId?: string;
  motivation?: string;
  qrCodeDataUrl: string;
  createdAt: string;
  status: 'confirmed' | 'attended';
  checkedInAt?: string;
}

type Row = {
  id: string;
  event_slug: string;
  event_title: string;
  full_name: string;
  email: string;
  whatsapp: string;
  institution: string;
  category: string;
  student_id: string | null;
  motivation: string | null;
  qr_code_data_url: string;
  created_at: Date;
  status: string;
  checked_in_at: Date | null;
};

function toRegistration(r: Row): EventRegistration {
  const out: EventRegistration = {
    id: r.id,
    eventSlug: r.event_slug,
    eventTitle: r.event_title,
    fullName: r.full_name,
    email: r.email,
    whatsapp: r.whatsapp,
    institution: r.institution,
    category: r.category,
    qrCodeDataUrl: r.qr_code_data_url,
    createdAt: r.created_at.toISOString(),
    status: r.status === 'attended' ? 'attended' : 'confirmed',
  };
  if (r.student_id) out.studentId = r.student_id;
  if (r.motivation) out.motivation = r.motivation;
  if (r.checked_in_at) out.checkedInAt = r.checked_in_at.toISOString();
  return out;
}

// Baca semua pendaftaran (terbaru dulu)
export async function getRegistrations(): Promise<EventRegistration[]> {
  const { rows } = await query<Row>('SELECT * FROM registrations ORDER BY created_at DESC, id');
  return rows.map(toRegistration);
}

// Cari pendaftaran berdasarkan ID tiket
export async function getRegistrationById(id: string): Promise<EventRegistration | null> {
  const { rows } = await query<Row>('SELECT * FROM registrations WHERE lower(id) = lower($1)', [id]);
  return rows[0] ? toRegistration(rows[0]) : null;
}

// Cari pendaftaran berdasarkan eventSlug dan email (cek duplikasi)
export async function findRegistrationByEmail(
  eventSlug: string,
  email: string
): Promise<EventRegistration | null> {
  const { rows } = await query<Row>(
    'SELECT * FROM registrations WHERE lower(event_slug) = lower($1) AND lower(btrim(email)) = lower(btrim($2)) LIMIT 1',
    [eventSlug, email]
  );
  return rows[0] ? toRegistration(rows[0]) : null;
}

// Hitung total pendaftar terdaftar untuk suatu event
export async function getRegistrationCountByEvent(eventSlug: string): Promise<number> {
  const { rows } = await query<{ n: number }>(
    'SELECT count(*)::int AS n FROM registrations WHERE lower(event_slug) = lower($1)',
    [eventSlug]
  );
  return rows[0].n;
}

// Simpan pendaftaran baru dengan proteksi kuota yang atomik.
// Kunci advisory per event membuat dua pendaftaran bersamaan tidak bisa sama-sama lolos saat kuota tinggal satu.
export async function saveRegistration(
  registration: EventRegistration,
  maxParticipants?: number
): Promise<EventRegistration> {
  return withTransaction(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(hashtext(lower($1)))', [registration.eventSlug]);

    const existing = await c.query('SELECT 1 FROM registrations WHERE id = $1', [registration.id]);
    const isNew = existing.rowCount === 0;

    if (isNew && maxParticipants !== undefined) {
      const { rows } = await c.query<{ n: number }>(
        'SELECT count(*)::int AS n FROM registrations WHERE lower(event_slug) = lower($1)',
        [registration.eventSlug]
      );
      if (rows[0].n >= maxParticipants) throw new Error('KUOTA_PENUH');
    }

    await c.query(
      `INSERT INTO registrations (id, event_slug, event_title, full_name, email, whatsapp, institution, category,
         student_id, motivation, qr_code_data_url, created_at, status, checked_in_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       ON CONFLICT (id) DO UPDATE SET
         event_slug = EXCLUDED.event_slug, event_title = EXCLUDED.event_title, full_name = EXCLUDED.full_name,
         email = EXCLUDED.email, whatsapp = EXCLUDED.whatsapp, institution = EXCLUDED.institution,
         category = EXCLUDED.category, student_id = EXCLUDED.student_id, motivation = EXCLUDED.motivation,
         qr_code_data_url = EXCLUDED.qr_code_data_url, created_at = EXCLUDED.created_at,
         status = EXCLUDED.status, checked_in_at = EXCLUDED.checked_in_at`,
      [
        registration.id,
        registration.eventSlug,
        registration.eventTitle,
        registration.fullName,
        registration.email,
        registration.whatsapp,
        registration.institution,
        registration.category,
        registration.studentId ?? null,
        registration.motivation ?? null,
        registration.qrCodeDataUrl,
        registration.createdAt,
        registration.status,
        registration.checkedInAt ?? null,
      ]
    );
    return registration;
  });
}

// Check-in tiket saat hari-H acara. Pembaruan bersyarat membuat check-in ganda tetap aman.
export async function checkInRegistration(
  id: string
): Promise<(EventRegistration & { alreadyAttended?: boolean }) | null> {
  const updated = await query<Row>(
    `UPDATE registrations SET status = 'attended', checked_in_at = now()
     WHERE lower(id) = lower($1) AND status <> 'attended' RETURNING *`,
    [id]
  );
  if (updated.rows[0]) return { ...toRegistration(updated.rows[0]), alreadyAttended: false };

  const existing = await getRegistrationById(id);
  if (!existing) return null;
  return { ...existing, alreadyAttended: true };
}

// Reset / batalkan status check-in kembali ke 'confirmed'
export async function resetCheckInRegistration(id: string): Promise<EventRegistration | null> {
  const { rows } = await query<Row>(
    `UPDATE registrations SET status = 'confirmed', checked_in_at = NULL WHERE lower(id) = lower($1) RETURNING *`,
    [id]
  );
  // Absen dibatalkan = feedback yang menyertainya ikut dihapus, sehingga peserta bisa mengisi ulang.
  if (rows[0]) await query('DELETE FROM event_feedback WHERE registration_id = $1', [rows[0].id]);
  return rows[0] ? toRegistration(rows[0]) : null;
}

// Hapus data pendaftaran peserta berdasarkan ID tiket
export async function deleteRegistration(id: string): Promise<boolean> {
  const res = await query('DELETE FROM registrations WHERE lower(id) = lower($1)', [id]);
  return (res.rowCount ?? 0) > 0;
}

/* ---------- Feedback + absen kegiatan online ---------- */

export interface EventFeedback {
  id: number;
  registrationId: string;
  fullName: string;
  email: string;
  institution: string;
  rating: number;
  liked: string;
  suggestion: string;
  createdAt: string;
}

export type SubmitFeedbackResult =
  | { ok: true; fullName: string }
  | { ok: false; reason: 'not_registered' | 'already_submitted' };

/** Simpan feedback dan catat hadir dalam satu pernyataan atomik: satu pendaftar hanya bisa mengisi sekali. */
export async function submitFeedback(input: {
  eventSlug: string; email: string; rating: number; liked: string; suggestion: string;
}): Promise<SubmitFeedbackResult> {
  const reg = await query<{ id: string; full_name: string }>(
    'SELECT id, full_name FROM registrations WHERE lower(event_slug) = lower($1) AND lower(email) = lower($2) ORDER BY created_at LIMIT 1',
    [input.eventSlug, input.email.trim()]
  );
  const r = reg.rows[0];
  if (!r) return { ok: false, reason: 'not_registered' };

  const done = await query(
    `WITH ins AS (
       INSERT INTO event_feedback (event_slug, registration_id, rating, liked, suggestion)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (registration_id) DO NOTHING
       RETURNING registration_id
     )
     UPDATE registrations SET status = 'attended', checked_in_at = COALESCE(checked_in_at, now())
     WHERE id IN (SELECT registration_id FROM ins)`,
    [input.eventSlug, r.id, input.rating, input.liked, input.suggestion]
  );
  if ((done.rowCount ?? 0) === 0) return { ok: false, reason: 'already_submitted' };
  return { ok: true, fullName: r.full_name };
}

export async function getFeedbackByEvent(eventSlug: string): Promise<EventFeedback[]> {
  const { rows } = await query<{
    id: string; registration_id: string; full_name: string; email: string; institution: string;
    rating: number; liked: string; suggestion: string; created_at: Date;
  }>(
    `SELECT f.id, f.registration_id, r.full_name, r.email, r.institution, f.rating, f.liked, f.suggestion, f.created_at
     FROM event_feedback f JOIN registrations r ON r.id = f.registration_id
     WHERE lower(f.event_slug) = lower($1) ORDER BY f.created_at DESC`,
    [eventSlug]
  );
  return rows.map((r) => ({
    id: Number(r.id), registrationId: r.registration_id, fullName: r.full_name, email: r.email,
    institution: r.institution, rating: r.rating, liked: r.liked, suggestion: r.suggestion,
    createdAt: r.created_at.toISOString(),
  }));
}
