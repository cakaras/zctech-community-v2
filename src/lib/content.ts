import { Event, Post, TeamMember, CoreValue } from './types';

export const siteConfig = {
  name: 'ZCTech Community',
  tagline: 'Pusat Ekosistem Cybersecurity & Tech Talent Indonesia',
  description:
    'Wadah terbuka bagi para antusias keamanan siber, pentester, dan pengembang teknologi Indonesia. Berbagi wawasan, ikuti kegiatan komunitas, dan tingkatkan keahlian teknis Anda.',
  url: 'https://community.zctech.id',
  discordInvite: 'https://discord.gg/s67RfATTBk',
  email: 'admin@zctech.id',
  socials: {
    discord: 'https://discord.gg/s67RfATTBk',
    instagram: 'https://instagram.com/zctech.id',
  },
  stats: {
    members: 1250,
    eventsCompleted: 48,
    trainingDelivered: 0,
    competitions: 0,
  },
};

/**
 * Daftar 19 Sekolah Menengah Kejuruan (SMK) rujukan & undangan resmi di Kota Samarinda
 */
export const REGISTERED_SCHOOLS = [
  'SMK Negeri 1 Samarinda',
  'SMK Negeri 5 Samarinda',
  'SMK Negeri 7 Samarinda',
  'SMK Negeri 10 Samarinda',
  'SMK Negeri 11 Samarinda',
  'SMK Negeri 12 Samarinda',
  'SMK Negeri 14 Samarinda',
  'SMK Negeri 15 Samarinda',
  'SMK Negeri 16 Samarinda',
  'SMKS Kesehatan Samarinda',
  'SMKS Muhammadiyah 1 Samarinda',
  'SMKS Pemuda Samarinda',
  'SMKS YPS Samarinda',
  'SMKS TI AIRLANGGA',
  'SMKS Plus Melati Samarinda',
  'SMKS TI LABBAIKA',
  'SMKS Terpadu Madina Samarinda',
  'SMKS Istiqomah Muhammadiyah 4 Samarinda',
  'SMKS Nuri Samarinda',
] as const;

export const coreValues: CoreValue[] = [
  {
    title: 'Open Knowledge',
    description: 'Pengetahuan seputar cybersecurity dan teknologi harus terbuka dan dapat diakses siapa saja.',
  },
  {
    title: 'Hands-on Learning',
    description: 'Belajar paling efektif lewat praktik langsung di lab dan proyek nyata.',
  },
  {
    title: 'Collaborative Growth',
    description: 'Tumbuh bersama melalui diskusi, mentoring, dan kolaborasi antar anggota komunitas.',
  },
  {
    title: 'Ethical Impact',
    description: 'Menerapkan keahlian secara bertanggung jawab dan memberi dampak positif bagi industri.',
  },
];

export const team: TeamMember[] = [
  { name: 'Muhammad Amin', role: 'Founder & Ketua', image: '/team/amin.jpg', socmed: [{ platform: 'Linkedin', url: 'https://github.com' }] },
  { name: 'William Kornelius', role: 'Founder & Wakil Ketua', image: '/kegiatan/img-07.jpg', socmed: [{ platform: 'linkedin', url: 'https://linkedin.com/in/williamkornelius' }] },
  { name: 'Dewi Lestari', role: 'Community & Event Manager', image: '/kegiatan/img-09.jpg', socmed: [{ platform: 'linkedin', url: 'https://linkedin.com' }] },
  { name: 'Rizki Fauzi', role: 'Content & Research Lead', image: '/kegiatan/img-10.jpg', socmed: [{ platform: 'github', url: 'https://github.com' }] },
];

/**
 * Helper untuk menentukan status event secara dinamis berdasarkan waktu saat ini:
 * - Jika waktu saat ini sudah melewati endDate (atau eventDate jika tanpa endDate), status = 'completed'
 * - Jika waktu saat ini berada di antara eventDate dan endDate, status = 'ongoing'
 * - Jika belum dimulai, status = 'upcoming'
 */
export function getEventEffectiveStatus(event: Event): 'upcoming' | 'ongoing' | 'completed' {
  const now = new Date().getTime();
  const start = new Date(event.eventDate).getTime();
  const end = event.endDate ? new Date(event.endDate).getTime() : start + 3 * 60 * 60 * 1000;

  if (now > end) return 'completed';
  if (now >= start && now <= end) return 'ongoing';
  return 'upcoming';
}

/**
 * Helper untuk menentukan apakah pendaftaran event ditutup secara dinamis:
 * - Manual flag: isRegistrationClosed === true
 * - Batas waktu: telah melewati registrationDeadline (H-1, Senin malam jam 24:00 WITA / Selasa 00:00:00 WITA)
 * - Kuota peserta: jumlah pendaftar telah mencapai maxParticipants (misal: 151 orang)
 * - Status event sudah selesai ('completed')
 */
