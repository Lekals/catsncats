import { memo, useId, type ReactNode } from 'react'
import type { Accessory, Body, CatLook } from '../data/types'
import { luminance, seededRandom, shade } from './color'

export type CatMood = 'normal' | 'joie' | 'dodo'

interface Props {
  look: CatLook
  /** Graine pour les variations (taches, proportions). Utiliser l'id du chat. */
  seed: string
  mood?: CatMood
  /** Affiche le chat en silhouette (non obtenu). */
  silhouette?: boolean
  /** Affiche l'aura colorée des chats spéciaux. */
  showAura?: boolean
  className?: string
}

const BODY: Record<Body, { hr: number; rx: number; ry: number }> = {
  bebe: { hr: 44, rx: 34, ry: 36 },
  maigre: { hr: 38, rx: 30, ry: 54 },
  normal: { hr: 42, rx: 43, ry: 50 },
  gros: { hr: 45, rx: 62, ry: 52 },
  grand: { hr: 44, rx: 48, ry: 64 },
}

const WHITE = '#f8f5f0'
const GROUND = 212
const CX = 100

function CatSvgInner({ look, seed, mood = 'normal', silhouette, showAura = true, className }: Props) {
  const uid = useId().replace(/:/g, '')
  const rnd = seededRandom(seed)
  const body = look.body ?? 'normal'
  const coat = look.coat ?? 'court'
  const pattern = look.pattern ?? 'uni'
  const ears = look.ears ?? 'normales'
  const eyeShape = look.eyeShape ?? 'ronds'
  const acc = new Set<Accessory>(look.accessories ?? [])

  // Petites variations pour que deux chats proches restent distincts.
  const base = BODY[body]
  const hr = base.hr * (0.95 + rnd() * 0.1)
  const rx = base.rx * (0.94 + rnd() * 0.12)
  const ry = base.ry
  const earScale = 0.9 + rnd() * 0.2
  const tailCurl = rnd() > 0.5 ? 1 : -1

  const fur = look.fur
  const mark = look.mark ?? shade(fur, -0.35)
  const belly = look.belly ?? WHITE
  const dark = luminance(fur) < 0.3
  const outline = dark ? '#0b0b10' : shade(fur, -0.55)
  const whisker = dark ? '#d8d8d8' : '#4a4040'
  const innerEar = coat === 'nu' ? shade(fur, -0.12) : dark ? '#b56a80' : '#f5a3b5'

  const bodyCy = GROUND - ry
  const bodyTop = bodyCy - ry
  const cy = bodyTop + hr * 0.3 // centre de la tête
  const hrx = hr * (body === 'gros' ? 1.2 : 1.13)
  const ny = cy + hr * 0.3 // nez

  const er = hr * (eyeShape === 'grands' ? 0.26 : 0.2) * (body === 'bebe' ? 1.12 : 1)
  const ex = hr * 0.42
  const ey = cy - hr * 0.02

  const lightBelly = pattern === 'smoking' || pattern === 'bicolore'
  const pawColor =
    pattern === 'smoking' || pattern === 'bicolore' || pattern === 'chaussettes'
      ? belly
      : pattern === 'points'
        ? mark
        : fur

  const ids = {
    body: `b${uid}`,
    head: `h${uid}`,
    aura: `a${uid}`,
    eyeL: `el${uid}`,
    eyeR: `er${uid}`,
  }

  // ───── Queue ─────
  const tsx = CX + rx * 0.7
  const tsy = GROUND - 14
  const tailPath = `M ${tsx} ${tsy} C ${tsx + 40} ${tsy + 4}, ${tsx + 48} ${tsy - 46}, ${tsx + 26 + tailCurl * 4} ${tsy - 70} q -8 -10 -${4 + tailCurl * 3} -14`
  const tailW = coat === 'long' ? 20 : coat === 'nu' ? 8 : 12
  const tailColor = pattern === 'points' ? mark : fur

  // ───── Oreilles ─────
  const ear = (side: -1 | 1) => {
    const s = side
    const k = earScale * (ears === 'grandes' ? 1.3 : ears === 'pliees' ? 0.7 : 1)
    const bx1 = CX + s * hr * 0.98
    const by1 = cy - hr * 0.3
    const bx2 = CX + s * hr * 0.18
    const by2 = cy - hr * 0.92
    const tx = CX + s * hr * (ears === 'grandes' ? 1.05 : 0.88)
    const ty = cy - hr * (0.92 + 0.62 * k)
    const outer =
      ears === 'pliees'
        ? `M ${bx1} ${by1} Q ${CX + s * hr * 0.9} ${cy - hr * 1.15} ${CX + s * hr * 0.55} ${cy - hr * 1.12} Q ${CX + s * hr * 0.75} ${cy - hr * 0.88} ${CX + s * hr * 0.95} ${cy - hr * 0.78} L ${bx2} ${by2} Z`
        : `M ${bx1} ${by1} Q ${tx + s * 2} ${ty + 6} ${tx} ${ty} Q ${tx - s * 6} ${ty + 4} ${bx2} ${by2} Z`
    const inner =
      ears === 'pliees'
        ? ''
        : `M ${CX + s * hr * 0.82} ${cy - hr * 0.5} Q ${tx + s * 1} ${ty + 12} ${tx - s * 3} ${ty + 10} Q ${tx - s * 8} ${ty + 12} ${CX + s * hr * 0.38} ${cy - hr * 0.85} Z`
    const earFill = pattern === 'points' ? mark : fur
    return (
      <g key={`ear${s}`}>
        <path d={outer} fill={earFill} stroke={outline} strokeWidth={3} strokeLinejoin="round" />
        {inner && <path d={inner} fill={innerEar} opacity={0.9} />}
        {ears === 'plumets' && (
          <path
            d={`M ${tx} ${ty} l ${s * 3} -12 M ${tx} ${ty} l ${s * -3} -10 M ${tx} ${ty} l ${s * 8} -8`}
            stroke={outline}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        )}
      </g>
    )
  }

  // ───── Motifs ─────
  const bodyPattern: ReactNode[] = []
  const headPattern: ReactNode[] = []

  if (pattern === 'tigre') {
    for (let i = 0; i < 4; i++) {
      const y = bodyTop + ry * 0.55 + i * ry * 0.28
      for (const s of [-1, 1]) {
        const x0 = CX + s * (rx + 6)
        bodyPattern.push(
          <path
            key={`ts${i}${s}`}
            d={`M ${x0} ${y} Q ${CX + s * rx * 0.55} ${y + 7} ${CX + s * rx * (0.28 + rnd() * 0.15)} ${y + 1}`}
            stroke={mark}
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />,
        )
      }
    }
    // Le « M » sur le front
    headPattern.push(
      <path
        key="tm"
        d={`M ${CX} ${cy - hr * 1.02} L ${CX} ${cy - hr * 0.55} M ${CX - hr * 0.22} ${cy - hr * 1} L ${CX - hr * 0.16} ${cy - hr * 0.6} M ${CX + hr * 0.22} ${cy - hr * 1} L ${CX + hr * 0.16} ${cy - hr * 0.6}`}
        stroke={mark}
        strokeWidth={5}
        strokeLinecap="round"
      />,
    )
    for (const s of [-1, 1]) {
      headPattern.push(
        <path
          key={`tc${s}`}
          d={`M ${CX + s * hrx * 1.05} ${cy + hr * 0.05} l ${-s * hr * 0.32} ${hr * 0.06} M ${CX + s * hrx * 1.05} ${cy + hr * 0.28} l ${-s * hr * 0.28} ${hr * 0.02}`}
          stroke={mark}
          strokeWidth={4.5}
          strokeLinecap="round"
        />,
      )
    }
  } else if (pattern === 'taches') {
    for (let i = 0; i < 9; i++) {
      bodyPattern.push(
        <circle
          key={`sb${i}`}
          cx={CX + (rnd() * 2 - 1) * rx * 0.95}
          cy={bodyTop + ry * 0.45 + rnd() * ry * 1.4}
          r={4 + rnd() * 6}
          fill={mark}
        />,
      )
    }
    for (let i = 0; i < 3; i++) {
      headPattern.push(
        <circle
          key={`sh${i}`}
          cx={CX + (rnd() * 2 - 1) * hrx * 0.85}
          cy={cy - hr * 0.5 - rnd() * hr * 0.4}
          r={3 + rnd() * 5}
          fill={mark}
        />,
      )
    }
  } else if (pattern === 'calico') {
    const s = rnd() > 0.5 ? 1 : -1
    bodyPattern.push(
      <ellipse key="c1" cx={CX + s * rx * 0.6} cy={bodyTop + ry * 0.7} rx={rx * 0.6} ry={ry * 0.5} fill={mark} />,
      <ellipse key="c2" cx={CX - s * rx * 0.7} cy={bodyCy + ry * 0.4} rx={rx * 0.45} ry={ry * 0.45} fill={look.belly ?? shade(mark, -0.3)} />,
    )
    headPattern.push(
      <ellipse key="c3" cx={CX - s * hr * 0.6} cy={cy - hr * 0.55} rx={hr * 0.7} ry={hr * 0.55} fill={mark} />,
    )
  } else if (pattern === 'bicolore') {
    bodyPattern.push(<ellipse key="bb" cx={CX} cy={bodyCy + ry * 0.55} rx={rx * 0.85} ry={ry * 0.9} fill={belly} />)
  } else if (pattern === 'smoking') {
    bodyPattern.push(<ellipse key="sb" cx={CX} cy={bodyCy + ry * 0.2} rx={rx * 0.42} ry={ry * 0.85} fill={belly} />)
  } else if (pattern === 'points') {
    bodyPattern.push(<ellipse key="pb" cx={CX} cy={GROUND} rx={rx * 1.2} ry={ry * 0.28} fill={mark} opacity={0.6} />)
  }

  // ───── Yeux ─────
  const eye = (side: -1 | 1) => {
    const x = CX + side * ex
    const y = ey
    const col = side === 1 && look.eyes2 ? look.eyes2 : look.eyes
    const clip = side === -1 ? ids.eyeL : ids.eyeR
    if (mood === 'joie') {
      return (
        <path
          key={`e${side}`}
          d={`M ${x - er} ${y + 3} Q ${x} ${y - er * 1.3} ${x + er} ${y + 3}`}
          stroke={outline === '#0b0b10' ? '#111' : outline}
          strokeWidth={3.5}
          strokeLinecap="round"
          fill="none"
        />
      )
    }
    if (mood === 'dodo') {
      return (
        <path
          key={`e${side}`}
          d={`M ${x - er} ${y} Q ${x} ${y + er * 0.9} ${x + er} ${y}`}
          stroke="#111"
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      )
    }
    if (eyeShape === 'points') {
      return (
        <g key={`e${side}`}>
          <ellipse cx={x} cy={y + 2} rx={hr * 0.08} ry={hr * 0.1} fill="#111" />
          <circle cx={x - 1.5} cy={y - 0.5} r={1.6} fill="#fff" />
        </g>
      )
    }
    const round = eyeShape === 'grands'
    return (
      <g key={`e${side}`} className="cat-eye">
        <clipPath id={clip}>
          <ellipse cx={x} cy={y} rx={er} ry={er * 1.05} />
        </clipPath>
        <ellipse cx={x} cy={y} rx={er} ry={er * 1.05} fill={col} />
        <g clipPath={`url(#${clip})`}>
          <ellipse cx={x} cy={y + er * 0.5} rx={er} ry={er * 0.6} fill={shade(col, 0.25)} opacity={0.6} />
          {round ? (
            <circle cx={x} cy={y + 1} r={er * 0.58} fill="#111" />
          ) : (
            <ellipse cx={x} cy={y} rx={er * 0.28} ry={er * 0.85} fill="#111" />
          )}
          <circle cx={x - er * 0.35} cy={y - er * 0.4} r={er * (round ? 0.32 : 0.26)} fill="#fff" />
          {round && <circle cx={x + er * 0.32} cy={y + er * 0.35} r={er * 0.13} fill="#fff" />}
          {eyeShape === 'endormis' && (
            <rect x={x - er - 2} y={y - er * 1.2} width={er * 2 + 4} height={er * 1.15} fill={fur} />
          )}
          {eyeShape === 'mechants' && (
            <path
              d={`M ${x - er - 2} ${y - er * (side === -1 ? 0.75 : 0.05)} L ${x + er + 2} ${y - er * (side === -1 ? 0.05 : 0.75)} L ${x + er + 2} ${y - er - 4} L ${x - er - 2} ${y - er - 4} Z`}
              fill={fur}
            />
          )}
        </g>
        <ellipse cx={x} cy={y} rx={er} ry={er * 1.05} fill="none" stroke="#111" strokeWidth={2.2} />
        {eyeShape === 'endormis' && (
          <path d={`M ${x - er - 2} ${y - er * 0.05} L ${x + er + 2} ${y - er * 0.05}`} stroke="#111" strokeWidth={2.6} strokeLinecap="round" />
        )}
        {eyeShape === 'mechants' && (
          <path
            d={`M ${x - er - 3} ${y - er * (side === -1 ? 0.8 : 0.0)} L ${x + er + 3} ${y - er * (side === -1 ? 0.0 : 0.8)}`}
            stroke="#111"
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}
      </g>
    )
  }

  // ───── Accessoires ─────
  const gold = '#ffcc33'
  const goldDark = '#b8860b'
  const neckY = cy + hr * 0.95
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

  const boots = acc.has('bottes')
  const pawY = GROUND - 7
  const pawX = rx * 0.36

  return (
    <svg
      viewBox="0 -10 220 230"
      className={className}
      style={silhouette ? { filter: 'brightness(0)', opacity: 0.22 } : undefined}
      aria-hidden
    >
      <defs>
        <clipPath id={ids.body}>
          <ellipse cx={CX} cy={bodyCy} rx={rx} ry={ry} />
        </clipPath>
        <clipPath id={ids.head}>
          <ellipse cx={CX} cy={cy} rx={hrx} ry={hr} />
        </clipPath>
        {look.aura && (
          <radialGradient id={ids.aura}>
            <stop offset="0%" stopColor={look.aura} stopOpacity={0.75} />
            <stop offset="60%" stopColor={look.aura} stopOpacity={0.25} />
            <stop offset="100%" stopColor={look.aura} stopOpacity={0} />
          </radialGradient>
        )}
      </defs>

      {look.aura && showAura && !silhouette && (
        <circle cx={CX} cy={GROUND - 85} r={108} fill={`url(#${ids.aura})`} className="cat-aura" />
      )}

      {/* ombre au sol */}
      <ellipse cx={CX} cy={GROUND + 2} rx={rx + 14} ry={7} fill="#000" opacity={0.18} />

      {back}

      {/* Queue */}
      <g className="cat-tail" style={{ transformOrigin: `${tsx}px ${tsy}px` }}>
        <path d={tailPath} stroke={outline} strokeWidth={tailW + 5} strokeLinecap="round" fill="none" />
        <path d={tailPath} stroke={tailColor} strokeWidth={tailW} strokeLinecap="round" fill="none" />
        {pattern === 'tigre' && (
          <path d={tailPath} stroke={mark} strokeWidth={tailW} strokeLinecap="butt" strokeDasharray="5 11" fill="none" />
        )}
      </g>

      {/* Fourrure longue : contour ébouriffé */}
      {coat === 'long' &&
        [true, false].map((withStroke) =>
          Array.from({ length: 18 }, (_, i) => {
            const a = Math.PI * (0.85 + (i / 17) * 1.3) // côtés + haut du corps
            return (
              <circle
                key={`fl${withStroke}${i}`}
                cx={CX + Math.cos(a) * rx * 0.96}
                cy={bodyCy + Math.sin(a) * ry * 0.94}
                r={10}
                fill={fur}
                stroke={withStroke ? outline : 'none'}
                strokeWidth={3}
              />
            )
          }),
        )}

      {/* Corps */}
      <ellipse cx={CX} cy={bodyCy} rx={rx} ry={ry} fill={fur} />
      <g clipPath={`url(#${ids.body})`}>
        {bodyPattern}
        {coat === 'long' && (
          <path
            d={`M ${CX - hr * 0.6} ${neckY - 6} l 8 18 l 8 -12 l 8 16 l 8 -14 l 8 16 l 8 -12 l 8 18 l 6 -26`}
            fill={lightBelly ? belly : shade(fur, 0.15)}
          />
        )}
      </g>
      {coat !== 'long' && <ellipse cx={CX} cy={bodyCy} rx={rx} ry={ry} fill="none" stroke={outline} strokeWidth={3} />}
      {/* séparation des pattes arrière */}
      <path
        d={`M ${CX - rx * 0.62} ${GROUND - ry * 0.55} Q ${CX - rx * 0.3} ${GROUND - ry * 0.25} ${CX - rx * 0.5} ${GROUND - 2}`}
        stroke={outline}
        strokeWidth={2.5}
        fill="none"
        opacity={0.55}
        strokeLinecap="round"
      />
      <path
        d={`M ${CX + rx * 0.62} ${GROUND - ry * 0.55} Q ${CX + rx * 0.3} ${GROUND - ry * 0.25} ${CX + rx * 0.5} ${GROUND - 2}`}
        stroke={outline}
        strokeWidth={2.5}
        fill="none"
        opacity={0.55}
        strokeLinecap="round"
      />

      {/* Pattes avant */}
      {[-1, 1].map((s) =>
        boots ? (
          <g key={`boot${s}`}>
            <path
              d={`M ${CX + s * pawX - 11} ${pawY - 22} h 22 v 20 q 0 8 -8 8 h -14 q -6 0 -6 -6 Z`}
              fill="#5a3214"
              stroke="#2b1708"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <rect x={CX + s * pawX - 13} y={pawY - 28} width={26} height={9} rx={3} fill="#7a4a24" stroke="#2b1708" strokeWidth={2.5} />
          </g>
        ) : (
          <g key={`paw${s}`}>
            <ellipse cx={CX + s * pawX} cy={pawY} rx={12} ry={8} fill={pawColor} stroke={outline} strokeWidth={2.5} />
            <path
              d={`M ${CX + s * pawX - 3} ${pawY + 1} v 5 M ${CX + s * pawX + 3} ${pawY + 1} v 5`}
              stroke={outline}
              strokeWidth={1.6}
              opacity={0.6}
            />
          </g>
        ),
      )}

      {onBody}

      {/* Oreilles puis tête */}
      {ear(-1)}
      {ear(1)}
      {coat === 'long' &&
        [-1, 1].map((s) => (
          <path
            key={`ruff${s}`}
            d={`M ${CX + s * hrx * 0.8} ${cy + hr * 0.1} l ${s * 16} ${hr * 0.12} l ${-s * 8} ${hr * 0.12} l ${s * 12} ${hr * 0.14} l ${-s * 18} ${hr * 0.08} Z`}
            fill={fur}
            stroke={outline}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        ))}
      <ellipse cx={CX} cy={cy} rx={hrx} ry={hr} fill={fur} />
      <g clipPath={`url(#${ids.head})`}>
        {headPattern}
        {pattern === 'points' && (
          <ellipse cx={CX} cy={cy + hr * 0.35} rx={hr * 0.65} ry={hr * 0.6} fill={mark} opacity={0.85} />
        )}
        {(lightBelly || look.belly) && pattern !== 'calico' && (
          <>
            <ellipse cx={CX} cy={cy + hr * 0.58} rx={hr * 0.62} ry={hr * 0.42} fill={belly} />
            {pattern === 'bicolore' && <path d={`M ${CX} ${cy - hr * 0.6} L ${CX - 7} ${cy + hr * 0.3} L ${CX + 7} ${cy + hr * 0.3} Z`} fill={belly} />}
          </>
        )}
        {coat === 'nu' && (
          <path
            d={`M ${CX - 10} ${cy - hr * 0.62} q 10 -5 20 0 M ${CX - 13} ${cy - hr * 0.5} q 13 -6 26 0`}
            stroke={shade(fur, -0.25)}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
          />
        )}
      </g>
      <ellipse cx={CX} cy={cy} rx={hrx} ry={hr} fill="none" stroke={outline} strokeWidth={3} />

      {/* Joues roses */}
      <ellipse cx={CX - ex - er * 0.4} cy={ny + 3} rx={7} ry={4} fill="#ff7aa2" opacity={0.35} />
      <ellipse cx={CX + ex + er * 0.4} cy={ny + 3} rx={7} ry={4} fill="#ff7aa2" opacity={0.35} />

      {/* Yeux */}
      <g className={mood === 'normal' ? 'cat-eyes' : undefined}>
        {eye(-1)}
        {eye(1)}
      </g>

      {/* Nez, bouche, moustaches */}
      <path
        d={`M ${CX - 5} ${ny - 3} L ${CX + 5} ${ny - 3} L ${CX} ${ny + 3} Z`}
        fill="#f07c98"
        stroke="#c4506d"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {acc.has('sourire') ? (
        <path
          d={`M ${CX - hr * 0.62} ${ny + 2} Q ${CX} ${ny + hr * 0.75} ${CX + hr * 0.62} ${ny + 2} Q ${CX} ${ny + hr * 0.3} ${CX - hr * 0.62} ${ny + 2} Z`}
          fill="#fff"
          stroke="#111"
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
      ) : mood === 'joie' ? (
        <path
          d={`M ${CX - 8} ${ny + 6} Q ${CX} ${ny + 20} ${CX + 8} ${ny + 6} Z`}
          fill="#e8587a"
          stroke="#111"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ) : eyeShape === 'points' && acc.has('noeud') ? null : (
        <path
          d={`M ${CX} ${ny + 3} v 4 M ${CX - 9} ${ny + 7} Q ${CX - 4} ${ny + 12} ${CX} ${ny + 7} Q ${CX + 4} ${ny + 12} ${CX + 9} ${ny + 7}`}
          stroke="#111"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />
      )}
      {[-1, 1].map((s) => (
        <path
          key={`w${s}`}
          d={`M ${CX + s * hr * 0.4} ${ny + 2} l ${s * hr * 0.85} -6 M ${CX + s * hr * 0.4} ${ny + 6} l ${s * hr * 0.88} 2 M ${CX + s * hr * 0.4} ${ny + 10} l ${s * hr * 0.8} 10`}
          stroke={whisker}
          strokeWidth={1.6}
          strokeLinecap="round"
          opacity={0.85}
        />
      ))}

      {front}
    </svg>
  )
}

export const CatSvg = memo(CatSvgInner)
