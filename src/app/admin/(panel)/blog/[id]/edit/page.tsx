import { notFound } from 'next/navigation';
import { getPostById } from '@/lib/posts-store';
import { PostForm } from '@/components/admin/post-form';

export const dynamic = 'force-dynamic';

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPostById(id);
  if (!post) notFound();
  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-2xl font-bold text-foreground">Edit artikel</h1>
      <PostForm post={post} />
    </div>
  );
}
