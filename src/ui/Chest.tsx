interface Props {
  /** Couleur de la lumière qui s'échappe des fentes. */
  glow?: string
  open?: boolean
  className?: string
}

/** Coffre au trésor dessiné en SVG ; le couvercle s'ouvre avec la classe `open`. */
export function Chest({ glow, open, className }: Props) {
  return (
    <svg viewBox="0 0 200 180" className={`chest ${open ? 'open' : ''} ${className ?? ''}`} aria-hidden>
      <defs>
        <linearGradient id="chestWood" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#b8642c" />
          <stop offset="1" stopColor="#7d3d16" />
        </linearGradient>
        <linearGradient id="chestLid" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#d47a38" />
          <stop offset="1" stopColor="#9a4b1c" />
        </linearGradient>
        <linearGradient id="chestGold" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="1" stopColor="#e0a019" />
        </linearGradient>
      </defs>
      {/* lumière intérieure */}
      {glow && <ellipse cx="100" cy="78" rx="76" ry="14" fill={glow} className="chest-inner-glow" />}
      {/* caisse */}
      <g>
        <rect x="22" y="78" width="156" height="88" rx="10" fill="url(#chestWood)" stroke="#4a2008" strokeWidth="5" />
        <path d="M22 106 H178 M22 136 H178" stroke="#5e2a0c" strokeWidth="3" opacity="0.5" />
        <rect x="38" y="78" width="16" height="88" fill="url(#chestGold)" stroke="#8a5a00" strokeWidth="3" />
        <rect x="146" y="78" width="16" height="88" fill="url(#chestGold)" stroke="#8a5a00" strokeWidth="3" />
        <rect x="84" y="76" width="32" height="36" rx="6" fill="url(#chestGold)" stroke="#8a5a00" strokeWidth="3" />
        <path d="M100 88 a5 5 0 1 1 0.1 0 Z M97 92 h6 l-1 10 h-4 Z" fill="#5e3a00" />
      </g>
      {/* couvercle */}
      <g className="chest-lid">
        <path d="M22 82 V60 a40 40 0 0 1 40 -40 h76 a40 40 0 0 1 40 40 V82 Z" fill="url(#chestLid)" stroke="#4a2008" strokeWidth="5" strokeLinejoin="round" />
        <path d="M38 82 V48 a28 28 0 0 1 16 -24 V82 Z" fill="url(#chestGold)" stroke="#8a5a00" strokeWidth="3" />
        <path d="M146 24 a28 28 0 0 1 16 24 V82 H146 Z" fill="url(#chestGold)" stroke="#8a5a00" strokeWidth="3" />
        <path d="M60 34 q30 -10 80 0" stroke="#fff" strokeWidth="5" opacity="0.25" fill="none" strokeLinecap="round" />
      </g>
      {/* fente lumineuse */}
      {glow && !open && <rect x="26" y="78" width="148" height="5" rx="2" fill={glow} className="chest-crack" />}
    </svg>
  )
}
