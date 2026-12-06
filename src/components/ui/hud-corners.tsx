// Four glowing corner brackets – gives a box the "scanner / HUD" look that
// matches the animated cyber backdrop behind the Pilar → Galeri block.
export function HudCorners({ className = 'inset-2.5', size = 'h-3.5 w-3.5' }: { className?: string; size?: string }) {
  const base = `absolute ${size} border-emerald-400/70 drop-shadow-[0_0_6px_rgba(52,211,153,0.8)]`;
  return (
    <span aria-hidden className={`pointer-events-none absolute ${className}`}>
      <span className={`${base} left-0 top-0 rounded-tl-md border-l-2 border-t-2`} />
      <span className={`${base} right-0 top-0 rounded-tr-md border-r-2 border-t-2`} />
      <span className={`${base} bottom-0 left-0 rounded-bl-md border-b-2 border-l-2`} />
      <span className={`${base} bottom-0 right-0 rounded-br-md border-b-2 border-r-2`} />
    </span>
  );
}
