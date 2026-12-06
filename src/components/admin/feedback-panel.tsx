'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { Maximize2, Link2, Check, Download, RefreshCw, Star, X } from 'lucide-react';
import { attendanceState, attendanceWindow } from '@/lib/attendance';
import { formatDateTimeWITA } from '@/lib/date';
import { regenerateFeedbackQrAction } from '@/app/admin/event-actions';
import type { EventFeedback } from '@/lib/db';

type Timing = Parameters<typeof attendanceWindow>[0];

export function FeedbackPanel({ eventSlug, eventTitle, token, timing, feedback }: {
  eventSlug: string;
  eventTitle: string;
  token: string;
  timing: Timing;
  feedback: EventFeedback[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [url, setUrl] = useState('');
  const [qr, setQr] = useState('');
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Alamat diambil dari alamat yang sedang dibuka admin, jadi QR selalu mengarah ke situs yang benar.
  useEffect(() => {
    const u = `${window.location.origin}/absen/${token}`;
    let live = true;
    QRCode.toDataURL(u, { width: 720, margin: 2, errorCorrectionLevel: 'M' }).then((d) => {
      if (!live) return;
      setUrl(u);
      setQr(d);
    });
    return () => { live = false; };
  }, [token]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full]);

  const win = attendanceWindow(timing);
  const state = attendanceState(timing, now);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMsg({ ok: false, text: 'Tidak bisa menyalin otomatis. Salin dari kolom alamat di bawah QR.' });
    }
  }

  async function regenerate() {
    if (!window.confirm('Buat QR baru?\n\nQR lama (yang sudah ditampilkan atau difoto peserta) langsung tidak berlaku.')) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await regenerateFeedbackQrAction(eventSlug);
      setMsg({ ok: r.ok, text: r.message });
    } catch {
      setMsg({ ok: false, text: 'Terjadi kesalahan jaringan.' });
    }
    setBusy(false);
    startTransition(() => router.refresh());
  }

  const avg = feedback.length ? feedback.reduce((a, f) => a + f.rating, 0) / feedback.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: feedback.filter((f) => f.rating === n).length }));
  const statusLabel = state === 'open' ? 'Terbuka' : state === 'closed' ? 'Ditutup' : 'Belum dibuka';
  const statusTone = state === 'open' ? 'text-emerald-600 dark:text-emerald-400' : state === 'closed' ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400';
  const btn = 'inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-border/50 disabled:opacity-50';

  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-2xl border border-border bg-muted p-5">
        <h2 className="font-semibold text-foreground">QR Feedback &amp; Absen</h2>
        <p className="text-xs text-muted-foreground">Tampilkan QR ini di layar webinar. Peserta scan, mengisi feedback, dan kehadirannya otomatis tercatat.</p>

        <div className="mt-4 grid gap-5 md:grid-cols-[auto_1fr]">
          <div className="mx-auto w-52">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`QR feedback ${eventTitle}`} width={208} height={208} className="rounded-xl bg-white p-2" />
            ) : (
              <div className="h-52 w-52 animate-pulse rounded-xl bg-border" />
            )}
          </div>
          <div className="space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-background p-3">
                <p className="text-muted-foreground">QR aktif sejak</p>
                <p className="mt-0.5 font-semibold text-foreground">{formatDateTimeWITA(new Date(win.opensAt))}</p>
              </div>
              <div className="rounded-xl bg-background p-3">
                <p className="text-muted-foreground">QR ditutup</p>
                <p className="mt-0.5 font-semibold text-foreground">{formatDateTimeWITA(new Date(win.closesAt))}</p>
              </div>
              <div className="rounded-xl bg-background p-3">
                <p className="text-muted-foreground">Status</p>
                <p className={`mt-0.5 font-semibold ${statusTone}`}>{statusLabel}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setFull(true)} disabled={!qr}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-black hover:bg-emerald-400 disabled:opacity-50">
                <Maximize2 className="h-4 w-4" /> Tampilkan layar penuh
              </button>
              <button type="button" onClick={copy} disabled={!url} className={btn}>
                {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />} {copied ? 'Disalin' : 'Salin link'}
              </button>
              <a href={qr || undefined} download={`qr-feedback-${eventSlug}.png`} aria-disabled={!qr} className={btn}>
                <Download className="h-4 w-4" /> Unduh PNG
              </a>
              <button type="button" onClick={regenerate} disabled={busy} className={btn} title="QR lama langsung tidak berlaku">
                <RefreshCw className="h-4 w-4" /> {busy ? 'Membuat…' : 'Buat ulang QR'}
              </button>
            </div>
            {msg && <p role="status" className={msg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>{msg.text}</p>}
            <p className="break-all text-muted-foreground">Alamat: {url || '…'}</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-muted p-5">
        <h2 className="font-semibold text-foreground">Feedback peserta</h2>
        {feedback.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Belum ada feedback masuk.</p>
        ) : (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="text-center sm:px-6">
                <p className="text-4xl font-bold tabular-nums text-foreground">{avg.toFixed(1)}</p>
                <div className="mt-1 flex justify-center gap-0.5" aria-label={`Rata-rata ${avg.toFixed(1)} dari 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`h-4 w-4 ${n <= Math.round(avg) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`} />
                  ))}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{feedback.length} feedback</p>
              </div>
              <div className="space-y-1.5">
                {dist.map(({ n, c }) => (
                  <div key={n} className="flex items-center gap-2 text-xs">
                    <span className="w-6 tabular-nums text-muted-foreground">{n} ★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                      <div className="h-full rounded-full bg-amber-400" style={{ width: `${(c / feedback.length) * 100}%` }} />
                    </div>
                    <span className="w-6 text-right tabular-nums text-muted-foreground">{c}</span>
                  </div>
                ))}
              </div>
            </div>
            <ul className="mt-5 divide-y divide-border">
              {feedback.map((f) => (
                <li key={f.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-foreground">{f.fullName}</span>
                      <span className="ml-2 text-xs text-muted-foreground">{f.institution}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex gap-0.5" aria-label={`${f.rating} dari 5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} className={`h-3.5 w-3.5 ${n <= f.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`} />
                        ))}
                      </span>
                      {formatDateTimeWITA(f.createdAt)}
                    </div>
                  </div>
                  {f.liked && <p className="mt-1.5 whitespace-pre-wrap text-foreground"><span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Bermanfaat: </span>{f.liked}</p>}
                  {f.suggestion && <p className="mt-1 whitespace-pre-wrap text-foreground"><span className="text-xs font-semibold text-sky-600 dark:text-sky-400">Saran: </span>{f.suggestion}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {full && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white p-6 text-center text-black" role="dialog" aria-modal="true" aria-label="QR feedback layar penuh">
          <button type="button" onClick={() => setFull(false)} aria-label="Tutup" className="absolute right-5 top-5 rounded-full p-2 hover:bg-black/10"><X className="h-6 w-6" /></button>
          <p className="text-lg font-bold sm:text-2xl">{eventTitle}</p>
          <p className="mt-1 text-sm text-neutral-600 sm:text-lg">Scan untuk mengisi feedback &amp; absen</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR feedback" className="mt-6 aspect-square w-[min(70vh,85vw)]" />
          <p className="mt-4 text-xs text-neutral-500 sm:text-sm">Gunakan email yang sama dengan saat mendaftar</p>
        </div>
      )}
    </div>
  );
}
