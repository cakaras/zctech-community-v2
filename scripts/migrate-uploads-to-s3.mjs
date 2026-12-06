// Pindahkan file upload lama dari data/uploads/ ke bucket MinIO/S3.
// Jalankan:  node --env-file=.env.local scripts/migrate-uploads-to-s3.mjs [--delete-local]
// Aman diulang: objek yang sudah ada di bucket dilewati.
import fs from 'node:fs';
import path from 'node:path';
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY } = process.env;
if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY || !S3_SECRET_KEY) {
  console.error('S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY harus diisi di .env.local');
  process.exit(1);
}
const deleteLocal = process.argv.includes('--delete-local');
const dir = path.join(process.cwd(), 'data', 'uploads');
const NAME_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;

const client = new S3Client({
  endpoint: S3_ENDPOINT,
  region: process.env.S3_REGION || 'us-east-1',
  credentials: { accessKeyId: S3_ACCESS_KEY, secretAccessKey: S3_SECRET_KEY },
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false',
});

const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => NAME_RE.test(n)) : [];
let moved = 0, skipped = 0, failed = 0;

for (const name of files) {
  const Key = `uploads/${name}`;
  try {
    let exists = false;
    try {
      await client.send(new HeadObjectCommand({ Bucket: S3_BUCKET, Key }));
      exists = true;
    } catch {
      /* belum ada di bucket */
    }
    if (exists) {
      skipped++;
    } else {
      await client.send(
        new PutObjectCommand({
          Bucket: S3_BUCKET,
          Key,
          Body: fs.readFileSync(path.join(dir, name)),
          ContentType: 'image/jpeg',
          CacheControl: 'public, max-age=31536000, immutable',
        })
      );
      moved++;
    }
    if (deleteLocal) fs.rmSync(path.join(dir, name));
  } catch (err) {
    failed++;
    console.error(`GAGAL ${name}:`, err.message);
  }
}
console.log(`Selesai. dipindah: ${moved}, dilewati (sudah ada): ${skipped}, gagal: ${failed}, total: ${files.length}`);
process.exit(failed ? 1 : 0);
