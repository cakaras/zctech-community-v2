import { EventForm } from '@/components/admin/event-form';

export const dynamic = 'force-dynamic';

export default function NewEventPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-2xl font-bold text-foreground">Tambah kegiatan</h1>
      <EventForm />
    </div>
  );
}
