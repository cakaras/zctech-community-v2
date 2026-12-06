import fs from 'fs';
import path from 'path';
import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { posts as seedPosts, events as seedEvents } from './content';
import { hashPassword } from './password';

/**
 * Koneksi PostgreSQL + pembuatan skema.
 * Semua data sensitif (akun admin, pendaftar, artikel) disimpan di sini; database ini
 * hanya boleh dijangkau dari server (container web), tidak dipublikasikan ke luar.
 */

const g = globalThis as unknown as { __zctPool?: Pool; __zctSchema?: Promise<void> };

export function pool(): Pool {
  if (!g.__zctPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL belum diatur');
    g.__zctPool = new Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5000, query_timeout: 15000, idleTimeoutMillis: 30000 });
    g.__zctPool.on('error', (err) => console.error('[pg] koneksi idle error:', err.message));
  }
  return g.__zctPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  await ensureSchema();
  return pool().query<T>(text, params);
}

export async function withTransaction<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client = await pool().connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  key text PRIMARY KEY,
  value text NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS admin_users_username_key ON admin_users (lower(username));

CREATE TABLE IF NOT EXISTS posts (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text NOT NULL,
  content text NOT NULL,
  cover_image text NOT NULL,
  category text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  author text NOT NULL,
  published_at timestamptz NOT NULL,
  reading_time integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posts_published_idx ON posts (published_at DESC);

CREATE TABLE IF NOT EXISTS events (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  content text NOT NULL,
  cover_image text NOT NULL,
  event_date timestamptz NOT NULL,
  end_date timestamptz,
  location text NOT NULL,
  type text NOT NULL,
  reg_link text,
  is_registration_closed boolean NOT NULL DEFAULT false,
  registration_deadline timestamptz,
  registration_closed_message text,
  max_participants integer,
  speaker text,
  price text,
  topics text[] NOT NULL DEFAULT '{}',
  benefits text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_date_idx ON events (event_date DESC);
ALTER TABLE events ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'offline';
ALTER TABLE events ADD COLUMN IF NOT EXISTS meeting_link text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS attendance_send_after_min integer NOT NULL DEFAULT 30;
ALTER TABLE events ADD COLUMN IF NOT EXISTS attendance_close_after_end_min integer NOT NULL DEFAULT 240;

CREATE TABLE IF NOT EXISTS registrations (
  id text PRIMARY KEY,
  event_slug text NOT NULL,
  event_title text NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  whatsapp text NOT NULL,
  institution text NOT NULL,
  category text NOT NULL,
  student_id text,
  motivation text,
  qr_code_data_url text NOT NULL,
  created_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'confirmed',
  checked_in_at timestamptz
);
CREATE INDEX IF NOT EXISTS registrations_event_idx ON registrations (lower(event_slug));
CREATE INDEX IF NOT EXISTS registrations_email_idx ON registrations (lower(event_slug), lower(email));
-- Absensi online: satu QR per kegiatan (feedback + absen). Token acak, bisa dibuat ulang oleh admin.
ALTER TABLE events ADD COLUMN IF NOT EXISTS feedback_token text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '');
CREATE UNIQUE INDEX IF NOT EXISTS events_feedback_token_key ON events (feedback_token);
CREATE TABLE IF NOT EXISTS event_feedback (
  id bigserial PRIMARY KEY,
  event_slug text NOT NULL,
  registration_id text NOT NULL UNIQUE REFERENCES registrations(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  liked text NOT NULL DEFAULT '',
  suggestion text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS event_feedback_event_idx ON event_feedback (lower(event_slug), created_at DESC);
`;

const LOCK_KEY = 727001; // kunci advisory agar dua instance tidak membuat skema bersamaan

/** Membuat skema (idempotent), mengisi data awal, dan akun admin pertama. Dipanggil sekali per proses. */
export function ensureSchema(): Promise<void> {
  if (!g.__zctSchema) {
    g.__zctSchema = init().catch((err) => {
      g.__zctSchema = undefined; // izinkan coba lagi bila database belum siap
      throw err;
    });
  }
  return g.__zctSchema;
}

async function init() {
  const client = await pool().connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);
    try {
      await client.query(SCHEMA);
      await seedPostsOnce(client);
      await seedEventsOnce(client);
      await importLegacyRegistrations(client);
      await bootstrapAdmin(client);
    } finally {
      await client.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]);
    }
  } finally {
    client.release();
  }
}

async function metaDone(c: PoolClient, key: string) {
  return (await c.query('SELECT 1 FROM meta WHERE key = $1', [key])).rowCount === 1;
}
async function markDone(c: PoolClient, key: string) {
  await c.query("INSERT INTO meta (key, value) VALUES ($1, 'done') ON CONFLICT DO NOTHING", [key]);
}

type PostRow = {
  id: string; slug: string; title: string; excerpt: string; content: string; coverImage: string;
  category: string; tags: string[]; author: string; publishedAt: string; readingTime: number;
};

async function insertPost(c: PoolClient, p: PostRow) {
  await c.query(
    `INSERT INTO posts (id, slug, title, excerpt, content, cover_image, category, tags, author, published_at, reading_time)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING`,
    [p.id, p.slug, p.title, p.excerpt, p.content, p.coverImage, p.category, p.tags, p.author, p.publishedAt, p.readingTime]
  );
}

// Artikel awal diisi satu kali saja (dari data/posts.json lama bila ada, kalau tidak dari content.ts),
// supaya artikel yang sudah dihapus admin tidak muncul lagi saat restart.
async function seedPostsOnce(c: PoolClient) {
  if (await metaDone(c, 'posts_seeded')) return;
  let source: PostRow[] = seedPosts as unknown as PostRow[];
  try {
    const legacy = path.join(process.cwd(), 'data', 'posts.json');
    if (fs.existsSync(legacy)) source = JSON.parse(fs.readFileSync(legacy, 'utf-8')) as PostRow[];
  } catch (err) {
    console.error('[pg] gagal membaca data/posts.json lama:', err);
  }
  for (const p of source) await insertPost(c, p);
  await markDone(c, 'posts_seeded');
}

// Kegiatan awal diisi satu kali dari content.ts; setelah itu admin mengelolanya lewat menu Kegiatan,
// jadi kegiatan yang dihapus tidak muncul lagi saat restart.
async function seedEventsOnce(c: PoolClient) {
  if (await metaDone(c, 'events_seeded')) return;
  for (const e of seedEvents) {
    await c.query(
      `INSERT INTO events (id, slug, title, description, content, cover_image, event_date, end_date, location, type,
         reg_link, is_registration_closed, registration_deadline, registration_closed_message, max_participants,
         speaker, price, topics, benefits)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) ON CONFLICT DO NOTHING`,
      [e.id, e.slug, e.title, e.description, e.content, e.coverImage, e.eventDate, e.endDate ?? null, e.location, e.type,
       e.regLink ?? null, e.isRegistrationClosed ?? false, e.registrationDeadline ?? null, e.registrationClosedMessage ?? null,
       e.maxParticipants ?? null, e.speaker ?? null, e.price ?? null, e.topics ?? [], e.benefits ?? []]
    );
  }
  await markDone(c, 'events_seeded');
}

// Impor sekali dari data/registrations.json lama (hanya jika file itu ada).
async function importLegacyRegistrations(c: PoolClient) {
  if (await metaDone(c, 'registrations_imported')) return;
  const legacy = path.join(process.cwd(), 'data', 'registrations.json');
  if (fs.existsSync(legacy)) {
    try {
      const rows = JSON.parse(fs.readFileSync(legacy, 'utf-8')) as Record<string, string | undefined>[];
      for (const r of rows) {
        await c.query(
          `INSERT INTO registrations (id, event_slug, event_title, full_name, email, whatsapp, institution, category,
             student_id, motivation, qr_code_data_url, created_at, status, checked_in_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT DO NOTHING`,
          [r.id, r.eventSlug, r.eventTitle, r.fullName, r.email, r.whatsapp, r.institution, r.category,
           r.studentId ?? null, r.motivation ?? null, r.qrCodeDataUrl ?? '', r.createdAt, r.status ?? 'confirmed', r.checkedInAt ?? null]
        );
      }
      if (rows.length) console.log(`[pg] mengimpor ${rows.length} pendaftar dari data/registrations.json`);
    } catch (err) {
      console.error('[pg] gagal mengimpor registrations.json:', err);
      return; // jangan tandai selesai agar bisa dicoba lagi setelah file diperbaiki
    }
  }
  await markDone(c, 'registrations_imported');
}

// Akun admin pertama dibuat dari ADMIN_USERNAME + ADMIN_PASSWORD, hanya jika belum ada admin sama sekali.
// Setelah itu password hidup di database (hash scrypt); mengubah env tidak mengubah password.
async function bootstrapAdmin(c: PoolClient) {
  const { rows } = await c.query('SELECT count(*)::int AS n FROM admin_users');
  if (rows[0].n > 0) return;
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) {
    console.warn('[pg] belum ada akun admin. Isi ADMIN_USERNAME dan ADMIN_PASSWORD, atau jalankan scripts/create-admin.mjs');
    return;
  }
  await c.query('INSERT INTO admin_users (username, password_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
    username,
    await hashPassword(password),
  ]);
  console.log(`[pg] akun admin awal "${username}" dibuat.`);
}
