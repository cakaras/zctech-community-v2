import { query } from './pg';
import { getEventEffectiveStatus } from './content';
import type { Event } from './types';

type Row = {
  id: string; slug: string; title: string; description: string; content: string; cover_image: string;
  event_date: Date; end_date: Date | null; location: string; type: Event['type']; reg_link: string | null;
  is_registration_closed: boolean; registration_deadline: Date | null; registration_closed_message: string | null;
  max_participants: number | null; speaker: string | null; price: string | null; topics: string[]; benefits: string[];
  mode: string; meeting_link: string | null; attendance_close_after_end_min: number;
};

/** `priv` = sertakan data privat (link meeting). Jangan pernah true untuk halaman/API publik. */
function toEvent(r: Row, priv = false): Event {
  const event: Event = {
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description,
    content: r.content,
    coverImage: r.cover_image,
    eventDate: r.event_date.toISOString(),
    location: r.location,
    type: r.type,
    status: 'upcoming',
    // Tanpa tautan khusus, pendaftaran dilakukan lewat website ini.
    regLink: r.reg_link || `/events/${r.slug}/register`,
    isRegistrationClosed: r.is_registration_closed,
    topics: r.topics,
    benefits: r.benefits,
    mode: r.mode === 'online' ? 'online' : 'offline',
    attendanceCloseAfterEndMin: r.attendance_close_after_end_min,
  };
  if (priv && r.meeting_link) event.meetingLink = r.meeting_link;
  if (r.end_date) event.endDate = r.end_date.toISOString();
  if (r.registration_deadline) event.registrationDeadline = r.registration_deadline.toISOString();
  if (r.registration_closed_message) event.registrationClosedMessage = r.registration_closed_message;
  if (r.max_participants !== null) event.maxParticipants = r.max_participants;
  if (r.speaker) event.speaker = r.speaker;
  if (r.price) event.price = r.price;
  event.status = getEventEffectiveStatus(event); // status selalu dihitung dari tanggal
  return event;
}

/** Semua kegiatan, yang terbaru di atas. */
export async function getEvents(opts: { includePrivate?: boolean } = {}): Promise<Event[]> {
  const { rows } = await query<Row>('SELECT * FROM events ORDER BY event_date DESC, id');
  return rows.map((r) => toEvent(r, opts.includePrivate));
}

export async function getEventBySlug(slug: string, opts: { includePrivate?: boolean } = {}): Promise<Event | null> {
  const { rows } = await query<Row>('SELECT * FROM events WHERE slug = $1', [slug]);
  return rows[0] ? toEvent(rows[0], opts.includePrivate) : null;
}

export async function getEventById(id: string, opts: { includePrivate?: boolean } = {}): Promise<Event | null> {
  const { rows } = await query<Row>('SELECT * FROM events WHERE id = $1', [id]);
  return rows[0] ? toEvent(rows[0], opts.includePrivate) : null;
}

/** regLink hanya disimpan bila tautan eksternal; tautan internal dibentuk otomatis dari slug. */
export async function saveEvent(e: Event, externalRegLink: string | null): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await query(
      `INSERT INTO events (id, slug, title, description, content, cover_image, event_date, end_date, location, type,
         reg_link, is_registration_closed, registration_deadline, registration_closed_message, max_participants,
         speaker, price, topics, benefits, mode, meeting_link, attendance_close_after_end_min, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22, now())
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title, description = EXCLUDED.description, content = EXCLUDED.content,
         cover_image = EXCLUDED.cover_image, event_date = EXCLUDED.event_date, end_date = EXCLUDED.end_date,
         location = EXCLUDED.location, type = EXCLUDED.type, reg_link = EXCLUDED.reg_link,
         is_registration_closed = EXCLUDED.is_registration_closed, registration_deadline = EXCLUDED.registration_deadline,
         registration_closed_message = EXCLUDED.registration_closed_message, max_participants = EXCLUDED.max_participants,
         speaker = EXCLUDED.speaker, price = EXCLUDED.price, topics = EXCLUDED.topics, benefits = EXCLUDED.benefits,
         mode = EXCLUDED.mode, meeting_link = EXCLUDED.meeting_link,
         attendance_close_after_end_min = EXCLUDED.attendance_close_after_end_min,
         updated_at = now()`,
      [e.id, e.slug, e.title, e.description, e.content, e.coverImage, e.eventDate, e.endDate ?? null, e.location, e.type,
       externalRegLink, e.isRegistrationClosed ?? false, e.registrationDeadline ?? null, e.registrationClosedMessage ?? null,
       e.maxParticipants ?? null, e.speaker ?? null, e.price ?? null, e.topics ?? [], e.benefits ?? [],
       e.mode ?? 'offline', e.meetingLink ?? null, e.attendanceCloseAfterEndMin ?? 240]
    );
    return { ok: true };
  } catch (err) {
    if ((err as { code?: string }).code === '23505') return { ok: false, error: 'Slug sudah dipakai kegiatan lain.' };
    throw err;
  }
}

export async function deleteEvent(id: string): Promise<void> {
  await query('DELETE FROM events WHERE id = $1', [id]);
}

/* ---------- QR feedback + absen (kegiatan online) ---------- */

const TOKEN_RE = /^[0-9a-f]{32}$/;

export async function getEventByFeedbackToken(token: string): Promise<Event | null> {
  if (!TOKEN_RE.test(token)) return null;
  const { rows } = await query<Row>('SELECT * FROM events WHERE feedback_token = $1', [token]);
  return rows[0] ? toEvent(rows[0]) : null;
}

/** Hanya untuk panel admin. */
export async function getFeedbackToken(slug: string): Promise<string | null> {
  const { rows } = await query<{ feedback_token: string }>('SELECT feedback_token FROM events WHERE slug = $1', [slug]);
  return rows[0]?.feedback_token ?? null;
}

/** Buat token baru: QR lama langsung tidak berlaku. */
export async function regenerateFeedbackToken(slug: string): Promise<string | null> {
  const { rows } = await query<{ feedback_token: string }>(
    `UPDATE events SET feedback_token = replace(gen_random_uuid()::text, '-', '') WHERE slug = $1 RETURNING feedback_token`,
    [slug]
  );
  return rows[0]?.feedback_token ?? null;
}
