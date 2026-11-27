/** GT-Monogramm: Der Kopf des T bildet den Querbalken im Bauch des G. */
export default function Logo({ size = 28, kachel = false }: { size?: number; kachel?: boolean }) {
  if (kachel) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="logo">
        <rect width="64" height="64" rx="15" fill="#232941" />
        <path d="M42.6 20.4A16 16 0 1 0 47 32" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <path d="M39 34V54" stroke="#232941" strokeWidth="10" />
        <path d="M30 32H48.5M39 32V52" fill="none" stroke="#D8B779" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="logo">
      <path d="M44.1 17.9A20 20 0 1 0 50 32" fill="none" stroke="var(--navy, #232941)" strokeWidth="6" strokeLinecap="round" />
      <path d="M41.5 33V59" stroke="var(--logo-bg, #fff)" strokeWidth="12" />
      <path d="M31 32H52M41.5 32V58" fill="none" stroke="var(--gold, #A6813F)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