export function isEventRegistrationClosed(event: Event, currentCount?: number): boolean {
  if (event.isRegistrationClosed) return true;
  if (getEventEffectiveStatus(event) === 'completed') return true;

  if (event.registrationDeadline) {
    const now = new Date().getTime();
    const deadline = new Date(event.registrationDeadline).getTime();
    if (now >= deadline) return true;
  }

  if (event.maxParticipants !== undefined) {
    const count = currentCount !== undefined ? currentCount : event.currentParticipants;
    if (count !== undefined && count >= event.maxParticipants) {
      return true;
    }
  }

  return false;
}

export const events: Event[] = [
  {
    id: 'tech-future-expo-2026',
    slug: 'tech-future-expo-2026',
    title: 'TECH-FUTURE EXPO 2026',
    description: 'Cybersecurity & IT Infrastructure Awareness for the Future Generation bersama Praktisi Pentester.',
    content: 'Halo rekan-rekan semua! 👋\n\nYuk hadiri TECH-FUTURE EXPO 2026 dengan tema "Cybersecurity & IT Infrastructure Awareness for the Future Generation".\n\nDalam seminar ini, kita akan mengupas tuntas pentingnya kesadaran keamanan siber, live demo offensive ethical hacking, serta implementasi teknologi mutakhir seperti Smart Agriculture berbasis IoT.\n\n🎙️ Pemateri: Muhammad Kevin Adli Pratama (Web & Android Penetration Testing, Letter of Recognition NASA, Transjakarta Hall of Fame, Web Bug Bounty)\n💡 Topik Utama:\n• Cybersecurity Seminar\n• Live Ethical Hacking Demo\n• Smart Agriculture (IoT)\n\n🎟️ Fasilitas & Benefit:\n• GRATIS untuk Umum\n• Free E-Certificate\n• Interactive Platform Showcase',
    coverImage: '/kegiatan/tech-future-expo-2026.jpg',
    eventDate: '2026-09-15T14:00:00+08:00',
    endDate: '2026-09-15T16:30:00+08:00',
    location: 'Aula Kampus Politani Samarinda',
    type: 'meetup',
    status: 'upcoming',
    isRegistrationClosed: false,
    maxParticipants: 120,
    registrationDeadline: '2026-09-15T12:00:00+08:00',
    registrationClosedMessage: 'Masa pendaftaran peserta telah berakhir pada Selasa, 15 September 2026 pukul 12.00 WITA. Bagi yang telah mendaftar, e-tiket tetap berlaku sah untuk registrasi ulang di lokasi acara.',
    regLink: '/events/tech-future-expo-2026/register',
    speaker: 'Muhammad Kevin Adli Pratama',
    price: 'GRATIS untuk Umum',
    topics: ['Cybersecurity Seminar', 'Live Ethical Hacking Demo', 'Smart Agriculture (IoT)'],
    benefits: ['Free E-Certificate', 'Interactive Platform Showcase'],
  },
  {
    id: '1',
    slug: 'Introducing-To-Bug-Bounty-Hunting-For-Treasure',
    title: 'Introducing To Bug Bounty Hunting For Treasure',
    description: 'Belajar dasar-dasar bug bounty, platform, dan teknik reconnaissance untuk pemula.',
    content: 'Workshop ini dirancang untuk pemula yang ingin memulai karir bug bounty. Kita akan membahas platform seperti HackerOne, Bugcrowd, dan Intigriti, lalu praktik reconnaissance dan identifikasi low-hanging fruit.',
    coverImage: '/kegiatan/Introducing-To-Bug-Bounty-Hunting-For-Treasure.jpg',
    eventDate: '2026-08-15T09:00:00+07:00',
    endDate: '2026-08-15T12:00:00+07:00',
    location: 'Samarinda — Online via Discord',
    type: 'workshop',
    status: 'completed',
    regLink: 'https://discord.gg/s67RfATTBk',
    speaker: 'Muhammad Amin',
  },
];


export const posts: Post[] = [
  {
    id: 'p1',
    slug: 'memulai-karir-bug-bounty',
    title: 'Memulai Karir Bug Bounty untuk Pemula',
    excerpt: 'Panduan praktis memulai bug bounty dari nol: mindset, platform, dan langkah pertama.',
    content: 'Bug bounty adalah cara belajar sekaligus mendapatkan penghasilan. Artikel ini membahas cara memilih platform, membaca policy, dan menemukan bug pertama.',
    coverImage: '/kegiatan/img-04.jpg',
    category: 'tutorial',
    tags: ['bug bounty', 'career', 'hacking'],
    author: 'Ari Setiawan',
    publishedAt: '2026-07-20T08:00:00+07:00',
    readingTime: 6,
  },
];

export const nearestEvent = events
  .filter((e) => new Date(e.eventDate) > new Date())
  .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())[0];
