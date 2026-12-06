'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/session';
import { deleteEvent, getEventById, saveEvent, regenerateFeedbackToken } from '@/lib/events-store';
import { getRegistrationCountByEvent } from '@/lib/db';
import { deleteUpload, saveJpeg } from '@/lib/uploads';
import type { Event } from '@/lib/types';
import { DEFAULT_CLOSE_AFTER_END_MIN } from '@/lib/attendance';
import { getEventBySlug } from '@/lib/events-store';
import type { FormState } from './actions';

/** Nilai yang dikirim kembali saat gagal, agar isian form tidak hilang (React mereset form setelah action). */
export type EventFormState = { error?: string; values?: Record<string, string>; nonce?: number };

const TYPES: Event['type'][] = ['workshop', 'meetup', 'webinar', 'competition'];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Rute statis di bawah /events yang akan menutupi slug yang sama
const RESERVED_SLUGS = ['admin', 'verify'];
const LOCAL_DT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function slugify(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Input datetime-local diisi dalam WITA (UTC+8), sama dengan zona waktu yang dipakai di seluruh situs. */
function witaToIso(v: string): string | null {
  if (!LOCAL_DT.test(v)) return null;
  const d = new Date(`${v}:00+08:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

const lines = (v: string) => v.split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean);

function revalidatePublic(slug: string) {
  revalidatePath('/');
  revalidatePath('/events');
  revalidatePath(`/events/${slug}`);
}

export async function saveEventAction(_: EventFormState, formData: FormData): Promise<EventFormState> {
  await requireAdmin();

  const fail = (error: string): EventFormState => {
    const values: Record<string, string> = {};
    formData.forEach((v, k) => {
      if (typeof v === 'string' && !k.startsWith('$ACTION')) values[k] = v;
    });
    return { error, values, nonce: Date.now() };
  };

  const str = (k: string) => String(formData.get(k) ?? '').trim();
  const id = str('id');
  const existing = id ? await getEventById(id) : null;
  if (id && !existing) return fail('Kegiatan tidak ditemukan (mungkin sudah dihapus).');

  const title = str('title');
  const description = str('description');
  const content = str('content');
  const location = str('location');
  const type = str('type') as Event['type'];
  // slug dikunci setelah dibuat: tiket dan pendaftar merujuk ke slug ini
  const slug = existing ? existing.slug : str('slug') || slugify(title);

  if (!title) return fail('Nama kegiatan wajib diisi.');
  if (!description) return fail('Deskripsi singkat wajib diisi.');
  if (!content) return fail('Deskripsi lengkap wajib diisi.');
  if (!location) return fail('Lokasi wajib diisi.');
  if (!TYPES.includes(type)) return fail('Jenis kegiatan tidak valid.');
  if (!existing) {
    if (!SLUG_RE.test(slug)) return fail('Slug hanya boleh huruf kecil, angka, dan tanda hubung.');
    if (RESERVED_SLUGS.includes(slug)) return fail(`Slug "${slug}" dicadangkan sistem. Gunakan yang lain.`);
  }

  const eventDate = witaToIso(str('eventDate'));
  if (!eventDate) return fail('Tanggal & waktu mulai tidak valid.');
  let endDate: string | undefined;
  if (str('endDate')) {
    const e = witaToIso(str('endDate'));
    if (!e) return fail('Tanggal & waktu selesai tidak valid.');
    if (new Date(e) <= new Date(eventDate)) return fail('Waktu selesai harus setelah waktu mulai.');
    endDate = e;
  }
  let registrationDeadline: string | undefined;
  if (str('registrationDeadline')) {
    const d = witaToIso(str('registrationDeadline'));
    if (!d) return fail('Batas pendaftaran tidak valid.');
    registrationDeadline = d;
  }

  let maxParticipants: number | undefined;
  if (str('maxParticipants')) {
    const n = Number(str('maxParticipants'));
    if (!Number.isInteger(n) || n < 1 || n > 100000) return fail('Kuota harus bilangan bulat positif.');
    if (existing) {
      const count = await getRegistrationCountByEvent(existing.slug);
      if (n < count) return fail(`Kuota tidak boleh di bawah jumlah pendaftar saat ini (${count}).`);
    }
    maxParticipants = n;
  }

  // Mode kegiatan: offline = QR discan panitia; online = QR feedback + absen ditampilkan panitia
  const mode: 'offline' | 'online' = str('mode') === 'online' ? 'online' : 'offline';
  let meetingLink: string | undefined;
  let attendanceCloseAfterEndMin = DEFAULT_CLOSE_AFTER_END_MIN;
  if (mode === 'online') {
    meetingLink = str('meetingLink') || undefined;
    if (meetingLink && !/^https?:\/\/\S+$/i.test(meetingLink)) return fail('Link meeting harus diawali http:// atau https://.');
    if (str('attendanceCloseAfterEndMin')) {
      const n = Number(str('attendanceCloseAfterEndMin'));
      if (!Number.isInteger(n) || n < 0 || n > 10080) return fail('Masa berlaku QR setelah acara selesai harus bilangan bulat 0–10080 menit.');
      attendanceCloseAfterEndMin = n;
    }
  }

  // Tautan pendaftaran: kosong = pendaftaran lewat website ini; isi = tautan eksternal (http/https)
  const regLink = str('regLink');
  if (regLink && !/^https?:\/\/\S+$/i.test(regLink)) return fail('Tautan pendaftaran eksternal harus diawali http:// atau https://.');

  // gambar sampul: file baru bila diunggah, kalau tidak pakai yang lama
  const file = formData.get('coverFile');
  let coverImage = existing?.coverImage ?? '';
  let uploadedNew = false;
  if (file instanceof File && file.size > 0) {
    const up = await saveJpeg(file);
    if ('error' in up) return fail(up.error);
    coverImage = up.url;
    uploadedNew = true;
  }
  if (!coverImage) return fail('Gambar sampul wajib diunggah (JPG/JPEG).');

  const event: Event = {
    id: existing?.id ?? crypto.randomUUID(),
    slug,
    title,
    description,
    content,
    coverImage,
    eventDate,
    endDate,
    location,
    type,
    status: 'upcoming', // dihitung ulang dari tanggal saat dibaca
    isRegistrationClosed: formData.get('isRegistrationClosed') === 'on',
    registrationDeadline,
    registrationClosedMessage: str('registrationClosedMessage') || undefined,
    maxParticipants,
    speaker: str('speaker') || undefined,
    price: str('price') || undefined,
    mode,
    meetingLink,
    attendanceCloseAfterEndMin,
    topics: lines(str('topics')),
    benefits: lines(str('benefits')),
  };

  const res = await saveEvent(event, regLink || null);
  if ('error' in res) {
    if (uploadedNew) await deleteUpload(coverImage); // jangan tinggalkan file yatim
    return fail(res.error);
  }
  if (uploadedNew && existing) await deleteUpload(existing.coverImage);

  revalidatePublic(slug);
  redirect('/admin/kegiatan');
}

export async function deleteEventAction(formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const existing = await getEventById(id);
  if (!existing) return { error: 'Kegiatan tidak ditemukan.' };

  const count = await getRegistrationCountByEvent(existing.slug);
  if (count > 0) {
    return { error: `Kegiatan ini sudah punya ${count} pendaftar. Hapus semua pesertanya dulu agar data tiket tidak hilang tanpa sengaja.` };
  }
  await deleteEvent(id);
  await deleteUpload(existing.coverImage);
  revalidatePublic(existing.slug);
  redirect('/admin/kegiatan');
}

/* ---------- Absensi online: QR feedback + absen ---------- */

/** Buat QR baru. QR lama (yang sudah disebar/difoto) langsung tidak berlaku. */
export async function regenerateFeedbackQrAction(slug: string): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const event = await getEventBySlug(slug);
  if (!event) return { ok: false, message: 'Kegiatan tidak ditemukan.' };
  if (event.mode !== 'online') return { ok: false, message: 'Kegiatan ini bukan kegiatan online.' };
  const token = await regenerateFeedbackToken(slug);
  if (!token) return { ok: false, message: 'Gagal membuat QR baru.' };
  revalidatePath(`/admin/kegiatan/${slug}`);
  return { ok: true, message: 'QR baru dibuat. QR lama tidak berlaku lagi.' };
}
