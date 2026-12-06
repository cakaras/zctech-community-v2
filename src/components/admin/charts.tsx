// Grafik SVG/CSS murni (server component), tanpa dependensi tambahan.

export function ChartCard({ title, subtitle, children, className = '' }: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-border bg-muted p-5 ${className}`}>
      <h2 className="font-semibold text-foreground">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

export type BarDatum = { label: string; value: number };

/** Batang horizontal dengan label + angka. */
export function HBarChart({ data, empty = 'Belum ada data.' }: { data: BarDatum[]; empty?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label}>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate text-foreground">{d.label}</span>
            <span className="tabular-nums text-muted-foreground">{d.value}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Grafik area/garis untuk deret waktu. */
export function AreaChart({ data }: { data: BarDatum[] }) {
  const W = 600, H = 180, padX = 8, padTop = 12, padBottom = 4;
  const peak = Math.max(0, ...data.map((d) => d.value));
  const max = Math.max(1, peak);
  const step = data.length > 1 ? (W - padX * 2) / (data.length - 1) : 0;
  const pts = data.map((d, i) => [padX + i * step, padTop + (1 - d.value / max) * (H - padTop - padBottom)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = pts.length ? `${line} L${pts[pts.length - 1][0].toFixed(1)},${H} L${pts[0][0].toFixed(1)},${H} Z` : '';
  const total = data.reduce((a, d) => a + d.value, 0);
  const first = data[0]?.label, last = data[data.length - 1]?.label;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full text-emerald-500" role="img"
        aria-label={`Pendaftar per hari, total ${total}`} preserveAspectRatio="none">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={padTop + f * (H - padTop - padBottom)} y2={padTop + f * (H - padTop - padBottom)}
            stroke="currentColor" className="text-border" strokeDasharray="3 4" strokeWidth="1" />
        ))}
        <path d={area} fill="currentColor" fillOpacity="0.15" />
        <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
        <span>{first}</span>
        <span>Puncak {peak}</span>
        <span>{last}</span>
      </div>
    </div>
  );
}

/** Donut dengan legenda. */
export function DonutChart({ data, centerLabel }: { data: (BarDatum & { color: string })[]; centerLabel: string }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const r = 15.9155; // keliling = 100
  let offset = 25; // mulai dari atas
  return (
    <div className="flex items-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 36 36" className="h-full w-full" role="img" aria-label={data.map((d) => `${d.label} ${d.value}`).join(', ')}>
          <circle cx="18" cy="18" r={r} fill="none" stroke="currentColor" className="text-border" strokeWidth="4" />
          {total > 0 && data.map((d) => {
            const len = (d.value / total) * 100;
            const el = (
              <circle key={d.label} cx="18" cy="18" r={r} fill="none" stroke={d.color} strokeWidth="4"
                strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={offset} />
            );
            offset -= len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-foreground">{total}</span>
          <span className="text-[11px] text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
            <span className="text-foreground">{d.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {d.value}{total > 0 && ` (${Math.round((d.value / total) * 100)}%)`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Kolom berkelompok: dua deret (mis. pendaftar vs hadir) per kategori. */
export function ColumnChart({ data, aName, bName }: {
  data: { label: string; a: number; b: number }[];
  aName: string;
  bName: string;
}) {
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  if (data.length === 0) return <p className="text-sm text-muted-foreground">Belum ada kegiatan.</p>;
  return (
    <div>
      <div className="flex h-44 items-end gap-3 overflow-x-auto border-b border-border pb-px">
        {data.map((d) => (
          <div key={d.label} className="flex h-full min-w-14 flex-1 items-end justify-center gap-1" title={`${d.label}: ${d.a} ${aName}, ${d.b} ${bName}`}>
            <div className="flex h-full w-4 flex-col justify-end">
              <span className="mb-0.5 text-center text-[10px] tabular-nums text-muted-foreground">{d.a}</span>
              <div className="rounded-t bg-emerald-500" style={{ height: `${(d.a / max) * 80}%`, minHeight: d.a ? 2 : 0 }} />
            </div>
            <div className="flex h-full w-4 flex-col justify-end">
              <span className="mb-0.5 text-center text-[10px] tabular-nums text-muted-foreground">{d.b}</span>
              <div className="rounded-t bg-sky-500" style={{ height: `${(d.b / max) * 80}%`, minHeight: d.b ? 2 : 0 }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-3 overflow-x-auto">
        {data.map((d) => (
          <span key={d.label} className="min-w-14 flex-1 truncate text-center text-[10px] text-muted-foreground" title={d.label}>{d.label}</span>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />{aName}</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-sky-500" />{bName}</span>
      </div>
    </div>
  );
}

/** Lencana naik/turun. delta null = tidak ada pembanding. */
export function DeltaBadge({ delta, suffix = '' }: { delta: number | null; suffix?: string }) {
  if (delta === null) return <span className="text-xs text-muted-foreground">—</span>;
  const up = delta > 0, down = delta < 0;
  const cls = up ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : down ? 'bg-red-500/15 text-red-600 dark:text-red-400' : 'bg-border text-muted-foreground';
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${cls}`}>
      {up ? '▲ +' : down ? '▼ ' : '● '}{delta}%{suffix}
    </span>
  );
}
