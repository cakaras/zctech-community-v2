import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/session';
import { siteConfig } from '@/lib/content';
import { LoginForm } from './login-form';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Masuk Admin', robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect('/admin');
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-muted p-8">
        <img src="/logo.png" alt={siteConfig.name} className="h-10 w-auto object-contain" />
        <h1 className="mt-6 text-xl font-bold text-foreground">Masuk ke Admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">Gunakan akun admin untuk mengelola konten.</p>
        <LoginForm />
      </div>
    </div>
  );
}
