import Link from 'next/link';
import { MapPin, CalendarDays, ChevronRight, Plus } from 'lucide-react';
import { getRegistrations } from '@/lib/db';
import { getEventEffectiveStatus } from '@/lib/content';
import { getEvents } from '@/lib/events-store';
import { summarizeEvents, registrationsByMonth, pctChange } from '@/lib/event-stats';
import { formatEventFullDateWITA } from '@/lib/date';
import { AreaChart, ChartCard, ColumnChart, DeltaBadge } from '@/components/admin/charts';

export const dynamic = 'force-dynamic';

const STATUS = {
  upcoming: { label: 'Akan datang', cls: 'bg-sky-500/15 text-sky-600 dark:text-sky-400' },
  ongoing: { label: 'Berlangsung', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  completed: { label: 'Selesai', cls: 'bg-border text-muted-foreground' },
} as const;

export default async function AdminKegiatanPage() {
  const [regs, events] = await Promise.all([getRegistrations(), getEvents()]);
  const summaries = summarizeEvents(events, regs);
  const monthly = registrationsByMonth(regs, 6);

  const total = regs.length;
  const attended = regs.filter((r) => r.status === 'attended').length;
  const rate = total ? Math.round((attended / total) * 100) : 0;
  const thisMonth = monthly[monthly.length - 1]?.value ?? 0;
  const lastMonth = monthly[monthly.length - 2]?.value ?? 0;

  const cards = [
    { label: 'Total kegiatan', value: events.length, note: null as React.ReactNode },
    { label: 'Total pendaftar', value: total, note: null },
    { label: 'Tingkat kehadiran', value: `${rate}%`, note: <span className="text-xs text-muted-foreground">{attended} dari {total} hadir</span> },
    { label: 'Pendaftar bulan ini', value: thisMonth, note: <DeltaBadge delta={pctChange(thisMonth, lastMonth)} suffix=" vs bulan lalu" /> },
  ];

  // daftar terbaru di atas
  const list = [...summaries].reverse();

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Kegiatan</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola kegiatan, pantau pendaftar, dan catat kehadiran lewat scan QR tiket.
          </p>
        </div>
        <Link href="/admin/kegiatan/new" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500">
          <Plus className="h-4 w-4" /> Tambah kegiatan
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-border bg-muted p-5">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">{c.value}</p>
            {c.note && <div className="mt-1">{c.note}</div>}
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Tren pendaftar per bulan" subtitle="6 bulan terakhir, berdasarkan waktu pendaftaran (WITA)">
          <AreaChart data={monthly} />
        </ChartCard>
        <ChartCard title="Perbandingan antar kegiatan" subtitle="Urut dari kegiatan terlama ke terbaru">
          <ColumnChart
            aName="Pendaftar"
            bName="Hadir"
            data={summaries.map((s) => ({ label: s.event.title, a: s.registered, b: s.attended }))}
          />
        </ChartCard>
      </div>

      <h2 className="mt-8 text-lg font-semibold text-foreground">Daftar kegiatan</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {list.map((s) => {
          const st = STATUS[getEventEffectiveStatus(s.event)];
          const quota = s.event.maxParticipants;
          return (
            <Link
              key={s.event.slug}
              href={`/admin/kegiatan/${encodeURIComponent(s.event.slug)}`}
              className="group rounded-2xl border border-border bg-muted p-5 transition hover:border-emerald-500/40"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold leading-snug text-foreground">{s.event.title}</h3>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
              </div>
              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{formatEventFullDateWITA(s.event.eventDate)}</p>
                <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{s.event.location}</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-background p-2.5">
                  <p className="text-xl font-bold tabular-nums text-foreground">{s.registered}{quota ? <span className="text-xs font-normal text-muted-foreground"> /{quota}</span> : null}</p>
                  <p className="text-[11px] text-muted-foreground">Pendaftar</p>
                </div>
                <div className="rounded-xl bg-background p-2.5">
                  <p className="text-xl font-bold tabular-nums text-foreground">{s.attended}</p>
                  <p className="text-[11px] text-muted-foreground">Hadir</p>
                </div>
                <div className="rounded-xl bg-background p-2.5">
                  <p className="text-xl font-bold tabular-nums text-foreground">{s.rate}%</p>
                  <p className="text-[11px] text-muted-foreground">Kehadiran</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-muted-foreground">
                  Pendaftar vs kegiatan sebelumnya <DeltaBadge delta={s.delta} />
                </span>
                <span className="flex items-center gap-0.5 font-medium text-emerald-600 group-hover:underline dark:text-emerald-300">
                  Peserta &amp; QR <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
        {list.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Belum ada kegiatan. <Link href="/admin/kegiatan/new" className="text-emerald-600 hover:underline dark:text-emerald-300">Tambah kegiatan pertama</Link>.
          </p>
        )}
      </div>
    </div>
  );
}
