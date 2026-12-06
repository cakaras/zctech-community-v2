'use client';

export function DeleteButton({ title }: { title: string }) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!confirm(`Hapus artikel "${title}"? Tindakan ini tidak bisa dibatalkan.`)) e.preventDefault();
      }}
      className="text-red-500 hover:underline"
    >
      Hapus
    </button>
  );
}
