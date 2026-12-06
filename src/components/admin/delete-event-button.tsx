'use client';

import { useActionState } from 'react';
import { deleteEventAction } from '@/app/admin/event-actions';
import type { FormState } from '@/app/admin/actions';

export function DeleteEventButton({ id, title }: { id: string; title: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(async (_prev, fd) => (await deleteEventAction(fd)) ?? {}, {});
  return (
    <form action={action} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        onClick={(e) => {
          if (!confirm(`Hapus kegiatan "${title}"? Tindakan ini tidak bisa dibatalkan.`)) e.preventDefault();
        }}
        className="rounded-lg border border-red-500/30 px-3 py-1.5 text-sm text-red-500 hover:bg-red-500/10 disabled:opacity-60"
      >
        {pending ? 'Menghapus…' : 'Hapus kegiatan'}
      </button>
      {state.error && <p role="alert" className="max-w-xs text-right text-xs text-red-500">{state.error}</p>}
    </form>
  );
}
