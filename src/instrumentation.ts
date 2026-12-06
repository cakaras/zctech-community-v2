// Dijalankan sekali saat server Next.js menyala (tidak saat build).
// Menyiapkan skema database + akun admin awal, dan bucket MinIO. Kegagalan di sini tidak
// mematikan server: koneksi dicoba lagi otomatis saat ada permintaan pertama.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  if (!process.env.DATABASE_URL) {
    console.warn('[startup] DATABASE_URL belum diatur: fitur yang butuh database tidak akan berfungsi.');
  } else {
    const { ensureSchema } = await import('./lib/pg');
    for (let attempt = 1; attempt <= 10; attempt++) {
      try {
        await ensureSchema();
        console.log('[startup] database siap');
        break;
      } catch (err) {
        console.error(`[startup] database belum siap (percobaan ${attempt}/10):`, (err as Error).message);
        if (attempt === 10) break;
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }

  const { storageMode, ensureBucket } = await import('./lib/uploads');
  if (storageMode() === 's3') {
    try {
      await ensureBucket();
      console.log('[startup] bucket MinIO siap');
    } catch (err) {
      console.error('[startup] MinIO belum siap, akan dicoba lagi saat upload:', (err as Error).message);
    }
  } else {
    console.log('[startup] penyimpanan upload: disk lokal (data/uploads)');
  }
}
