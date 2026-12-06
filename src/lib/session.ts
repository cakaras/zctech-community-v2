import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { findAdminById, type AdminUser } from './admin-users';

const COOKIE = 'zct_admin';
const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

function secret(): string | null {
  const s = process.env.SESSION_SECRET;
  return s && s.length >= 16 ? s : null;
}

function sign(payload: string, key: string) {
  return createHmac('sha256', key).update(payload).digest('base64url');
}

export function sessionConfigured(): boolean {
  return secret() !== null;
}

export async function createSession(userId: string) {
  const key = secret();
  if (!key) throw new Error('SESSION_SECRET belum diatur');
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: Date.now() + TTL_SECONDS * 1000 })).toString('base64url');
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${sign(payload, key)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
    path: '/',
    maxAge: TTL_SECONDS,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Admin yang sedang login, atau null. Tanda tangan dicek, lalu akunnya dicek masih ada di database. */
export async function currentAdmin(): Promise<AdminUser | null> {
  const jar = await cookies(); // dibaca lebih dulu agar halaman admin tak pernah di-prerender saat build
  const key = secret();
  if (!key) return null;
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(payload, key));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (typeof uid !== 'string' || typeof exp !== 'number' || exp <= Date.now()) return null;
    return await findAdminById(uid); // akun yang dihapus otomatis kehilangan akses
  } catch {
    return null;
  }
}

export async function isAdmin(): Promise<boolean> {
  return (await currentAdmin()) !== null;
}

/** Panggil di setiap halaman admin dan setiap server action yang mengubah data. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin/login');
  return admin;
}
