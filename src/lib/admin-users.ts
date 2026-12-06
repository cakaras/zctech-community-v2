import { query } from './pg';
import { DUMMY_HASH, verifyPassword } from './password';

export type AdminUser = { id: string; username: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function findAdminById(id: string): Promise<AdminUser | null> {
  if (!UUID_RE.test(id)) return null;
  const { rows } = await query<AdminUser>('SELECT id, username FROM admin_users WHERE id = $1', [id]);
  return rows[0] ?? null;
}

/** Cek username + password. Selalu menghitung hash agar waktu respons sama baik user ada maupun tidak. */
export async function verifyLogin(username: string, password: string): Promise<AdminUser | null> {
  const { rows } = await query<AdminUser & { password_hash: string }>(
    'SELECT id, username, password_hash FROM admin_users WHERE lower(username) = lower($1)',
    [username]
  );
  const row = rows[0];
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  return row && ok ? { id: row.id, username: row.username } : null;
}
