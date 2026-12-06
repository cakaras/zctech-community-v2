'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createSession, destroySession, requireAdmin, sessionConfigured } from '@/lib/session';
import { verifyLogin } from '@/lib/admin-users';
import { deletePost, getPostById, savePost } from '@/lib/posts-store';
import { deleteUpload, saveJpeg } from '@/lib/uploads';
import type { Post } from '@/lib/types';

export type FormState = { error?: string };

/* ---------- login ---------- */

const attempts = new Map<string, { count: number; first: number }>();
const WINDOW = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export async function loginAction(_: FormState, formData: FormData): Promise<FormState> {
  if (!sessionConfigured()) {
    return { error: 'Admin belum dikonfigurasi. Atur SESSION_SECRET (minimal 16 karakter).' };
  }
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && now - rec.first < WINDOW && rec.count >= MAX_ATTEMPTS) {
    return { error: 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.' };
  }

  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  let user;
  try {
    user = await verifyLogin(username, password);
  } catch (err) {
    console.error('[login] database tidak dapat dihubungi', err);
    return { error: 'Tidak dapat menghubungi database. Coba lagi sebentar lagi.' };
  }
  if (!user) {
    const fresh = !rec || now - rec.first >= WINDOW;
    attempts.set(ip, { count: fresh ? 1 : rec.count + 1, first: fresh ? now : rec.first });
    await new Promise((r) => setTimeout(r, 600));
    return { error: 'Username atau password salah.' };
  }

  attempts.delete(ip);
  await createSession(user.id);
  redirect('/admin');
}

export async function logoutAction() {
  await destroySession();
  redirect('/admin/login');
}

/* ---------- blog ---------- */

const CATEGORIES: Post['category'][] = ['writeup', 'tutorial', 'news', 'opinion'];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function savePostAction(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const str = (k: string) => String(formData.get(k) ?? '').trim();
  const id = str('id');
  const title = str('title');
  const excerpt = str('excerpt');
  const content = str('content');
  const author = str('author');
  const category = str('category') as Post['category'];
  const date = str('date');
  const slug = str('slug') || slugify(title);
  const tags = str('tags')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (!title) return { error: 'Judul wajib diisi.' };
  if (!excerpt) return { error: 'Ringkasan wajib diisi.' };
  if (!content) return { error: 'Isi artikel wajib diisi.' };
  if (!author) return { error: 'Penulis wajib diisi.' };
  if (!CATEGORIES.includes(category)) return { error: 'Kategori tidak valid.' };
  if (!SLUG_RE.test(slug)) return { error: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'Tanggal tidak valid.' };

  const existing = id ? await getPostById(id) : null;

  // gambar sampul: file baru bila diunggah, kalau tidak pakai yang lama
  const file = formData.get('coverFile');
  let coverImage = existing?.coverImage ?? '';
  let uploadedNew = false;
  if (file instanceof File && file.size > 0) {
    const up = await saveJpeg(file);
    if ('error' in up) return { error: up.error };
    coverImage = up.url;
    uploadedNew = true;
  }
  if (!coverImage) return { error: 'Gambar sampul wajib diunggah (JPG/JPEG).' };
  const post: Post = {
    id: existing?.id ?? crypto.randomUUID(),
    slug,
    title,
    excerpt,
    content,
    coverImage,
    category,
    tags,
    author,
    publishedAt: `${date}T08:00:00+08:00`,
    readingTime: Math.max(1, Math.round(content.split(/\s+/).length / 200)),
  };

  const res = await savePost(post);
  if ('error' in res) {
    if (uploadedNew) await deleteUpload(coverImage); // jangan tinggalkan file yatim
    return { error: res.error };
  }
  if (uploadedNew && existing) await deleteUpload(existing.coverImage);

  revalidatePath('/admin/blog');
  revalidatePath('/blog');
  revalidatePath('/');
  redirect('/admin/blog');
}

export async function deletePostAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const existing = await getPostById(id);
  if (!existing) return;
  await deletePost(id);
  await deleteUpload(existing.coverImage);
  revalidatePath('/admin/blog');
  revalidatePath('/blog');
  revalidatePath('/');
}
