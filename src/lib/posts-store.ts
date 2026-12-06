import { query } from './pg';
import type { Post } from './types';

type Row = {
  id: string; slug: string; title: string; excerpt: string; content: string; cover_image: string;
  category: Post['category']; tags: string[]; author: string; published_at: Date; reading_time: number;
};

function toPost(r: Row): Post {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    content: r.content,
    coverImage: r.cover_image,
    category: r.category,
    tags: r.tags,
    author: r.author,
    publishedAt: r.published_at.toISOString(),
    readingTime: r.reading_time,
  };
}

export async function getPosts(): Promise<Post[]> {
  const { rows } = await query<Row>('SELECT * FROM posts ORDER BY published_at DESC, id');
  return rows.map(toPost);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const { rows } = await query<Row>('SELECT * FROM posts WHERE slug = $1', [slug]);
  return rows[0] ? toPost(rows[0]) : null;
}

export async function getPostById(id: string): Promise<Post | null> {
  const { rows } = await query<Row>('SELECT * FROM posts WHERE id = $1', [id]);
  return rows[0] ? toPost(rows[0]) : null;
}

export async function savePost(post: Post): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await query(
      `INSERT INTO posts (id, slug, title, excerpt, content, cover_image, category, tags, author, published_at, reading_time, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, now())
       ON CONFLICT (id) DO UPDATE SET
         slug = EXCLUDED.slug, title = EXCLUDED.title, excerpt = EXCLUDED.excerpt, content = EXCLUDED.content,
         cover_image = EXCLUDED.cover_image, category = EXCLUDED.category, tags = EXCLUDED.tags,
         author = EXCLUDED.author, published_at = EXCLUDED.published_at, reading_time = EXCLUDED.reading_time,
         updated_at = now()`,
      [post.id, post.slug, post.title, post.excerpt, post.content, post.coverImage, post.category,
       post.tags, post.author, post.publishedAt, post.readingTime]
    );
    return { ok: true };
  } catch (err) {
    // 23505 = unique_violation (slug sudah dipakai artikel lain)
    if ((err as { code?: string }).code === '23505') return { ok: false, error: 'Slug sudah dipakai artikel lain.' };
    throw err;
  }
}

export async function deletePost(id: string): Promise<void> {
  await query('DELETE FROM posts WHERE id = $1', [id]);
}
