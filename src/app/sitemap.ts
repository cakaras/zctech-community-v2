import { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/content';
import { getEvents } from '@/lib/events-store';
import { getPosts } from '@/lib/posts-store';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, events] = await Promise.all([getPosts(), getEvents()]);
  const base = siteConfig.url;

  const routes = ['', '/about', '/events', '/blog', '/leaderboard'].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: path === '' ? 1 : 0.8,
  }));

  const eventRoutes = events.map((e) => ({
    url: `${base}/events/${e.slug}`,
    lastModified: new Date(e.eventDate),
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));

  const postRoutes = posts.map((p) => ({
    url: `${base}/blog/${p.slug}`,
    lastModified: new Date(p.publishedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  return [...routes, ...eventRoutes, ...postRoutes];
}
