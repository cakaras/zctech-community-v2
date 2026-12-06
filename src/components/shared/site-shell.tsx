'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from './navbar';
import { LaunchReveal } from './launch-reveal';
import { EventPopup } from './event-popup';

// Halaman /admin memakai tampilannya sendiri, tanpa navbar, footer, dan popup situs.
export function SiteShell({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith('/admin')) return <>{children}</>;
  return (
    <>
      <LaunchReveal />
      <Navbar />
      <main className="pt-16">{children}</main>
      {footer}
      {!pathname.startsWith('/absen') && <EventPopup />}
    </>
  );
}
