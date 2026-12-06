import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

/**
 * Penyimpanan upload.
 * - Kalau S3_* diatur → file disimpan di bucket MinIO/S3.
 * - Kalau tidak → disimpan di data/uploads/ (mode lokal untuk pengembangan).
 * Alamat yang tersimpan di database selalu /media/<nama>.jpg. Route itu mengalihkan ke
 * S3_PUBLIC_URL bila diisi (bucket publik), atau membaca dari bucket lalu menyajikannya sendiri.
 */

export const LOCAL_DIR = path.join(process.cwd(), 'data', 'uploads');
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
export const NAME_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;

const KEY_PREFIX = 'uploads/';

type S3Config = { client: S3Client; bucket: string };
let cached: S3Config | null | undefined;

function s3(): S3Config | null {
  if (cached !== undefined) return cached;
  const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY } = process.env;
  if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY || !S3_SECRET_KEY) {
    cached = null;
    return cached;
  }
  cached = {
    bucket: S3_BUCKET,
    client: new S3Client({
      endpoint: S3_ENDPOINT,
      region: process.env.S3_REGION || 'us-east-1',
      credentials: { accessKeyId: S3_ACCESS_KEY, secretAccessKey: S3_SECRET_KEY },
      // MinIO umumnya memakai path-style (http://host:9000/bucket/key)
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false',
    }),
  };
  return cached;
}

export function storageMode(): 's3' | 'local' {
  return s3() ? 's3' : 'local';
}

/** Alamat publik langsung ke MinIO (mis. https://files.zctech.id), tanpa garis miring di akhir. Kosong = lewat /media. */
export function publicBaseUrl(): string | null {
  const u = process.env.S3_PUBLIC_URL?.trim().replace(/\/+$/, '');
  return u || null;
}

/** URL langsung ke objek di MinIO, atau null kalau belum dikonfigurasi publik. */
export function publicObjectUrl(name: string): string | null {
  const base = publicBaseUrl();
  const conf = s3();
  if (!base || !conf || !NAME_RE.test(name)) return null;
  return `${base}/${conf.bucket}/${KEY_PREFIX}${name}`;
}

let bucketReady: Promise<void> | null = null;

/**
 * Pastikan bucket ada. Kalau S3_PUBLIC_URL diisi, bucket diberi kebijakan baca-publik
 * hanya untuk s3:GetObject di folder uploads/ (tanpa izin melihat daftar atau menulis).
 * Aman dipanggil berulang; kalau MinIO belum siap, akan dicoba lagi pada pemanggilan berikutnya.
 */
export function ensureBucket(): Promise<void> {
  const conf = s3();
  if (!conf) return Promise.resolve();
  if (!bucketReady) {
    bucketReady = (async () => {
      try {
        await conf.client.send(new HeadBucketCommand({ Bucket: conf.bucket }));
      } catch (err) {
        const status = (err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
        if (status !== 404) throw err;
        await conf.client.send(new CreateBucketCommand({ Bucket: conf.bucket }));
        console.log(`[uploads] bucket "${conf.bucket}" dibuat`);
      }
      if (publicBaseUrl()) {
        await conf.client.send(
          new PutBucketPolicyCommand({
            Bucket: conf.bucket,
            Policy: JSON.stringify({
              Version: '2012-10-17',
              Statement: [
                {
                  Effect: 'Allow',
                  Principal: { AWS: ['*'] },
                  Action: ['s3:GetObject'],
                  Resource: [`arn:aws:s3:::${conf.bucket}/${KEY_PREFIX}*`],
                },
              ],
            }),
          })
        );
      }
    })().catch((err) => {
      bucketReady = null;
      throw err;
    });
  }
  return bucketReady;
}

export async function saveJpeg(file: File): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const ext = path.extname(file.name).toLowerCase();
  if (ext !== '.jpg' && ext !== '.jpeg') return { ok: false, error: 'Gambar sampul harus berformat JPG atau JPEG.' };
  if (file.type !== 'image/jpeg') return { ok: false, error: 'Gambar sampul harus berformat JPG atau JPEG.' };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: 'Ukuran gambar maksimal 4 MB.' };

  const buf = Buffer.from(await file.arrayBuffer());
  // pastikan isinya benar-benar JPEG (bukan sekadar nama file yang diganti)
  if (buf.length < 3 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
    return { ok: false, error: 'File bukan gambar JPEG yang valid.' };
  }

  const name = `${randomUUID()}.jpg`;
  const conf = s3();
  try {
    if (conf) {
      await ensureBucket();
      await conf.client.send(
        new PutObjectCommand({
          Bucket: conf.bucket,
          Key: KEY_PREFIX + name,
          Body: buf,
          ContentType: 'image/jpeg',
          CacheControl: 'public, max-age=31536000, immutable',
        })
      );
    } else {
      await fs.promises.mkdir(LOCAL_DIR, { recursive: true });
      await fs.promises.writeFile(path.join(LOCAL_DIR, name), buf);
    }
  } catch (err) {
    console.error('[uploads] gagal menyimpan', err);
    return { ok: false, error: 'Gagal menyimpan gambar ke penyimpanan. Coba lagi.' };
  }
  return { ok: true, url: `/media/${name}` };
}

/** Ambil file untuk disajikan. Mencoba bucket dulu, lalu disk lokal (untuk file lama sebelum migrasi). */
export async function readUpload(name: string): Promise<Uint8Array | null> {
  if (!NAME_RE.test(name)) return null;
  const conf = s3();
  if (conf) {
    try {
      const res = await conf.client.send(new GetObjectCommand({ Bucket: conf.bucket, Key: KEY_PREFIX + name }));
      if (res.Body) return await res.Body.transformToByteArray();
    } catch (err) {
      const code = (err as { name?: string }).name;
      if (code !== 'NoSuchKey' && code !== 'NotFound') console.error('[uploads] gagal membaca', err);
    }
  }
  try {
    return await fs.promises.readFile(path.join(LOCAL_DIR, name));
  } catch {
    return null;
  }
}

/** Hapus file upload lama. Aman dipanggil dengan path lain (misal /kegiatan/...), akan diabaikan. */
export async function deleteUpload(url: string) {
  if (!url.startsWith('/media/')) return;
  const name = url.slice('/media/'.length);
  if (!NAME_RE.test(name)) return;
  const conf = s3();
  try {
    if (conf) await conf.client.send(new DeleteObjectCommand({ Bucket: conf.bucket, Key: KEY_PREFIX + name }));
  } catch (err) {
    console.error('[uploads] gagal menghapus dari bucket', err);
  }
  await fs.promises.rm(path.join(LOCAL_DIR, name), { force: true });
}
