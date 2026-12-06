'use server';

import { revalidatePath } from 'next/cache';
import { submitFeedback } from '@/lib/db';
import { getEventByFeedbackToken } from '@/lib/events-store';
import { attendanceState } from '@/lib/attendance';

export type FeedbackFormState =
  | { status: 'idle' }
  | { status: 'error'; error: string; values: { email: string; rating: string; liked: string; suggestion: string } }
  | { status: 'done'; name: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mengirim feedback sekaligus mencatat hadir. Peserta dicocokkan lewat email yang dipakai saat mendaftar. */
export async function submitFeedbackAction(_: FeedbackFormState, formData: FormData): Promise<FeedbackFormState> {
  const str = (k: string) => String(formData.get(k) ?? '').trim();
  const values = { email: str('email'), rating: str('rating'), liked: str('liked'), suggestion: str('suggestion') };
  const fail = (error: string): FeedbackFormState => ({ status: 'error', error, values });

  const event = await getEventByFeedbackToken(str('token'));
  if (!event || event.mode !== 'online') return fail('QR tidak valid. Minta panitia menampilkan QR yang terbaru.');

  const state = attendanceState(event);
  if (state === 'not_open') return fail('Formulir belum dibuka.');
  if (state === 'closed') return fail('Batas waktu pengisian sudah berakhir. Hubungi panitia.');

  if (!EMAIL_RE.test(values.email) || values.email.length > 254) return fail('Masukkan email yang valid.');
  const rating = Number(values.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail('Pilih penilaian 1 sampai 5 bintang.');
  if (values.liked.length > 1000) return fail('Bagian "yang paling bermanfaat" maksimal 1000 karakter.');
  if (values.suggestion.length > 2000) return fail('Bagian saran maksimal 2000 karakter.');

  const res = await submitFeedback({ eventSlug: event.slug, email: values.email, rating, liked: values.liked, suggestion: values.suggestion });
  if ('reason' in res) {
    return fail(res.reason === 'already_submitted'
      ? 'Feedback dan kehadiran untuk email ini sudah tercatat. Setiap peserta hanya bisa mengisi satu kali.'
      : 'Email ini belum terdaftar di kegiatan ini. Gunakan email yang sama dengan saat pendaftaran.');
  }

  revalidatePath(`/admin/kegiatan/${event.slug}`);
  revalidatePath('/admin/kegiatan');
  revalidatePath('/admin');
  return { status: 'done', name: res.fullName };
}
