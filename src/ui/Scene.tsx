/**
 * Décor peint de la Maison : lumière douce, palette naturelle, une grande fenêtre
 * ouverte sur un paysage brumeux, et un rai de lumière qui traverse la pièce.
 */
export function Scene() {
  return (
    <div className="scene" aria-hidden>
      <svg className="scene-wall" viewBox="0 0 400 420" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sc-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3d5755" />
            <stop offset="1" stopColor="#56706a" />
          </linearGradient>
          <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f7d9a0" />
            <stop offset="0.55" stopColor="#e9c48f" />
            <stop offset="1" stopColor="#a9c7bd" />
          </linearGradient>
          <radialGradient id="sc-sun" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff6d8" />
            <stop offset="0.4" stopColor="#ffe3a3" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
          </radialGradient>
          <filter id="sc-soft">
            <feGaussianBlur stdDeviation="1.2" />
          </filter>
          <filter id="sc-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0" />
          </filter>
          <clipPath id="sc-win">
            <path d="M120 300 V150 Q120 78 200 78 Q280 78 280 150 V300 Z" />
          </clipPath>
        </defs>

        <rect width="400" height="420" fill="url(#sc-wall)" />
        {/* coups de pinceau sur le mur */}
        <g opacity="0.18" filter="url(#sc-soft)">
          <path d="M0 60 Q120 40 220 70 T400 50 V90 Q300 110 200 95 T0 110 Z" fill="#7d958c" />
          <path d="M0 200 Q140 180 260 210 T400 190 V230 Q280 250 160 235 T0 250 Z" fill="#2c4442" />
        </g>

        {/* fenêtre et paysage */}
        <g clipPath="url(#sc-win)">
          <rect x="110" y="70" width="180" height="240" fill="url(#sc-sky)" />
          <circle cx="232" cy="170" r="70" fill="url(#sc-sun)" />
          <path d="M110 230 Q150 200 185 215 T250 205 T300 215 V310 H110 Z" fill="#8fb0a3" opacity="0.75" />
          <path d="M110 255 Q140 235 175 248 Q205 228 240 245 T300 240 V310 H110 Z" fill="#5f8a7a" />
          {/* forêt lointaine */}
          {Array.from({ length: 14 }, (_, i) => {
            const x = 112 + i * 14
            const h = 22 + ((i * 37) % 18)
            return <path key={i} d={`M${x} 262 l7 -${h} l7 ${h} Z`} fill="#3f6b5c" opacity="0.9" />
          })}
          <path d="M110 268 Q170 258 220 266 T300 262 V310 H110 Z" fill="#2f5249" />
          {/* eau calme */}
          <path d="M110 280 H300 V310 H110 Z" fill="#7fa7a8" opacity="0.8" />
          <path d="M130 288 h40 M200 294 h50 M150 300 h30" stroke="#e6d6ad" strokeWidth="1.5" opacity="0.6" />
          <g className="scene-birds" fill="none" stroke="#2f4743" strokeWidth="1.2">
            <path d="M150 130 q4 -3 8 0 q4 -3 8 0" />
            <path d="M175 120 q3 -2 6 0 q3 -2 6 0" />
          </g>
        </g>
        {/* cadre de fenêtre en bois */}
        <path d="M120 300 V150 Q120 78 200 78 Q280 78 280 150 V300" fill="none" stroke="#8a5f3c" strokeWidth="9" />
        <path d="M200 80 V300 M122 200 H278" stroke="#8a5f3c" strokeWidth="5" />
        <rect x="104" y="296" width="192" height="14" rx="3" fill="#a3734a" />
        <rect x="104" y="306" width="192" height="6" fill="#6e4a2e" />

        {/* plante */}
        <g transform="translate(330 300)">
          <path d="M0 0 Q-30 -60 -10 -120 M0 0 Q20 -70 40 -110 M0 0 Q-50 -40 -60 -80" stroke="#2c4a3c" strokeWidth="2" fill="none" />
          {[
            [-12, -118, -30],
            [38, -108, 25],
            [-58, -78, -50],
            [-24, -70, -20],
            [24, -64, 30],
            [6, -96, 0],
          ].map(([x, y, r], i) => (
            <ellipse key={i} cx={x} cy={y} rx="16" ry="9" fill={i % 2 ? '#4f7a5a' : '#3e6a4c'} transform={`rotate(${r} ${x} ${y})`} />
          ))}
        </g>
        <rect width="400" height="420" filter="url(#sc-grain)" />
      </svg>

      <div className="scene-floor" />
      <div className="scene-beam" />
      <div className="scene-dust">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} style={{ left: `${30 + ((i * 37) % 50)}%`, top: `${20 + ((i * 53) % 60)}%`, animationDelay: `${-i * 1.3}s` }} />
        ))}
      </div>
      <div className="scene-vignette" />
    </div>
  )
}
