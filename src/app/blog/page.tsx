import type { Metadata } from 'next';
import { BlogList } from './blog-list';
import { JsonLd } from '@/components/shared/json-ld';
import { Reveal } from '@/components/ui/reveal';
import { PageBackdrop } from '@/components/ui/page-backdrop';
import { siteConfig } from '@/lib/content';
import { getPosts } from '@/lib/posts-store';

export const metadata: Metadata = {
  title: 'Blog',
  description: `Artikel, tutorial, writeup, dan opini dari komunitas ${siteConfig.name}.`,
  openGraph: { images: ['/kegiatan/img-04.jpg'] },
};

export const dynamic = 'force-dynamic';

export default async function BlogPage() {
  const posts = await getPosts();
  return (
    <PageBackdrop variant="blog">
      <JsonLd
        schema={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Blog ZCTech',
          url: `${siteConfig.url}/blog`,
          description: 'Artikel komunitas ZCTech Community',
        }}
      />

      <section className="w-full px-4 pb-12 pt-32 text-center sm:px-6 lg:px-8">
        <Reveal direction="zoom"><span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">Blog Komunitas</span></Reveal>
        <Reveal direction="blur" delay={0.1}>
          <h1 className="mx-auto mt-3 max-w-3xl text-4xl font-extrabold text-foreground sm:text-5xl">
            Artikel & Opini
          </h1>
        </Reveal>
        <Reveal delay={0.2}>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Berbagi pengetahuan seputar cybersecurity, programming, dan tren teknologi.
          </p>
        </Reveal>
      </section>

      <BlogList posts={posts} />
    </PageBackdrop>
  );
}
