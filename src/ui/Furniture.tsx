/** Mobilier de la Maison, dessiné en SVG. Le bas de chaque dessin correspond au sol. */

export const Bowl = ({ full }: { full: boolean }) => (
  <svg viewBox="0 0 80 40" aria-hidden>
    <ellipse cx="40" cy="36" rx="36" ry="4" fill="#000" opacity="0.18" />
    {full && (
      <g>
        <ellipse cx="40" cy="13" rx="25" ry="6" fill="#a8622a" />
        {[18, 26, 34, 42, 50, 58, 30, 46, 38].map((x, i) => (
          <circle key={i} cx={x} cy={i > 5 ? 8 : 12} r="3.6" fill={i % 2 ? '#8a4a1c' : '#c27a3a'} />
        ))}
      </g>
    )}
    <path d="M8 14 Q10 36 26 36 H54 Q70 36 72 14 Z" fill="#3ea7ff" stroke="#1c6fb3" strokeWidth="2" />
    <ellipse cx="40" cy="14" rx="32" ry="6" fill="none" stroke="#1c6fb3" strokeWidth="2" />
    <path d="M18 24 Q40 30 62 24" stroke="#fff" strokeWidth="2.5" opacity="0.6" fill="none" />
    <text x="40" y="31" fontSize="8" fontWeight="900" fill="#fff" textAnchor="middle" fontFamily="sans-serif">
      MIAM
    </text>
  </svg>
)

export const Cushion = () => (
  <svg viewBox="0 0 140 56" aria-hidden>
    <ellipse cx="70" cy="50" rx="66" ry="6" fill="#000" opacity="0.18" />
    <ellipse cx="70" cy="32" rx="66" ry="20" fill="#7b4bb3" />
    <ellipse cx="70" cy="28" rx="52" ry="14" fill="#a77be0" />
    <ellipse cx="70" cy="26" rx="40" ry="9" fill="#c6a3f2" />
    <path d="M30 22 Q70 8 110 22" stroke="#fff" strokeWidth="2.5" opacity="0.35" fill="none" />
  </svg>
)

export const Scratcher = () => (
  <svg viewBox="0 0 70 170" aria-hidden>
    <ellipse cx="35" cy="164" rx="34" ry="5" fill="#000" opacity="0.2" />
    <rect x="4" y="148" width="62" height="16" rx="4" fill="#8a5a3c" stroke="#5a361f" strokeWidth="2" />
    <rect x="22" y="22" width="26" height="128" fill="#e3c08a" stroke="#a5814a" strokeWidth="2" />
    {Array.from({ length: 14 }, (_, i) => (
      <path key={i} d={`M22 ${30 + i * 9} L48 ${26 + i * 9}`} stroke="#b8935a" strokeWidth="2" />
    ))}
    <rect x="2" y="8" width="66" height="16" rx="5" fill="#8a5a3c" stroke="#5a361f" strokeWidth="2" />
    <path d="M48 24 q 6 10 2 22" stroke="#ff5c8a" strokeWidth="2" fill="none" />
    <circle cx="50" cy="50" r="6" fill="#ff5c8a" />
  </svg>
)

export const Yarn = () => (
  <svg viewBox="0 0 40 40" aria-hidden>
    <circle cx="20" cy="20" r="17" fill="#ff6f91" stroke="#c23b62" strokeWidth="2" />
    <path d="M6 14 Q20 24 34 12 M5 22 Q20 30 35 20 M9 30 Q20 34 30 31 M12 6 Q14 20 10 33 M24 4 Q30 20 22 36" stroke="#c23b62" strokeWidth="1.6" fill="none" />
    <path d="M12 12 Q18 9 22 10" stroke="#fff" strokeWidth="2" opacity="0.5" fill="none" strokeLinecap="round" />
  </svg>
)
