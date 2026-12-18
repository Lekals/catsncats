/** Mobilier de la Maison, dessiné en SVG dans des tons naturels. Le bas de chaque dessin correspond au sol. */

export const Bowl = ({ full }: { full: boolean }) => (
  <svg viewBox="0 0 80 40" aria-hidden>
    <ellipse cx="40" cy="36" rx="34" ry="4" fill="#2a1a10" opacity="0.25" />
    {full && (
      <g>
        <ellipse cx="40" cy="13" rx="25" ry="6" fill="#7a4a24" />
        {[18, 26, 34, 42, 50, 58, 30, 46, 38].map((x, i) => (
          <circle key={i} cx={x} cy={i > 5 ? 8 : 12} r="3.4" fill={i % 2 ? '#6b3d1c' : '#a3683a'} />
        ))}
      </g>
    )}
    <path d="M8 14 Q10 36 26 36 H54 Q70 36 72 14 Z" fill="#5f8c86" />
    <path d="M8 14 Q10 36 26 36 H40 Q20 32 16 14 Z" fill="#7aa8a0" opacity="0.6" />
    <ellipse cx="40" cy="14" rx="32" ry="6" fill="none" stroke="#3f6863" strokeWidth="2.4" />
  </svg>
)

export const Cushion = () => (
  <svg viewBox="0 0 140 56" aria-hidden>
    <ellipse cx="70" cy="50" rx="64" ry="6" fill="#2a1a10" opacity="0.25" />
    <ellipse cx="70" cy="34" rx="66" ry="18" fill="#9c6b3a" />
    <ellipse cx="70" cy="30" rx="56" ry="13" fill="#c99a5f" />
    <ellipse cx="70" cy="28" rx="44" ry="8" fill="#e0bb83" />
    {Array.from({ length: 9 }, (_, i) => (
      <path key={i} d={`M${18 + i * 13} 38 q 4 -6 8 0`} stroke="#7d5029" strokeWidth="1.4" fill="none" opacity="0.6" />
    ))}
  </svg>
)

export const Scratcher = () => (
  <svg viewBox="0 0 70 170" aria-hidden>
    <ellipse cx="35" cy="164" rx="32" ry="5" fill="#2a1a10" opacity="0.25" />
    <rect x="4" y="148" width="62" height="16" rx="4" fill="#6e4a2e" />
    <rect x="22" y="22" width="26" height="128" fill="#cfae7a" />
    {Array.from({ length: 14 }, (_, i) => (
      <path key={i} d={`M22 ${30 + i * 9} L48 ${26 + i * 9}`} stroke="#a1814f" strokeWidth="2" />
    ))}
    <rect x="22" y="22" width="9" height="128" fill="#fff" opacity="0.12" />
    <rect x="2" y="8" width="66" height="16" rx="5" fill="#6e4a2e" />
    <path d="M48 24 q 6 10 2 22" stroke="#c8553d" strokeWidth="2" fill="none" />
    <circle cx="50" cy="50" r="5" fill="#c8553d" />
  </svg>
)

export const Yarn = () => (
  <svg viewBox="0 0 40 40" aria-hidden>
    <circle cx="20" cy="20" r="17" fill="#c8553d" />
    <path d="M6 14 Q20 24 34 12 M5 22 Q20 30 35 20 M9 30 Q20 34 30 31 M12 6 Q14 20 10 33 M24 4 Q30 20 22 36" stroke="#8e3424" strokeWidth="1.6" fill="none" />
    <path d="M10 13 Q16 8 22 9" stroke="#f3c7a8" strokeWidth="2" opacity="0.6" fill="none" strokeLinecap="round" />
  </svg>
)
