import { memo, useState, type CSSProperties } from 'react'

interface BurstProps {
  count: number
  colors: string[]
  /** Distance max en px. */
  spread?: number
  /** Formes : points, étoiles, cœurs, confettis. */
  shape?: 'dot' | 'star' | 'heart' | 'confetti'
  duration?: number
  className?: string
}

/** Explosion de particules en CSS pur (chaque particule a sa trajectoire). */
export const Burst = memo(function Burst({ count, colors, spread = 160, shape = 'dot', duration = 900, className }: BurstProps) {
  // Trajectoires tirées une seule fois, à la création de l'explosion.
  const [parts] = useState(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = Math.random() * Math.PI * 2
        const d = spread * (0.35 + Math.random() * 0.65)
        return {
          i,
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d - (shape === 'heart' ? 40 : 0),
          size: 6 + Math.random() * 10,
          rot: Math.random() * 720 - 360,
          delay: Math.random() * 120,
          color: colors[i % colors.length],
        }
      }),
  )
  return (
    <div className={`burst ${className ?? ''}`} aria-hidden>
      {parts.map((p) => (
        <span
          key={p.i}
          className={`particle particle-${shape}`}
          style={
            {
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--rot': `${p.rot}deg`,
              '--size': `${p.size}px`,
              '--c': p.color,
              animationDuration: `${duration}ms`,
              animationDelay: `${p.delay}ms`,
            } as CSSProperties
          }
        >
          {shape === 'heart' ? '❤' : shape === 'star' ? '★' : null}
        </span>
      ))}
    </div>
  )
})
