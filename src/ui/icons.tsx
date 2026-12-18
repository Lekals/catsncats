/** Icônes dessinées en SVG. */

export const HouseIcon = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M6 22 L24 7 L42 22 V40 a3 3 0 0 1 -3 3 H9 a3 3 0 0 1 -3 -3 Z" fill="currentColor" />
    <path d="M19 43 V31 a5 5 0 0 1 10 0 V43" fill="var(--nav-bg)" />
    <path d="M17 18 l3 -5 l3 5 M25 18 l3 -5 l3 5" stroke="var(--nav-bg)" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
  </svg>
)

export const GridIcon = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <ellipse cx="24" cy="30" rx="10" ry="9" fill="currentColor" />
    <ellipse cx="11" cy="20" rx="5" ry="6.5" fill="currentColor" />
    <ellipse cx="37" cy="20" rx="5" ry="6.5" fill="currentColor" />
    <ellipse cx="18" cy="10" rx="5" ry="6.5" fill="currentColor" />
    <ellipse cx="30" cy="10" rx="5" ry="6.5" fill="currentColor" />
  </svg>
)

export const ChestIcon = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M6 20 a10 10 0 0 1 10 -10 h16 a10 10 0 0 1 10 10 v2 H6 Z" fill="currentColor" />
    <rect x="6" y="24" width="36" height="17" rx="3" fill="currentColor" />
    <rect x="20" y="19" width="8" height="10" rx="2" fill="var(--nav-bg)" />
  </svg>
)

export const SoulIcon = ({ filled = true }: { filled?: boolean }) => (
  <svg viewBox="0 0 40 44" aria-hidden className={`soul-icon ${filled ? 'filled' : ''}`}>
    <path
      d="M20 3 C9 3 5 12 5 21 V40 l5 -4 l5 4 l5 -4 l5 4 l5 -4 l5 4 V21 C35 12 31 3 20 3 Z"
      fill={filled ? '#e6f4ff' : 'none'}
      stroke={filled ? '#9fd4ff' : 'rgba(255,255,255,0.35)'}
      strokeWidth="2.5"
      strokeDasharray={filled ? undefined : '4 4'}
    />
    {filled && (
      <>
        <path d="M12 9 l2 -5 l3 5 M23 9 l3 -5 l2 5" fill="#e6f4ff" stroke="#9fd4ff" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="15" cy="20" r="2.6" fill="#3a4a6b" />
        <circle cx="25" cy="20" r="2.6" fill="#3a4a6b" />
        <path d="M18 26 q2 2 4 0" stroke="#3a4a6b" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </>
    )}
  </svg>
)

export const SoundIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 32 32" aria-hidden>
    <path d="M5 12 h5 l7 -6 v20 l-7 -6 h-5 Z" fill="currentColor" />
    {on ? (
      <path d="M21 11 q4 5 0 10 M24 8 q7 8 0 16" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    ) : (
      <path d="M21 12 l8 8 M29 12 l-8 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    )}
  </svg>
)
