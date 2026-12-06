'use client';

import { useActionState, useState } from 'react';
import { Star, CheckCircle2 } from 'lucide-react';
import { submitFeedbackAction, type FeedbackFormState } from '../actions';

const field = 'mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-emerald-500 focus:outline-none';
const LABELS = ['Sangat kurang', 'Kurang', 'Cukup', 'Bagus', 'Sangat bagus'];

export function FeedbackForm({ token, eventTitle }: { token: string; eventTitle: string }) {
  const [state, action, pending] = useActionState<FeedbackFormState, FormData>(submitFeedbackAction, { status: 'idle' });
  const initial = state.status === 'error' ? state.values : { email: '', rating: '', liked: '', suggestion: '' };
  const [rating, setRating] = useState<number>(Number(initial.rating) || 0);

  if (state.status === 'done') {
    return (
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500"><CheckCircle2 className="h-7 w-7" /></div>
        <h2 className="mt-5 text-xl font-bold text-foreground">Terima kasih, {state.name}!</h2>
        <p className="mt-2 text-sm text-muted-foreground">Feedback Anda terkirim dan kehadiran Anda di <strong className="text-foreground">{eventTitle}</strong> sudah tercatat.</p>
      </div>
    );
  }

  // key mengikuti nilai terakhir agar isian tidak hilang saat server menolak
  const formKey = state.status === 'error' ? `${state.values.email}|${state.values.liked}|${state.values.suggestion}` : 'new';

  return (
    <>
    <p className="mb-5 text-center text-sm text-muted-foreground">Isi feedback untuk <strong className="text-foreground">{eventTitle}</strong>. Kehadiran Anda otomatis tercatat setelah dikirim.</p>
    <form key={formKey} action={action} className="space-y-5 text-left">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="email" className="text-sm font-medium text-foreground">Email saat mendaftar</label>
        <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" maxLength={254}
          defaultValue={initial.email} placeholder="nama@email.com" className={field} />
        <p className="mt-1 text-xs text-muted-foreground">Dipakai untuk mencocokkan data pendaftaran dan mencatat kehadiran.</p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-foreground">Bagaimana penilaian Anda untuk kegiatan ini?</legend>
        <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="Penilaian">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer p-1" title={LABELS[n - 1]}>
              <input type="radio" name="rating" value={n} required checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
              <Star className={`h-8 w-8 transition ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`} />
              <span className="sr-only">{n} bintang, {LABELS[n - 1]}</span>
            </label>
          ))}
          <span className="ml-2 text-xs text-muted-foreground">{rating ? LABELS[rating - 1] : 'Pilih bintang'}</span>
        </div>
      </fieldset>

      <div>
        <label htmlFor="liked" className="text-sm font-medium text-foreground">Apa yang paling bermanfaat? <span className="text-muted-foreground">(opsional)</span></label>
        <textarea id="liked" name="liked" rows={3} maxLength={1000} defaultValue={initial.liked} className={field} />
      </div>
      <div>
        <label htmlFor="suggestion" className="text-sm font-medium text-foreground">Saran untuk kegiatan berikutnya <span className="text-muted-foreground">(opsional)</span></label>
        <textarea id="suggestion" name="suggestion" rows={3} maxLength={2000} defaultValue={initial.suggestion} className={field} />
      </div>

      {state.status === 'error' && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>
      )}

      <button type="submit" disabled={pending}
        className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60">
        {pending ? 'Mengirim…' : 'Kirim feedback & absen'}
      </button>
    </form>
    </>
  );
}
