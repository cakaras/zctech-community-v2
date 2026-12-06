import { PostForm } from '@/components/admin/post-form';

export default function NewPostPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-2xl font-bold text-foreground">Artikel baru</h1>
      <PostForm />
    </div>
  );
}
