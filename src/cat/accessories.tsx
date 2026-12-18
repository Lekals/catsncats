import type { ReactNode } from 'react'
import type { Accessory } from '../data/types'

/** Repères géométriques du chat utilisés pour placer les accessoires. */
export interface AccGeom {
  CX: number
  GROUND: number
  /** centre et demi-hauteur de la tête */
  cy: number
  hr: number
  /** demi-largeur de la tête */
  hrx: number
  /** position et taille des yeux */
  ex: number
  ey: number
  er: number
  neckY: number
  rx: number
  bodyCy: number
}

/** Dessine les accessoires : derrière le chat, sur le corps et sur la tête. */
export function renderAccessories(acc: Set<Accessory>, g: AccGeom) {
  const { CX, GROUND, cy, hr, hrx, ex, ey, er, neckY, rx, bodyCy } = g
  const gold = '#ffcc33'
  const goldDark = '#b8860b'
  const back: ReactNode[] = []
  const front: ReactNode[] = []
  const onBody: ReactNode[] = []

  if (acc.has('arc-en-ciel')) {
    const colors = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#0a84ff', '#af52de']
    colors.forEach((c, i) =>
      back.push(
        <path
          key={`rb${i}`}
          d={`M ${CX - rx * 0.4} ${bodyCy - 25 + i * 8} q -20 -6 -40 0 t -40 0 t -40 0`}
          stroke={c}
          strokeWidth={8.5}
          fill="none"
        />,
      ),
    )
  }
  if (acc.has('cape')) {
    back.push(
      <path
        key="cape"
        d={`M ${CX - hr * 0.7} ${neckY - 4} Q ${CX - rx - 22} ${GROUND - 20} ${CX - rx - 18} ${GROUND + 2} L ${CX + rx + 18} ${GROUND + 2} Q ${CX + rx + 22} ${GROUND - 20} ${CX + hr * 0.7} ${neckY - 4} Z`}
        fill="#c1121f"
        stroke="#7a0a12"
        strokeWidth={3}
      />,
    )
  }
  if (acc.has('collier') || acc.has('grelot')) {
    onBody.push(
      <path
        key="col"
        d={`M ${CX - hr * 0.62} ${neckY - 4} Q ${CX} ${neckY + 10} ${CX + hr * 0.62} ${neckY - 4}`}
        stroke="#e63946"
        strokeWidth={7}
        strokeLinecap="round"
        fill="none"
      />,
    )
    if (acc.has('grelot')) {
      onBody.push(
        <g key="bell">
          <circle cx={CX} cy={neckY + 12} r={8} fill={gold} stroke={goldDark} strokeWidth={2} />
          <path d={`M ${CX - 5} ${neckY + 13} L ${CX + 5} ${neckY + 13}`} stroke={goldDark} strokeWidth={2} />
          <circle cx={CX} cy={neckY + 16} r={1.8} fill={goldDark} />
        </g>,
      )
    } else {
      onBody.push(<circle key="tag" cx={CX} cy={neckY + 9} r={5} fill={gold} stroke={goldDark} strokeWidth={1.5} />)
    }
  }
  if (acc.has('echarpe')) {
    onBody.push(
      <g key="scarf">
        <path
          d={`M ${CX + hr * 0.3} ${neckY} l 6 34 l 14 -3 l -8 -32 Z`}
          fill="#e63946"
          stroke="#9b1d27"
          strokeWidth={2}
        />
        <path
          d={`M ${CX - hr * 0.72} ${neckY - 6} Q ${CX} ${neckY + 14} ${CX + hr * 0.72} ${neckY - 6}`}
          stroke="#e63946"
          strokeWidth={13}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M ${CX - hr * 0.5} ${neckY} Q ${CX} ${neckY + 13} ${CX + hr * 0.5} ${neckY}`}
          stroke="#fff"
          strokeWidth={2.5}
          strokeDasharray="5 6"
          fill="none"
        />
      </g>,
    )
  }
  if (acc.has('cravate')) {
    onBody.push(
      <g key="tie">
        <path
          d={`M ${CX} ${neckY + 6} l -7 7 l 7 40 l 7 -40 Z`}
          fill="#c1121f"
          stroke="#6d0a10"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <path d={`M ${CX - 7} ${neckY - 1} h 14 l -4 9 h -6 Z`} fill="#c1121f" stroke="#6d0a10" strokeWidth={2} />
      </g>,
    )
  }
  if (acc.has('noeud-pap')) {
    onBody.push(
      <g key="bowtie">
        <path
          d={`M ${CX} ${neckY + 4} l -16 -9 v 18 Z M ${CX} ${neckY + 4} l 16 -9 v 18 Z`}
          fill="#222"
          stroke="#000"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <circle cx={CX} cy={neckY + 4} r={4.5} fill="#e63946" />
      </g>,
    )
  }

  if (acc.has('lunettes')) {
    front.push(
      <g key="glasses" fill="rgba(255,255,255,0.18)" stroke="#2b2b2b" strokeWidth={2.6}>
        <rect x={CX - ex - er * 1.4} y={ey - er * 1.25} width={er * 2.8} height={er * 2.5} rx={er * 0.6} />
        <rect x={CX + ex - er * 1.4} y={ey - er * 1.25} width={er * 2.8} height={er * 2.5} rx={er * 0.6} />
        <path d={`M ${CX - ex + er * 1.4} ${ey - er * 0.3} Q ${CX} ${ey - er * 0.9} ${CX + ex - er * 1.4} ${ey - er * 0.3}`} fill="none" />
      </g>,
    )
  }
  if (acc.has('lunettes-noires')) {
    front.push(
      <g key="shades">
        <path
          d={`M ${CX - ex - er * 1.5} ${ey - er * 0.9} h ${er * 3} q 0 ${er * 2.2} ${-er * 1.5} ${er * 2.2} q ${-er * 1.5} 0 ${-er * 1.5} ${-er * 2.2} Z`}
          fill="#111"
        />
        <path
          d={`M ${CX + ex - er * 1.5} ${ey - er * 0.9} h ${er * 3} q 0 ${er * 2.2} ${-er * 1.5} ${er * 2.2} q ${-er * 1.5} 0 ${-er * 1.5} ${-er * 2.2} Z`}
          fill="#111"
        />
        <path d={`M ${CX - ex + er * 1.5} ${ey - er * 0.7} H ${CX + ex - er * 1.5}`} stroke="#111" strokeWidth={3} />
        <path d={`M ${CX - ex - er * 0.9} ${ey - er * 0.4} l ${er * 0.7} 0`} stroke="#fff" strokeWidth={2} opacity={0.7} strokeLinecap="round" />
        <path d={`M ${CX + ex - er * 0.9} ${ey - er * 0.4} l ${er * 0.7} 0`} stroke="#fff" strokeWidth={2} opacity={0.7} strokeLinecap="round" />
      </g>,
    )
  }
  if (acc.has('bandana')) {
    front.push(
      <g key="bandana">
        <path
          d={`M ${CX - hrx * 0.98} ${cy - hr * 0.35} Q ${CX - hr * 0.2} ${cy - hr * 1.45} ${CX + hrx * 0.98} ${cy - hr * 0.35} Q ${CX} ${cy - hr * 0.62} ${CX - hrx * 0.98} ${cy - hr * 0.35} Z`}
          fill="#d62839"
          stroke="#7d1220"
          strokeWidth={2.5}
        />
        <path d={`M ${CX + hrx * 0.95} ${cy - hr * 0.38} l 14 -4 l -4 12 Z`} fill="#d62839" stroke="#7d1220" strokeWidth={2} />
        <circle cx={CX - hr * 0.3} cy={cy - hr * 0.78} r={2.5} fill="#fff" />
        <circle cx={CX + hr * 0.15} cy={cy - hr * 0.86} r={2.5} fill="#fff" />
        <circle cx={CX + hr * 0.55} cy={cy - hr * 0.62} r={2.5} fill="#fff" />
      </g>,
    )
  }
  if (acc.has('lune')) {
    front.push(
      <path
        key="moon"
        d={`M ${CX - 3} ${cy - hr * 0.78} a 11 11 0 1 0 6 20 a 8.5 8.5 0 1 1 -6 -20 Z`}
        fill={gold}
        stroke={goldDark}
        strokeWidth={1}
        transform={`rotate(-30 ${CX} ${cy - hr * 0.6})`}
      />,
    )
  }
  if (acc.has('fleur')) {
    const fx = CX + hr * 0.72
    const fy = cy - hr * 0.78
    front.push(
      <g key="flower">
        {[0, 72, 144, 216, 288].map((a) => (
          <circle
            key={a}
            cx={fx + Math.cos((a * Math.PI) / 180) * 6}
            cy={fy + Math.sin((a * Math.PI) / 180) * 6}
            r={5.5}
            fill="#ff6fa3"
            stroke="#c2185b"
            strokeWidth={1}
          />
        ))}
        <circle cx={fx} cy={fy} r={4} fill={gold} />
      </g>,
    )
  }
  if (acc.has('noeud')) {
    const bx = CX + hr * 0.62
    const by = cy - hr * 0.82
    const bowColor = '#ff2e63'
    front.push(
      <g key="bow" transform={`rotate(20 ${bx} ${by})`}>
        <path
          d={`M ${bx} ${by} q -18 -16 -20 0 q 2 16 20 0 Z M ${bx} ${by} q 18 -16 20 0 q -2 16 -20 0 Z`}
          fill={bowColor}
          stroke="#a0153e"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <circle cx={bx} cy={by} r={5} fill={bowColor} stroke="#a0153e" strokeWidth={2} />
      </g>,
    )
  }
  if (acc.has('cornes')) {
    for (const s of [-1, 1]) {
      front.push(
        <path
          key={`horn${s}`}
          d={`M ${CX + s * hr * 0.3} ${cy - hr * 0.86} Q ${CX + s * hr * 0.42} ${cy - hr * 1.55} ${CX + s * hr * 0.75} ${cy - hr * 1.7} Q ${CX + s * hr * 0.6} ${cy - hr * 1.25} ${CX + s * hr * 0.62} ${cy - hr * 0.78} Z`}
          fill="#2a0505"
          stroke="#ff2a00"
          strokeWidth={1.8}
          strokeLinejoin="round"
        />,
      )
    }
  }
  if (acc.has('casque')) {
    front.push(
      <g key="headphones">
        <path
          d={`M ${CX - hrx * 1.02} ${cy - hr * 0.05} Q ${CX - hrx} ${cy - hr * 1.45} ${CX} ${cy - hr * 1.4} Q ${CX + hrx} ${cy - hr * 1.45} ${CX + hrx * 1.02} ${cy - hr * 0.05}`}
          stroke="#333"
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
        />
        <rect x={CX - hrx * 1.02 - 9} y={cy - hr * 0.3} width={16} height={hr * 0.6} rx={7} fill="#ff4d8d" stroke="#333" strokeWidth={2.5} />
        <rect x={CX + hrx * 1.02 - 7} y={cy - hr * 0.3} width={16} height={hr * 0.6} rx={7} fill="#ff4d8d" stroke="#333" strokeWidth={2.5} />
      </g>,
    )
  }
  if (acc.has('couronne')) {
    const w = hr * 0.5
    const by = cy - hr * 0.88
    front.push(
      <g key="crown">
        <path
          d={`M ${CX - w} ${by} L ${CX - w - 3} ${by - 24} L ${CX - w / 2} ${by - 11} L ${CX} ${by - 28} L ${CX + w / 2} ${by - 11} L ${CX + w + 3} ${by - 24} L ${CX + w} ${by} Z`}
          fill={gold}
          stroke={goldDark}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <circle cx={CX} cy={by - 7} r={3.5} fill="#e63946" />
        <circle cx={CX - w + 4} cy={by - 6} r={2.5} fill="#3ea7ff" />
        <circle cx={CX + w - 4} cy={by - 6} r={2.5} fill="#3ea7ff" />
      </g>,
    )
  }
  if (acc.has('aureole')) {
    front.push(
      <ellipse key="halo" cx={CX} cy={cy - hr * 1.5} rx={hr * 0.62} ry={hr * 0.16} fill="none" stroke={gold} strokeWidth={5} className="cat-halo" />,
    )
  }
  if (acc.has('chapeau-sorciere')) {
    const by = cy - hr * 0.78
    front.push(
      <g key="witch">
        <path
          d={`M ${CX - hr * 0.6} ${by} Q ${CX - hr * 0.2} ${by - hr * 0.6} ${CX + hr * 0.1} ${by - hr * 1.4} Q ${CX + hr * 0.35} ${by - hr * 1.15} ${CX + hr * 0.75} ${by - hr * 1.0} Q ${CX + hr * 0.4} ${by - hr * 0.5} ${CX + hr * 0.6} ${by} Z`}
          fill="#2d2350"
          stroke="#140f26"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <ellipse cx={CX} cy={by} rx={hr * 1.15} ry={hr * 0.2} fill="#2d2350" stroke="#140f26" strokeWidth={2.5} />
        <path d={`M ${CX - hr * 0.55} ${by - 6} Q ${CX} ${by - 1} ${CX + hr * 0.55} ${by - 6}`} stroke="#2e8b57" strokeWidth={6} fill="none" />
      </g>,
    )
  }
  if (acc.has('chapeau-plume')) {
    const by = cy - hr * 0.8
    front.push(
      <g key="musk" transform={`rotate(-12 ${CX} ${by})`}>
        <path
          d={`M ${CX - hr * 0.3} ${by - hr * 0.1} Q ${CX - hr * 1.3} ${by - hr * 1.2} ${CX - hr * 1.15} ${by - hr * 0.35}`}
          stroke="#ff4d4d"
          strokeWidth={9}
          strokeLinecap="round"
          fill="none"
        />
        <path d={`M ${CX - hr * 0.55} ${by} Q ${CX - hr * 0.55} ${by - hr * 0.75} ${CX} ${by - hr * 0.75} Q ${CX + hr * 0.55} ${by - hr * 0.75} ${CX + hr * 0.55} ${by} Z`} fill="#7a4a24" stroke="#3d2410" strokeWidth={2.5} />
        <ellipse cx={CX} cy={by} rx={hr * 1.25} ry={hr * 0.2} fill="#7a4a24" stroke="#3d2410" strokeWidth={2.5} />
        <path d={`M ${CX - hr * 0.53} ${by - 6} H ${CX + hr * 0.53}`} stroke={gold} strokeWidth={4} />
      </g>,
    )
  }

  return { back, onBody, front }
}
