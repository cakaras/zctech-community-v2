'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { savePostAction, type FormState } from '@/app/admin/actions';
import type { Post } from '@/lib/types';

const field =
  'mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-emerald-500';

export function PostForm({ post }: { post?: Post }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePostAction, {});
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');
  const date = post ? post.publishedAt.slice(0, 10) : new Date().toISOString().slice(0, 10);

  return (
    <form action={action} className="space-y-5">
      {post && <input type="hidden" name="id" value={post.id} />}

      <div>
        <label className="text-sm font-medium text-foreground" htmlFor="title">Judul</label>
        <input id="title" name="title" required defaultValue={post?.title} className={field} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium text-foreground" htmlFor="slug">Slug (URL)</label>
          <input id="slug" name="slug" defaultValue={post?.slug} placeholder="kosongkan untuk otomatis dari judul" className={field} />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground" htmlFor="date">Tanggal terbit</label>
          <input id="date" name="date" type="date" required defaultValue={date} className={field} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium text-foreground" htmlFor="category">Kategori</label>
          <select id="category" name="category" defaultValue={post?.category ?? 'news'} className={field}>
            <option value="writeup">Writeup</option>
            <option value="tutorial">Tutorial</option>
            <option value="news">News</option>
            <option value="opinion">Opinion</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium text-foreground" htmlFor="author">Penulis</label>
          <input id="author" name="author" required defaultValue={post?.author} className={field} />
        </div>
      </div>

      <div>
        <label className="text-sm font-medium text-foreground" htmlFor="coverFile">Gambar sampul</label>
        {(preview || post?.coverImage) && (
          <img
            src={preview ?? post?.coverImage}
            alt="Pratinjau sampul"
            className="mt-1.5 h-40 w-auto rounded-lg border border-border object-cover"
          />
        )}
        <input
          id="coverFile"
          name="coverFile"
          type="file"
          accept=".jpg,.jpeg,image/jpeg"
          required={!post}
          onChange={(e) => {
            const f = e.target.files?.[0];
            setFileError('');
            if (!f) return setPreview(null);
            if (!/\.jpe?g$/i.test(f.name) || f.type !== 'image/jpeg') {
              e.target.value = '';
              setPreview(null);
              return setFileError('Hanya file JPG atau JPEG yang diperbolehkan.');
            }
            if (f.size > 4 * 1024 * 1024) {
              e.target.value = '';
              setPreview(null);
              return setFileError('Ukuran gambar maksimal 4 MB.');
            }
            setPreview(URL.createObjectURL(f));
          }}
          className="mt-2 block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-emerald-500"
        />
        {fileError && <p className="mt-1 text-xs text-red-500">{fileError}</p>}
        <p className="mt-1 text-xs text-muted-foreground">
          Format JPG/JPEG, maksimal 4 MB.{post ? ' Kosongkan jika tidak ingin mengganti gambar.' : ''}
        </p>
      </div>

      <div>
        <label className="text-sm font-medium text-foreground" htmlFor="tags">Tag</label>
        <input id="tags" name="tags" defaultValue={post?.tags.join(', ')} placeholder="bug bounty, career" className={field} />
      </div>

      <div>
        <label className="text-sm font-medium text-foreground" htmlFor="excerpt">Ringkasan</label>
        <textarea id="excerpt" name="excerpt" required rows={2} defaultValue={post?.excerpt} className={field} />
      </div>

      <div>
        <label className="text-sm font-medium text-foreground" htmlFor="content">Isi artikel</label>
        <textarea id="content" name="content" required rows={14} defaultValue={post?.content} className={`${field} font-mono`} />
        <p className="mt-1 text-xs text-muted-foreground">Pisahkan paragraf dengan satu baris kosong. Waktu baca dihitung otomatis.</p>
      </div>

      {state.error && <p role="alert" className="text-sm text-red-500">{state.error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
        >
          {pending ? 'Menyimpan…' : 'Simpan'}
        </button>
        <Link href="/admin/blog" className="text-sm text-muted-foreground hover:text-foreground">Batal</Link>
      </div>
    </form>
  );
}
