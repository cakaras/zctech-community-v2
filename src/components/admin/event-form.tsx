'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { saveEventAction, type EventFormState } from '@/app/admin/event-actions';
import { toWitaInputValue } from '@/lib/date';
import type { Event } from '@/lib/types';

const field =
  'mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-emerald-500 disabled:opacity-60';
const label = 'text-sm font-medium text-foreground';
const hint = 'mt-1 text-xs text-muted-foreground';

export function EventForm({ event }: { event?: Event }) {
  const [state, action, pending] = useActionState<EventFormState, FormData>(saveEventAction, {});
  // pratinjau hanya berlaku untuk percobaan kirim yang sama (input file kosong lagi setelah gagal)
  const [previewState, setPreview] = useState<{ url: string; nonce: number } | null>(null);
  const [fileError, setFileError] = useState('');

  // Setelah gagal validasi, isian dikembalikan dari server (React mereset form usai action)
  const preview = previewState && previewState.nonce === (state.nonce ?? 0) ? previewState.url : null;
  const v = state.values;
  const val = (k: string, fallback = '') => (v ? v[k] ?? '' : fallback);
  const [mode, setMode] = useState<'offline' | 'online'>(
    (v?.mode ?? event?.mode) === 'online' ? 'online' : 'offline'
  );
  const externalLink = event?.regLink?.startsWith('http') ? event.regLink : '';

  return (
    <form action={action} key={state.nonce ?? 'init'} className="space-y-6">
      {event && <input type="hidden" name="id" value={event.id} />}

      <fieldset className="space-y-5">
        <legend className="mb-1 text-sm font-semibold text-emerald-600 dark:text-emerald-300">Informasi dasar</legend>
        <div>
          <label className={label} htmlFor="title">Nama kegiatan</label>
          <input id="title" name="title" required defaultValue={val('title', event?.title)} className={field} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="slug">Slug (URL)</label>
            <input id="slug" name="slug" disabled={!!event} defaultValue={val('slug', event?.slug)}
              placeholder="kosongkan untuk otomatis dari nama" className={field} />
            <p className={hint}>{event ? 'Slug tidak bisa diubah karena dipakai pada tiket peserta.' : `Alamat: /events/${'{slug}'}`}</p>
          </div>
          <div>
            <label className={label} htmlFor="type">Jenis</label>
            <select id="type" name="type" defaultValue={val('type', event?.type ?? 'workshop')} className={field}>
              <option value="workshop">Workshop</option>
              <option value="meetup">Meetup</option>
              <option value="webinar">Webinar</option>
              <option value="competition">Kompetisi</option>
            </select>
          </div>
        </div>
        <div>
          <label className={label} htmlFor="description">Deskripsi singkat</label>
          <textarea id="description" name="description" required rows={2} defaultValue={val('description', event?.description)} className={field} />
        </div>
        <div>
          <label className={label} htmlFor="content">Deskripsi lengkap</label>
          <textarea id="content" name="content" required rows={10} defaultValue={val('content', event?.content)} className={`${field} font-mono`} />
          <p className={hint}>Pisahkan paragraf dengan satu baris kosong.</p>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-1 text-sm font-semibold text-emerald-600 dark:text-emerald-300">Mode kegiatan</legend>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Mode kegiatan">
          {([
            ['offline', 'Offline', 'Peserta mendapat e-tiket QR. Panitia scan QR di lokasi untuk mencatat hadir.'],
            ['online', 'Online', 'Panitia menampilkan QR feedback + absen di akhir webinar. Peserta scan, isi feedback, otomatis tercatat hadir dan feedback masuk ke panel ini.'],
          ] as const).map(([value, title, desc]) => (
            <label key={value} className={`cursor-pointer rounded-xl border p-4 transition ${mode === value ? 'border-emerald-500 bg-emerald-500/10' : 'border-border bg-background hover:border-emerald-500/40'}`}>
              <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="sr-only" />
              <span className="block text-sm font-semibold text-foreground">{title}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{desc}</span>
            </label>
          ))}
        </div>
        {mode === 'online' && (
          <div className="space-y-5 rounded-xl border border-border bg-background p-4">
            <div>
              <label className={label} htmlFor="meetingLink">Link meeting (Zoom / Meet / dll)</label>
              <input id="meetingLink" name="meetingLink" type="url" defaultValue={val('meetingLink', event?.meetingLink)} placeholder="https://" className={field} />
              <p className={hint}>Opsional dan bersifat privat: tidak ditampilkan di halaman publik.</p>
            </div>
            <div>
              <label className={label} htmlFor="attendanceCloseAfterEndMin">QR berlaku (menit setelah selesai)</label>
              <input id="attendanceCloseAfterEndMin" name="attendanceCloseAfterEndMin" type="number" min={0} max={10080} step={1}
                defaultValue={val('attendanceCloseAfterEndMin', String(event?.attendanceCloseAfterEndMin ?? 240))} className={field} />
              <p className={hint}>Default 240: selesai 22.00, formulir ditutup 02.00. QR aktif sejak kegiatan dimulai.</p>
            </div>
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 text-sm font-semibold text-emerald-600 dark:text-emerald-300">Waktu &amp; tempat</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="eventDate">Mulai (WITA)</label>
            <input id="eventDate" name="eventDate" type="datetime-local" required
              defaultValue={val('eventDate', toWitaInputValue(event?.eventDate))} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="endDate">Selesai (WITA)</label>
            <input id="endDate" name="endDate" type="datetime-local"
              defaultValue={val('endDate', toWitaInputValue(event?.endDate))} className={field} />
            <p className={hint}>{mode === 'online' ? 'Disarankan diisi: masa berlaku QR dihitung dari jam selesai. Kosong = dianggap 3 jam.' : 'Opsional. Kosong = dianggap berlangsung 3 jam.'}</p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="location">{mode === 'online' ? 'Platform / lokasi' : 'Lokasi'}</label>
            <input id="location" name="location" required defaultValue={val('location', event?.location)}
              placeholder={mode === 'online' ? 'Zoom Meeting' : ''} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="speaker">Pemateri</label>
            <input id="speaker" name="speaker" defaultValue={val('speaker', event?.speaker)} className={field} />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 text-sm font-semibold text-emerald-600 dark:text-emerald-300">Pendaftaran</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="maxParticipants">Kuota peserta</label>
            <input id="maxParticipants" name="maxParticipants" type="number" min={1} step={1}
              defaultValue={val('maxParticipants', event?.maxParticipants?.toString())} className={field} />
            <p className={hint}>Kosong = tanpa batas. Pendaftaran otomatis tutup saat kuota penuh.</p>
          </div>
          <div>
            <label className={label} htmlFor="registrationDeadline">Batas pendaftaran (WITA)</label>
            <input id="registrationDeadline" name="registrationDeadline" type="datetime-local"
              defaultValue={val('registrationDeadline', toWitaInputValue(event?.registrationDeadline))} className={field} />
            <p className={hint}>Opsional. Setelah waktu ini pendaftaran otomatis tutup.</p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="price">Biaya</label>
            <input id="price" name="price" defaultValue={val('price', event?.price)} placeholder="GRATIS" className={field} />
          </div>
          <div>
            <label className={label} htmlFor="regLink">Tautan pendaftaran eksternal</label>
            <input id="regLink" name="regLink" type="url" defaultValue={val('regLink', externalLink)}
              placeholder="kosongkan untuk daftar lewat website ini" className={field} />
            <p className={hint}>Kosong = peserta mendaftar lewat formulir website ini dan mendapat e-tiket QR.</p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" name="isRegistrationClosed"
            defaultChecked={v ? v.isRegistrationClosed === 'on' : event?.isRegistrationClosed} className="h-4 w-4 accent-emerald-600" />
          Tutup pendaftaran secara manual
        </label>
        <div>
          <label className={label} htmlFor="registrationClosedMessage">Pesan saat pendaftaran ditutup</label>
          <textarea id="registrationClosedMessage" name="registrationClosedMessage" rows={2}
            defaultValue={val('registrationClosedMessage', event?.registrationClosedMessage)} className={field} />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 text-sm font-semibold text-emerald-600 dark:text-emerald-300">Konten tambahan</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="topics">Topik</label>
            <textarea id="topics" name="topics" rows={3} defaultValue={val('topics', event?.topics?.join('\n'))} className={field} />
            <p className={hint}>Satu topik per baris.</p>
          </div>
          <div>
            <label className={label} htmlFor="benefits">Fasilitas &amp; benefit</label>
            <textarea id="benefits" name="benefits" rows={3} defaultValue={val('benefits', event?.benefits?.join('\n'))} className={field} />
            <p className={hint}>Satu benefit per baris.</p>
          </div>
        </div>
        <div>
          <label className={label} htmlFor="coverFile">Gambar sampul</label>
          {(preview || event?.coverImage) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview ?? event?.coverImage} alt="Pratinjau sampul" className="mt-1.5 h-40 w-auto rounded-lg border border-border object-cover" />
          )}
          <input id="coverFile" name="coverFile" type="file" accept=".jpg,.jpeg,image/jpeg" required={!event}
            onChange={(e) => {
              const f = e.target.files?.[0];
              setFileError('');
              if (!f) return setPreview(null);
              if (!/\.jpe?g$/i.test(f.name) || f.type !== 'image/jpeg') {
                e.target.value = '';
                setPreview(null);
                return setFileError('Hanya file JPG atau JPEG yang diperbolehkan.');
              }
              if (f.size > 4 * 1024 * 1024) {
                e.target.value = '';
                setPreview(null);
                return setFileError('Ukuran gambar maksimal 4 MB.');
              }
              setPreview({ url: URL.createObjectURL(f), nonce: state.nonce ?? 0 });
            }}
            className="mt-2 block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-emerald-500" />
          {fileError && <p className="mt-1 text-xs text-red-500">{fileError}</p>}
          <p className={hint}>
            Format JPG/JPEG, maksimal 4 MB.{event ? ' Kosongkan jika tidak ingin mengganti gambar.' : ''}
            {state.error && !event ? ' Pilih ulang gambar setelah ada kesalahan.' : ''}
          </p>
        </div>
      </fieldset>

      {state.error && <p role="alert" className="text-sm text-red-500">{state.error}</p>}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60">
          {pending ? 'Menyimpan…' : event ? 'Simpan perubahan' : 'Buat kegiatan'}
        </button>
        <Link href="/admin/kegiatan" className="text-sm text-muted-foreground hover:text-foreground">Batal</Link>
      </div>
    </form>
  );
}
