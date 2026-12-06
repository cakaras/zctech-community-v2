# Menjalankan ZCTech Community dengan Docker

Tiga container, masing-masing satu tugas:

| Container | Tugas | Terlihat dari luar? |
|---|---|---|
| `web` | Website Next.js yang dilihat pengunjung + halaman `/admin` | Ya, port `WEB_PORT` (3000) |
| `postgres` | Database **privat**: akun admin (password di-hash), pendaftar kegiatan, artikel blog | **Tidak.** Tanpa port terbuka, hanya jaringan internal Docker |
| `minio` | Penyimpanan file publik (gambar sampul dll.) | API `:9000` terbuka agar browser bisa memuat gambar. Konsol `:9001` hanya dari server itu sendiri (`127.0.0.1`) |

Alur gambar: admin mengunggah JPG → `web` menyimpannya ke bucket MinIO → di database tersimpan `/media/<id>.jpg` →
saat dibuka, `/media/...` mengalihkan ke `S3_PUBLIC_URL/<bucket>/uploads/<id>.jpg` (MinIO langsung).
Bucket hanya mengizinkan **membaca** file di `uploads/` secara anonim; daftar isi, menulis, dan menghapus tetap butuh kunci.

## Pertama kali (server)

```bash
cp .env.example .env
# isi .env: POSTGRES_PASSWORD, MINIO_ROOT_PASSWORD, SESSION_SECRET, ADMIN_PASSWORD, COMMITTEE_PINS, S3_PUBLIC_URL
#   nilai acak:  openssl rand -hex 24
docker compose up -d --build
docker compose logs -f web      # tunggu "[startup] database siap" dan "[startup] bucket MinIO siap"
```

Saat pertama menyala, `web` otomatis: membuat tabel, membuat akun admin pertama dari `ADMIN_USERNAME`/`ADMIN_PASSWORD`,
mengisi artikel awal, dan membuat bucket MinIO. Login admin di `/admin/login` (tidak ada tautannya di menu).

Butuh ruang disk bebas sekitar **2 GB** untuk membangun image.

## Disk root penuh? Pakai loop image (khusus komputer pengembangan ini)

Data-root Docker di komputer ini adalah `/mnt/docker-ext4`. Kalau tidak ada yang di-mount di sana, Docker menulis ke
partisi root. Project ini punya image sendiri di partisi besar (terpisah dari artex):

```bash
sudo scripts/docker-loop/up.sh      # mount /media/cakaras/zctech-docker.img (20 GB) lalu nyalakan Docker
sudo scripts/docker-loop/down.sh    # matikan Docker + unmount (sebelum shutdown atau pindah ke artex)
```

Hanya satu image yang bisa aktif pada satu waktu: matikan artex dengan `docker-down.sh`-nya sebelum `up.sh` ini, dan sebaliknya.

## Pengaturan penting

- `S3_PUBLIC_URL`: alamat MinIO yang bisa dibuka **browser pengunjung** (mis. `https://files.zctech.id`), tanpa `/` di akhir.
  Kosongkan jika gambar ingin disajikan lewat website (bucket tetap privat).
- `COOKIE_SECURE`: biarkan `true` bila memakai HTTPS. Isi `false` hanya bila website dibuka lewat `http://` biasa
  yang bukan `localhost`; kalau tidak, login tidak akan menyimpan sesi.
- `COMMITTEE_PINS`: PIN panitia untuk daftar hadir/scan tiket. Kosong = semua PIN ditolak.
- `MINIO_IMAGE`: image MinIO resmi (`minio/minio`, `quay.io/minio/minio`) tidak bisa ditarik di semua jaringan.
  Bawaan: `cgr.dev/chainguard/minio:latest`. Ganti ke image yang Anda percaya dan pin versinya untuk produksi.

## Produksi: yang wajib

1. Letakkan **HTTPS** di depan `web` dan di depan MinIO `:9000` (reverse proxy seperti Caddy/Nginx/Traefik).
2. Jangan membuka port `9001` (konsol MinIO) ke internet. Akses lewat SSH tunnel.
3. Jangan pernah memakai `docker-compose.dev.yml` di server (itu membuka Postgres ke `127.0.0.1`).
4. Ganti semua nilai di `.env` dengan rahasia acak yang baru. `.env` tidak boleh masuk git.

## Operasional

```bash
# tambah admin / reset password (password diminta lewat prompt)
docker compose exec web node scripts/create-admin.mjs <username>

# cadangan database
docker compose exec -T postgres pg_dump -U zctech zctech > cadangan-$(date +%F).sql
# pulihkan
docker compose exec -T postgres psql -U zctech zctech < cadangan-2026-12-06.sql

# cadangan file MinIO = volume `miniodata` (mis. docker run --rm -v zctech_miniodata:/d -v $PWD:/b alpine tar czf /b/minio.tgz -C /d .)

# perbarui setelah ada perubahan kode
docker compose up -d --build

# lihat log
docker compose logs -f web
```

Data tersimpan di volume Docker `pgdata` dan `miniodata`. `docker compose down` **tidak** menghapusnya;
`docker compose down -v` menghapusnya (jangan dipakai kecuali memang ingin mulai dari nol).

## Pengembangan di komputer sendiri (tanpa membangun image web)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres minio
# .env.local: DATABASE_URL=postgres://zctech:<POSTGRES_PASSWORD>@127.0.0.1:5432/zctech
#             S3_ENDPOINT=http://127.0.0.1:9000, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY, S3_PUBLIC_URL=http://localhost:9000
#             SESSION_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD, COMMITTEE_PINS
npm run dev
```

## Memindahkan data lama

- `data/registrations.json` dan `data/posts.json` (versi lama) diimpor **sekali** otomatis bila file itu ada di folder kerja saat database masih baru.
- Gambar lama di `data/uploads/` dipindah ke MinIO dengan:
  `node --env-file=.env.local scripts/migrate-uploads-to-s3.mjs [--delete-local]` (jalankan setelah `web` menyala sekali agar bucket sudah ada).
  Catatan: bila `S3_PUBLIC_URL` diisi, gambar yang belum dimigrasi tidak akan terlihat.

## Batasan yang perlu diketahui

- Halaman beranda, blog, dan sitemap dirender per permintaan (membaca database), bukan statis.
- Website dirancang berjalan sebagai **satu** container `web`. Pembatas percobaan login disimpan di memori.
- `web` memakai kunci root MinIO untuk mengunggah. Untuk keamanan lebih, buat kunci akses khusus yang hanya boleh
  menulis ke bucket ini lewat konsol MinIO, lalu isi `MINIO_ROOT_*`-nya diganti di `S3_ACCESS_KEY`/`S3_SECRET_KEY`.
