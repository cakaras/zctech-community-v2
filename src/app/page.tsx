import HeroParallax from '@/components/ui/hero-parallax';
import { ScrollBackdrop } from '@/components/ui/scroll-backdrop';
import { ScrollBackdropNetwork } from '@/components/ui/scroll-backdrop-network';
import FeatureCards from '@/components/ui/feature-cards';
import { SkiperGallery } from '@/components/sections/skiper-gallery';
import { UpcomingEvents } from '@/components/sections/upcoming-events';
import { LatestBlog } from '@/components/sections/latest-blog';
import { CommunityVoices } from '@/components/sections/community-voices';
import { DiscordCTA } from '@/components/sections/discord-cta';
import { JsonLd } from '@/components/shared/json-ld';
import { siteConfig } from '@/lib/content';
import { getPosts } from '@/lib/posts-store';
import { getEvents } from '@/lib/events-store';

// Data artikel dibaca dari database, jadi halaman dirender saat ada permintaan (bukan saat build).
export const dynamic = 'force-dynamic';

export default async function Home() {
  const [allPosts, events] = await Promise.all([getPosts(), getEvents()]);
  const latestPosts = allPosts.slice(0, 3);
  return (
    <>
      <JsonLd
        schema={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: siteConfig.name,
          description: siteConfig.description,
          url: siteConfig.url,
          sameAs: Object.values(siteConfig.socials),
        }}
      />
      <HeroParallax />
      <ScrollBackdrop>
        <FeatureCards />
        <SkiperGallery />
      </ScrollBackdrop>
      <UpcomingEvents events={events} />
      <ScrollBackdropNetwork>
        <LatestBlog posts={latestPosts} />
        <CommunityVoices />
        <DiscordCTA />
      </ScrollBackdropNetwork>
    </>
  );
}
