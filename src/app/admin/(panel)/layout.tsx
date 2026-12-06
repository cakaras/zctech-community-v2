import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { LayoutDashboard, FileText, CalendarCheck, LogOut, ExternalLink } from 'lucide-react';
import { requireAdmin } from '@/lib/session';
import { logoutAction } from '../actions';

// Halaman admin selalu dirender per permintaan (bergantung pada cookie login).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

const nav = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/blog', label: 'Blog', icon: FileText },
  { href: '/admin/kegiatan', label: 'Kegiatan', icon: CalendarCheck },
];

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      <aside className="border-b border-border bg-muted p-4 md:w-60 md:border-b-0 md:border-r">
        <p className="px-2 text-sm font-bold text-foreground">ZCTech Admin</p>
        <nav className="mt-4 flex gap-1 overflow-x-auto md:flex-col">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition hover:bg-background hover:text-foreground"
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition hover:bg-background hover:text-foreground"
          >
            <ExternalLink className="h-4 w-4" />
            Lihat Situs
          </Link>
        </nav>
        <form action={logoutAction} className="mt-4 md:mt-8">
          <button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition hover:bg-background hover:text-foreground">
            <LogOut className="h-4 w-4" />
            Keluar
          </button>
        </form>
      </aside>
      <div className="min-w-0 flex-1 p-4 sm:p-8">{children}</div>
    </div>
  );
}
