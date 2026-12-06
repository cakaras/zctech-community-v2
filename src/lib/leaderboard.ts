export type CtfPlayer = {
  rank: number;
  name: string;
  points: number;
  solves: number;
};

// TODO: ganti dengan data asli dari ctf.zctech.id saat integrasi siap, contoh:
//   const res = await fetch('https://ctf.zctech.id/api/...', { next: { revalidate: 60 } });
// Untuk sementara ini data contoh agar tampilan bisa dirancang.
export const CTF_URL = 'https://ctf.zctech.id';
export const isSampleData = true;

const SAMPLE: Omit<CtfPlayer, 'rank'>[] = [
  { name: 'nullbyte', points: 4820, solves: 41 },
  { name: 'r00t_samarinda', points: 4515, solves: 38 },
  { name: 'kernel_panic', points: 4290, solves: 37 },
  { name: 'shellshock', points: 3960, solves: 33 },
  { name: 'packet_loss', points: 3710, solves: 31 },
  { name: 'xor_cipher', points: 3420, solves: 29 },
  { name: 'stack_smash', points: 3105, solves: 26 },
  { name: 'blind_sqli', points: 2870, solves: 24 },
  { name: 'rop_chain', points: 2640, solves: 22 },
  { name: 'base64_boy', points: 2310, solves: 20 },
  { name: 'heap_spray', points: 1980, solves: 17 },
  { name: 'hex_dump', points: 1640, solves: 14 },
  { name: 'dir_busting', points: 1210, solves: 11 },
  { name: 'newbie_01', points: 640, solves: 6 },
  { name: 'first_blood', points: 320, solves: 3 },
  { name: 'just_joined', points: 100, solves: 1 },
];

export async function getLeaderboard(): Promise<CtfPlayer[]> {
  return SAMPLE.map((p, i) => ({ rank: i + 1, ...p }));
}
