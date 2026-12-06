import type { Metadata } from 'next';
import { Trophy, ExternalLink } from 'lucide-react';
import { Reveal } from '@/components/ui/reveal';
import { siteConfig } from '@/lib/content';
import { CTF_URL, getLeaderboard, isSampleData, type CtfPlayer } from '@/lib/leaderboard';

export const metadata: Metadata = {
  title: 'Leaderboard CTF',
  description: `Peringkat peserta CTF ${siteConfig.name}.`,
};

const TOP = 10;
const BOTTOM = 3;

const podiumStyle: Record<number, string> = {
  1: 'text-amber-500',
  2: 'text-slate-400',
  3: 'text-orange-600',
};

function Row({ p }: { p: CtfPlayer }) {
  return (
    <tr className="border-t border-border">
      <td className="px-5 py-3.5 tabular-nums text-muted-foreground">#{p.rank}</td>
      <td className="px-5 py-3.5 font-medium text-foreground">{p.name}</td>
      <td className="px-5 py-3.5 text-right tabular-nums text-muted-foreground">{p.solves}</td>
      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-foreground">
        {p.points.toLocaleString('id-ID')}
      </td>
    </tr>
  );
}

export default async function LeaderboardPage() {
  const players = await getLeaderboard();
  const podium = players.slice(0, 3);
  const middle = players.slice(3, TOP);
  const bottom = players.length > TOP ? players.slice(-Math.min(BOTTOM, players.length - TOP)) : [];
  const hidden = players.length - TOP - bottom.length;

  return (
    <div className="relative isolate">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(ellipse_70%_100%_at_50%_0%,rgba(148,163,184,0.12),transparent_72%)]" />
      <section className="w-full px-4 pb-10 pt-32 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <Reveal direction="left">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">Leaderboard</span>
          </Reveal>
          <Reveal direction="blur" delay={0.1}>
            <h1 className="mt-2 text-4xl font-bold text-foreground sm:text-5xl">Peringkat CTF ZCTech</h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-4 max-w-2xl text-muted-foreground">
              Peserta dengan poin tertinggi dari kompetisi Capture The Flag komunitas.
            </p>
          </Reveal>
          {isSampleData && (
            <Reveal delay={0.3}>
              <p className="mt-5 inline-block rounded-lg border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
                Data contoh. Peringkat asli akan terhubung ke {CTF_URL.replace('https://', '')}.
              </p>
            </Reveal>
          )}
        </div>
      </section>

      <section className="w-full px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-8">
          <div className="grid gap-4 sm:grid-cols-3">
            {podium.map((p, i) => (
              <Reveal key={p.rank} delay={i * 0.1}>
                <div className="rounded-2xl border border-border bg-muted p-6">
                  <div className="flex items-center justify-between">
                    <Trophy className={`h-5 w-5 ${podiumStyle[p.rank]}`} />
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Peringkat {p.rank}</span>
                  </div>
                  <h2 className="mt-4 text-xl font-bold text-foreground">{p.name}</h2>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-300">
                    {p.points.toLocaleString('id-ID')}
                    <span className="ml-1 text-sm font-medium text-muted-foreground">poin</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{p.solves} soal terselesaikan</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="overflow-hidden rounded-2xl border border-border bg-muted">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3.5 font-semibold">Rank</th>
                    <th className="px-5 py-3.5 font-semibold">Peserta</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Solves</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Poin</th>
                  </tr>
                </thead>
                <tbody>
                  {middle.map((p) => (
                    <Row key={p.rank} p={p} />
                  ))}
                  {bottom.length > 0 && hidden > 0 && (
                    <tr className="border-t border-border">
                      <td colSpan={4} className="px-5 py-3 text-center text-xs text-muted-foreground">
                        {hidden} peserta lainnya
                      </td>
                    </tr>
                  )}
                  {bottom.map((p) => (
                    <Row key={p.rank} p={p} />
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>

          <Reveal>
            <a
              href={CTF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-emerald-500"
            >
              Buka platform CTF
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
