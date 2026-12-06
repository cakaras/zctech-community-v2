import { NAME_RE, publicObjectUrl, readUpload } from '@/lib/uploads';

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!NAME_RE.test(name)) return new Response('Not found', { status: 404 });

  // Bucket publik: arahkan langsung ke MinIO supaya web server tidak ikut mengalirkan gambar.
  const direct = publicObjectUrl(name);
  if (direct) {
    return new Response(null, {
      status: 302,
      headers: { Location: direct, 'Cache-Control': 'public, max-age=86400' },
    });
  }

  const data = await readUpload(name);
  if (!data) return new Response('Not found', { status: 404 });
  return new Response(data as BodyInit, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
