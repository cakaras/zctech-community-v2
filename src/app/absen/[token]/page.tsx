import type { Metadata } from 'next';
import { MessageSquareHeart, Clock, XCircle, AlertTriangle } from 'lucide-react';
import { getEventByFeedbackToken } from '@/lib/events-store';
import { attendanceState, attendanceWindow } from '@/lib/attendance';
import { formatDateTimeWITA } from '@/lib/date';
import { FeedbackForm } from './feedback-form';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Feedback & Absen',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

function Shell({ icon, tone, title, children }: { icon: React.ReactNode; tone: string; title: string; children: React.ReactNode }) {
  return (
    <section className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-border bg-muted p-8">
        <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${tone}`}>{icon}</div>
        <h1 className="mt-5 text-center text-xl font-bold text-foreground">{title}</h1>
        <div className="mt-3 space-y-3 text-center text-sm text-muted-foreground">{children}</div>
      </div>
    </section>
  );
}

export default async function AbsenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const event = await getEventByFeedbackToken(token);

  if (!event || event.mode !== 'online') {
    return (
      <Shell icon={<XCircle className="h-7 w-7" />} tone="bg-red-500/10 text-red-500" title="QR tidak valid">
        <p>QR ini tidak dikenali atau sudah diganti. Minta panitia menampilkan QR yang terbaru.</p>
      </Shell>
    );
  }

  const state = attendanceState(event);
  const { opensAt, closesAt } = attendanceWindow(event);

  if (state === 'not_open') {
    return (
      <Shell icon={<Clock className="h-7 w-7" />} tone="bg-sky-500/10 text-sky-500" title="Formulir belum dibuka">
        <p>Formulir untuk <strong className="text-foreground">{event.title}</strong> dibuka pada {formatDateTimeWITA(new Date(opensAt))}.</p>
      </Shell>
    );
  }

  if (state === 'closed') {
    return (
      <Shell icon={<AlertTriangle className="h-7 w-7" />} tone="bg-amber-500/10 text-amber-500" title="Batas waktu berakhir">
        <p>Formulir untuk <strong className="text-foreground">{event.title}</strong> ditutup pada {formatDateTimeWITA(new Date(closesAt))}.</p>
        <p>Hubungi panitia bila kehadiran Anda belum tercatat.</p>
      </Shell>
    );
  }

  return (
    <Shell icon={<MessageSquareHeart className="h-7 w-7" />} tone="bg-emerald-500/10 text-emerald-500" title="Feedback & Absen">
      <FeedbackForm token={token} eventTitle={event.title} />
    </Shell>
  );
}
