import Link from 'next/link';
import { getPosts } from '@/lib/posts-store';
import { getRegistrations } from '@/lib/db';
import { getEvents } from '@/lib/events-store';
import { AreaChart, ChartCard, DonutChart, HBarChart } from '@/components/admin/charts';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const [posts, regs, events] = await Promise.all([getPosts(), getRegistrations(), getEvents()]);
  const attended = regs.filter((r) => r.status === 'attended').length;

  // Pendaftar per hari (14 hari terakhir, zona waktu lokal server)
  const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const counts = new Map<string, number>();
  for (const r of regs) {
    const k = dayKey(new Date(r.createdAt));
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const daily = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    return { label: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }), value: counts.get(dayKey(d)) ?? 0 };
  });

  const tally = (items: string[]) =>
    Object.entries(items.reduce<Record<string, number>>((a, k) => ((a[k] = (a[k] ?? 0) + 1), a), {}))
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  const perEvent = tally(regs.map((r) => r.eventTitle)).slice(0, 6);
  const perCategory = tally(posts.map((p) => p.category));
  const statusLabel = { upcoming: 'Akan datang', ongoing: 'Berlangsung', completed: 'Selesai' } as const;
  const perStatus = tally(events.map((e) => statusLabel[e.status]));

  const stats = [
    { label: 'Artikel blog', value: posts.length, href: '/admin/blog' },
    { label: 'Kegiatan', value: events.length, href: '/admin/kegiatan' },
    { label: 'Pendaftar kegiatan', value: regs.length, href: '/admin/kegiatan' },
    { label: 'Sudah hadir', value: attended, href: '/admin/kegiatan' },
  ];

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
      <p className="mt-1 text-sm text-muted-foreground">Ringkasan konten dan kegiatan ZCTech.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <div className="rounded-2xl border border-border bg-muted p-5 transition hover:border-emerald-500/40">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">{s.value}</p>
            </div>
          );
          return s.href ? <Link key={s.label} href={s.href}>{body}</Link> : <div key={s.label}>{body}</div>;
        })}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Pendaftar 14 hari terakhir" subtitle="Jumlah pendaftaran kegiatan per hari" className="lg:col-span-2">
          <AreaChart data={daily} />
        </ChartCard>
        <ChartCard title="Kehadiran" subtitle="Status check-in pendaftar">
          <DonutChart
            centerLabel="pendaftar"
            data={[
              { label: 'Sudah hadir', value: attended, color: '#10b981' },
              { label: 'Belum hadir', value: regs.length - attended, color: '#94a3b8' },
            ]}
          />
        </ChartCard>
        <ChartCard title="Pendaftar per kegiatan" className="lg:col-span-2">
          <HBarChart data={perEvent} empty="Belum ada pendaftar." />
        </ChartCard>
        <ChartCard title="Artikel per kategori">
          <HBarChart data={perCategory} empty="Belum ada artikel." />
        </ChartCard>
        <ChartCard title="Kegiatan per status" className="lg:col-span-3">
          <HBarChart data={perStatus} />
        </ChartCard>
      </div>
    </div>
  );
}
