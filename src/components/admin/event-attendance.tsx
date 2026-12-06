'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { QrCode, ScanLine, Search, X, FileSpreadsheet, Download, Trash2, Phone } from 'lucide-react';
import type { EventRegistration } from '@/lib/db';
import { QrScannerModal } from '@/components/events/qr-scanner-modal';
import { formatDateTimeWITA, formatTimeWITA } from '@/lib/date';

export type Participant = Omit<EventRegistration, 'qrCodeDataUrl'>;
type Filter = 'all' | 'attended' | 'confirmed';

const API = '/api/events/admin/attendees';

export function EventAttendance({ eventSlug, eventTitle, quota, participants, online = false }: {
  eventSlug: string;
  eventTitle: string;
  quota?: number;
  participants: Participant[];
  /** kegiatan online: absen lewat QR feedback, bukan scan tiket */
  online?: boolean;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [scanOpen, setScanOpen] = useState(false);
  const [qrFor, setQrFor] = useState<Participant | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const total = participants.length;
  const attended = participants.filter((p) => p.status === 'attended').length;
  const waiting = total - attended;
  const rate = total ? Math.round((attended / total) * 100) : 0;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (filter !== 'all' && p.status !== filter) return false;
      if (!q) return true;
      return [p.fullName, p.email, p.institution, p.id, p.whatsapp, p.category].some((v) => v.toLowerCase().includes(q));
    });
  }, [participants, search, filter]);

  useEffect(() => {
    if (!qrFor) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setQrFor(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qrFor]);

  const refresh = () => startTransition(() => router.refresh());

  // Kegiatan online: peserta mengisi feedback dari HP mereka, jadi panel disegarkan berkala
  useEffect(() => {
    if (!online) return;
    const t = setInterval(() => startTransition(() => router.refresh()), 20_000);
    return () => clearInterval(t);
  }, [online, router]);

  async function call(id: string, init: RequestInit, fallback: string) {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(init.method === 'DELETE' ? `${API}?ticketId=${encodeURIComponent(id)}` : API, init);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) setError(data.error || fallback);
      refresh();
    } catch {
      setError('Terjadi kesalahan jaringan.');
    } finally {
      setBusy(null);
    }
  }

  const post = (id: string, action?: 'reset') =>
    call(id, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketId: id, action, eventSlug }),
    }, action === 'reset' ? 'Gagal membatalkan kehadiran.' : 'Gagal melakukan check-in.');

  const checkIn = (p: Participant) => post(p.id);
  const reset = (p: Participant) => {
    if (window.confirm(`Batalkan kehadiran "${p.fullName}" (${p.id}) menjadi Belum Hadir?`)) post(p.id, 'reset');
  };
  const remove = (p: Participant) => {
    if (window.confirm(`Hapus peserta "${p.fullName}" (${p.id})?\n\nData yang dihapus tidak dapat dipulihkan.`))
      call(p.id, { method: 'DELETE' }, 'Gagal menghapus peserta.');
  };

  const exportHref = (type: 'xlsx' | 'csv') => `${API}?event=${encodeURIComponent(eventSlug)}&export=${type}`;
  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: 'all', label: 'Semua', n: total },
    { key: 'attended', label: 'Hadir', n: attended },
    { key: 'confirmed', label: 'Belum hadir', n: waiting },
  ];

  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Pendaftar', value: quota ? `${total} / ${quota}` : total },
          { label: 'Sudah hadir', value: attended },
          { label: 'Belum hadir', value: waiting },
          { label: 'Tingkat kehadiran', value: `${rate}%` },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl border border-border bg-muted p-5">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-muted p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-foreground">Kehadiran</h2>
            <p className="text-xs text-muted-foreground">
              {online
                ? 'Peserta absen dengan scan QR feedback. Begitu feedback terkirim, statusnya otomatis berubah di sini.'
                : 'Scan QR pada tiket peserta untuk mencatat kehadiran. Hanya tiket kegiatan ini yang diterima.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!online && (
              <button type="button" onClick={() => setScanOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-400">
                <ScanLine className="h-4 w-4" /> Scan QR kehadiran
              </button>
            )}
            <a href={exportHref('xlsx')} className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-border/50">
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </a>
            <a href={exportHref('csv')} className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-border/50">
              <Download className="h-4 w-4" /> CSV
            </a>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={rate} aria-valuemin={0} aria-valuemax={100} aria-label="Tingkat kehadiran">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${rate}%` }} />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-muted p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-foreground">Daftar peserta</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama, email, institusi, tiket…"
                className="w-64 rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground focus:border-emerald-500 focus:outline-none" />
            </div>
            {tabs.map((t) => (
              <button key={t.key} type="button" onClick={() => setFilter(t.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${filter === t.key ? 'bg-emerald-500 text-black' : 'bg-background text-muted-foreground hover:text-foreground'}`}>
                {t.label} ({t.n})
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-3 flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
            <button type="button" onClick={() => setError(null)} aria-label="Tutup"><X className="h-4 w-4" /></button>
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3">No</th>
                <th className="p-3">Peserta</th>
                <th className="p-3">Institusi</th>
                <th className="p-3">Kontak</th>
                <th className="p-3">Daftar</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">
                  {total === 0 ? 'Belum ada peserta terdaftar.' : 'Tidak ada peserta yang cocok.'}
                </td></tr>
              )}
              {filtered.map((p, i) => {
                const done = p.status === 'attended';
                const wa = p.whatsapp.replace(/[^0-9]/g, '');
                const waUrl = `https://wa.me/${wa.startsWith('0') ? '62' + wa.slice(1) : wa}`;
                const disabled = busy === p.id;
                return (
                  <tr key={p.id} className="align-top hover:bg-background/60">
                    <td className="p-3 font-mono text-muted-foreground">{i + 1}</td>
                    <td className="p-3">
                      <div className="text-sm font-semibold text-foreground">{p.fullName}</div>
                      <div className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">{p.id}</div>
                      {p.studentId && <div className="text-[11px] text-muted-foreground">ID: {p.studentId}</div>}
                    </td>
                    <td className="p-3">
                      <div className="text-foreground">{p.institution}</div>
                      <div className="text-[11px] text-muted-foreground">{p.category}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-foreground">{p.email}</div>
                      <a href={waUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400">
                        <Phone className="h-3 w-3" />{p.whatsapp}
                      </a>
                    </td>
                    <td className="whitespace-nowrap p-3 text-muted-foreground">
                      <div className="text-foreground">{formatDateTimeWITA(p.createdAt)}</div>
                      {p.checkedInAt && <div className="text-[11px] font-semibold text-sky-500">Hadir {formatTimeWITA(p.checkedInAt)}</div>}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${done ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400' : 'bg-border text-muted-foreground'}`}>
                        {done ? '✓ Hadir' : 'Belum hadir'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap p-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {done ? (
                          <button type="button" disabled={disabled} onClick={() => reset(p)}
                            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-600 hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-400">
                            Batal hadir
                          </button>
                        ) : (
                          <button type="button" disabled={disabled} onClick={() => checkIn(p)}
                            className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-black hover:bg-emerald-400 disabled:opacity-50">
                            Check-in
                          </button>
                        )}
                        {!online && <button type="button" onClick={() => setQrFor(p)} title="Lihat QR tiket"
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-background hover:text-foreground">
                          <QrCode className="h-3 w-3" /> QR
                        </button>}
                        <Link href={`/events/verify?ticket=${encodeURIComponent(p.id)}`} target="_blank"
                          className="rounded-lg border border-border px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-background hover:text-foreground">
                          Tiket
                        </Link>
                        <button type="button" disabled={disabled} onClick={() => remove(p)} title="Hapus peserta"
                          className="rounded-lg border border-destructive/30 px-2 py-1 text-destructive hover:bg-destructive/10 disabled:opacity-50">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {qrFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setQrFor(null)} role="dialog" aria-modal="true" aria-label={`QR tiket ${qrFor.fullName}`}>
          <div className="w-full max-w-xs rounded-2xl border border-border bg-background p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end">
              <button type="button" onClick={() => setQrFor(null)} aria-label="Tutup"><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/events/qrcode?ticket=${encodeURIComponent(qrFor.id)}`} alt={`QR tiket ${qrFor.id}`} width={240} height={240} className="mx-auto rounded-lg" />
            <p className="mt-3 font-semibold text-foreground">{qrFor.fullName}</p>
            <p className="font-mono text-xs text-emerald-600 dark:text-emerald-400">{qrFor.id}</p>
            <p className="mt-1 text-xs text-muted-foreground">{eventTitle}</p>
            <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${qrFor.status === 'attended' ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400' : 'bg-border text-muted-foreground'}`}>
              {qrFor.status === 'attended' ? `✓ Hadir ${formatTimeWITA(qrFor.checkedInAt)}` : 'Belum hadir'}
            </span>
          </div>
        </div>
      )}

      {!online && <QrScannerModal isOpen={scanOpen} onClose={() => setScanOpen(false)} pin="" eventSlug={eventSlug} onCheckInSuccess={refresh} />}
    </div>
  );
}
