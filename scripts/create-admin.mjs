// Tambah akun admin, atau reset password akun yang sudah ada.
//   Di server (Docker):  docker compose exec web node scripts/create-admin.mjs <username>
//   Di komputer dev:     node --env-file=.env.local scripts/create-admin.mjs <username>
// Password diminta lewat prompt (tidak terlihat di layar), atau dari env NEW_ADMIN_PASSWORD
// untuk otomasi. Jangan taruh password sebagai argumen perintah.
import { randomBytes, scrypt as scryptCb } from 'node:crypto';
import { promisify } from 'node:util';
import readline from 'node:readline';
import pg from 'pg';

const scrypt = promisify(scryptCb);
const username = (process.argv[2] ?? '').trim();
if (!username) {
  console.error('Pemakaian: node scripts/create-admin.mjs <username>');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL belum diatur.');
  process.exit(1);
}

function ask(promptText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = rl._writeToOutput;
    rl._writeToOutput = (s) => (s.includes(promptText) ? write.call(rl, s) : write.call(rl, ''));
    rl.question(promptText, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

let password = process.env.NEW_ADMIN_PASSWORD;
if (!password) {
  password = await ask('Password baru: ');
  const again = await ask('Ulangi password: ');
  if (password !== again) {
    console.error('Password tidak sama.');
    process.exit(1);
  }
}
if (password.length < 10) {
  console.error('Password minimal 10 karakter.');
  process.exit(1);
}

// format sama dengan src/lib/password.ts: scrypt$N$r$p$salt$hash
const N = 16384, r = 8, p = 1;
const salt = randomBytes(16);
const key = await scrypt(password, salt, 64, { N, r, p });
const hash = `scrypt$${N}$${r}$${p}$${salt.toString('base64')}$${key.toString('base64')}`;

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  // skema dibuat oleh aplikasi saat start; pastikan sudah ada
  const t = await client.query("SELECT to_regclass('public.admin_users') AS t");
  if (!t.rows[0].t) {
    console.error('Tabel admin_users belum ada. Jalankan aplikasi web sekali dulu agar skema dibuat.');
    process.exit(1);
  }
  const upd = await client.query('UPDATE admin_users SET password_hash = $2 WHERE lower(username) = lower($1)', [username, hash]);
  if (upd.rowCount) {
    console.log(`Password "${username}" diperbarui.`);
  } else {
    await client.query('INSERT INTO admin_users (username, password_hash) VALUES ($1, $2)', [username, hash]);
    console.log(`Akun admin "${username}" dibuat.`);
  }
} finally {
  await client.end();
}
