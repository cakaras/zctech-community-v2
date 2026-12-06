import Link from 'next/link';
import { getPosts } from '@/lib/posts-store';
import { formatEventDateWITA } from '@/lib/date';
import { deletePostAction } from '../../actions';
import { DeleteButton } from '@/components/admin/delete-button';

export const dynamic = 'force-dynamic';

export default async function AdminBlogPage() {
  const posts = await getPosts();
  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Blog</h1>
          <p className="mt-1 text-sm text-muted-foreground">{posts.length} artikel</p>
        </div>
        <Link href="/admin/blog/new" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500">
          Artikel baru
        </Link>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-muted">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-5 py-3.5 font-semibold">Judul</th>
              <th className="px-5 py-3.5 font-semibold">Kategori</th>
              <th className="px-5 py-3.5 font-semibold">Tanggal</th>
              <th className="px-5 py-3.5 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-5 py-3.5">
                  <Link href={`/blog/${p.slug}`} target="_blank" className="font-medium text-foreground hover:text-emerald-500">{p.title}</Link>
                  <p className="text-xs text-muted-foreground">/{p.slug}</p>
                </td>
                <td className="px-5 py-3.5 capitalize text-muted-foreground">{p.category}</td>
                <td className="px-5 py-3.5 text-muted-foreground">{formatEventDateWITA(p.publishedAt, 'long')}</td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-4">
                    <Link href={`/admin/blog/${p.id}/edit`} className="text-emerald-600 hover:underline dark:text-emerald-300">Edit</Link>
                    <form action={deletePostAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <DeleteButton title={p.title} />
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {posts.length === 0 && (
              <tr><td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">Belum ada artikel.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
