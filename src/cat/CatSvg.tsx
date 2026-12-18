import { memo, useId, type ReactNode } from 'react'
import type { Accessory, Body, CatLook } from '../data/types'
import { renderAccessories } from './accessories'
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

/** Proportions d'un chat assis vu de face : tête (hr), demi-largeur (rx) et hauteur (ry) du corps. */
const BODY: Record<Body, { hr: number; rx: number; ry: number }> = {
  bebe: { hr: 33, rx: 30, ry: 40 },
  maigre: { hr: 27, rx: 30, ry: 60 },
  normal: { hr: 30, rx: 40, ry: 60 },
  gros: { hr: 32, rx: 55, ry: 58 },
  grand: { hr: 32, rx: 45, ry: 70 },
}

const WHITE = '#f6f2ec'
const GROUND = 212
const CX = 100

type P = [number, number]

/** Tache organique : contour lissé passant par des points tirés autour d'un centre. */
function blob(cx: number, cy: number, r: number, rnd: () => number, n = 7, squash = 1) {
  const pts: P[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const d = r * (0.7 + rnd() * 0.5)
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * squash]
  })
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  let d = `M ${mid(pts[n - 1], pts[0]).join(' ')}`
  for (let i = 0; i < n; i++) d += ` Q ${pts[i].join(' ')} ${mid(pts[i], pts[(i + 1) % n]).join(' ')}`
  return d + ' Z'
}

/** Rayure effilée (croissant) entre deux points, courbée de `bend`. */
function stripe(x0: number, y0: number, x1: number, y1: number, bend: number, w: number) {
  const mx = (x0 + x1) / 2
  const my = (y0 + y1) / 2 + bend
  return `M ${x0} ${y0} Q ${mx} ${my - w} ${x1} ${y1} Q ${mx} ${my + w} ${x0} ${y0} Z`
}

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
  const earScale = 0.9 + rnd() * 0.22
  const tailUp = rnd() > 0.5

  const fur = look.fur
  const mark = look.mark ?? shade(fur, -0.35)
  const belly = look.belly ?? WHITE
  const lum = luminance(fur)
  const dark = lum < 0.3
  const outline = dark ? '#0d0d12' : shade(fur, -0.42)
  const light = shade(fur, dark ? 0.12 : 0.22)
  const deep = shade(fur, -0.22)
  const whisker = lum < 0.55 ? '#f2f2f2' : '#9a9090'
  const nose = coat === 'nu' ? shade(fur, -0.2) : lum < 0.25 ? '#3b2e33' : lum < 0.5 ? '#9c6a72' : '#e08a9b'
  const innerEar = coat === 'nu' ? shade(fur, -0.1) : dark ? '#7a4a58' : '#f0a3b2'

  // ───── Géométrie ─────
  const top = GROUND - ry * 1.72 // ligne des épaules
  const W = hr * (body === 'gros' ? 1.28 : 1.15) // demi-largeur de la tête aux joues
  const H = hr
  const cy = top - hr * 0.3 // centre de la tête
  const nw = hr * 0.78 // demi-largeur du cou
  const ny = cy + H * 0.36 // nez
  const legX = Math.max(9, rx * 0.24)
  const pawY = GROUND - 5

  const ew = hr * 0.23 * (eyeShape === 'grands' ? 1.18 : 1) * (body === 'bebe' ? 1.1 : 1)
  const eh = ew * 0.8
  const ex = W * 0.4
  const ey = cy - H * 0.04

  const lightBelly = pattern === 'smoking' || pattern === 'bicolore'
  const whiteFeet = lightBelly || pattern === 'chaussettes'
  const legColor = pattern === 'points' ? mark : fur
  const earFill = pattern === 'points' || pattern === 'masque' ? mark : fur
  const earDark = luminance(earFill) < 0.3

  const id = (k: string) => `${k}${uid}`

  const bodyPath = `M ${CX - nw} ${top}
    C ${CX - rx * 0.78} ${top + ry * 0.25} ${CX - rx * 0.96} ${GROUND - ry * 0.78} ${CX - rx} ${GROUND - ry * 0.36}
    C ${CX - rx * 1.02} ${GROUND - ry * 0.06} ${CX - rx * 0.86} ${GROUND} ${CX - rx * 0.6} ${GROUND}
    L ${CX + rx * 0.6} ${GROUND}
    C ${CX + rx * 0.86} ${GROUND} ${CX + rx * 1.02} ${GROUND - ry * 0.06} ${CX + rx} ${GROUND - ry * 0.36}
    C ${CX + rx * 0.96} ${GROUND - ry * 0.78} ${CX + rx * 0.78} ${top + ry * 0.25} ${CX + nw} ${top}
    Q ${CX} ${top - 10} ${CX - nw} ${top} Z`

  const headPath = `M ${CX} ${cy - H}
    C ${CX + W * 0.62} ${cy - H} ${CX + W * 0.96} ${cy - H * 0.5} ${CX + W} ${cy + H * 0.08}
    C ${CX + W * 1.02} ${cy + H * 0.58} ${CX + W * 0.55} ${cy + H * 0.95} ${CX} ${cy + H * 0.97}
    C ${CX - W * 0.55} ${cy + H * 0.95} ${CX - W * 1.02} ${cy + H * 0.58} ${CX - W} ${cy + H * 0.08}
    C ${CX - W * 0.96} ${cy - H * 0.5} ${CX - W * 0.62} ${cy - H} ${CX} ${cy - H} Z`

  // Joues ébouriffées (poils sur le contour bas de la tête)
  const cheekFluff = (s: number, big: boolean) => {
    const k = big ? 1.6 : 1
    const x0 = CX + s * W * 0.98
    const y0 = cy + H * 0.05
    return `M ${x0} ${y0} l ${s * 5 * k} ${7 * k} l ${-s * 4 * k} ${1 * k} l ${s * 5 * k} ${8 * k} l ${-s * 6 * k} 0 l ${s * 3 * k} ${7 * k} L ${CX + s * W * 0.55} ${cy + H * 0.85} Z`
  }
  const cheekColor = pattern === 'smoking' || pattern === 'bicolore' ? belly : fur

  // ───── Queue ─────
  const tailW = coat === 'long' ? 15 : coat === 'nu' ? 6 : 9
  const tailColor = pattern === 'points' || pattern === 'masque' ? mark : fur
  const tailPath = tailUp
    ? `M ${CX + rx * 0.78} ${GROUND - 10} C ${CX + rx + 30} ${GROUND - 4} ${CX + rx + 34} ${GROUND - 48} ${CX + rx + 16} ${GROUND - 78} q -6 -10 -2 -18`
    : `M ${CX + rx * 0.85} ${GROUND - 12} C ${CX + rx * 1.05} ${GROUND + 6} ${CX + rx * 0.2} ${GROUND + 8} ${CX - rx * 0.55} ${GROUND + 1} q -10 -2 -12 -9`
  const tailOutline = luminance(tailColor) < 0.3 ? '#060609' : shade(tailColor, -0.5)

  const tail = (
    <g className={tailUp ? 'cat-tail' : undefined} style={{ transformOrigin: `${CX + rx * 0.8}px ${GROUND - 10}px` }}>
      <path d={tailPath} stroke={tailOutline} strokeWidth={tailW + 3} strokeLinecap="round" fill="none" opacity={0.85} />
      <path d={tailPath} stroke={tailColor} strokeWidth={tailW} strokeLinecap="round" fill="none" />
      <path d={tailPath} stroke={shade(tailColor, 0.2)} strokeWidth={tailW * 0.35} strokeLinecap="round" fill="none" opacity={0.35} transform="translate(0 -2)" />
      {pattern === 'tigre' && (
        <path d={tailPath} stroke={mark} strokeWidth={tailW} strokeLinecap="butt" strokeDasharray="4 9" fill="none" />
      )}
    </g>
  )

  // ───── Motifs ─────
  const bodyPattern: ReactNode[] = []
  const headPattern: ReactNode[] = []
  const legPattern: ReactNode[] = []

  if (pattern === 'tigre') {
    for (let i = 0; i < 5; i++) {
      const y = top + ry * 0.35 + i * ry * 0.26
      for (const s of [-1, 1]) {
        const len = rx * (0.45 + rnd() * 0.2)
        bodyPattern.push(
          <path key={`ts${i}${s}`} d={stripe(CX + s * (rx + 4), y, CX + s * (rx + 4 - len), y + 6 + rnd() * 6, -4, 3.2)} fill={mark} />,
        )
      }
    }
    for (let i = 0; i < 3; i++) {
      const y = GROUND - ry * 0.75 + i * ry * 0.18
      for (const s of [-1, 1]) {
        legPattern.push(<path key={`tl${i}${s}`} d={stripe(CX + s * (legX - 7), y, CX + s * (legX + 7), y + 2, 2, 2)} fill={mark} />)
      }
    }
    // Le « M » du front et les traits de mascara
    headPattern.push(
      <path key="tm1" d={stripe(CX, cy - H * 1.02, CX, cy - H * 0.45, 0, 2.6)} fill={mark} />,
      <path key="tm2" d={stripe(CX - W * 0.22, cy - H * 0.98, CX - W * 0.12, cy - H * 0.5, 0, 2.4)} fill={mark} />,
      <path key="tm3" d={stripe(CX + W * 0.22, cy - H * 0.98, CX + W * 0.12, cy - H * 0.5, 0, 2.4)} fill={mark} />,
    )
    for (const s of [-1, 1]) {
      headPattern.push(
        <path key={`te${s}`} d={stripe(CX + s * (ex + ew * 0.9), ey + 1, CX + s * W * 1.02, ey + H * 0.12, 3, 2)} fill={mark} />,
        <path key={`tc${s}`} d={stripe(CX + s * W * 0.62, cy + H * 0.32, CX + s * W * 1.02, cy + H * 0.3, 3, 2.2)} fill={mark} />,
      )
    }
  } else if (pattern === 'taches') {
    for (let i = 0; i < 11; i++) {
      const s = i % 2 ? 1 : -1
      bodyPattern.push(
        <path key={`sb${i}`} d={blob(CX + s * rx * (0.35 + rnd() * 0.6), top + ry * 0.3 + rnd() * ry * 1.35, 3.5 + rnd() * 4.5, rnd, 6, 0.75)} fill={mark} />,
      )
    }
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1
      headPattern.push(<path key={`sh${i}`} d={blob(CX + s * W * (0.2 + rnd() * 0.5), cy - H * (0.5 + rnd() * 0.35), 2 + rnd() * 3, rnd, 6)} fill={mark} />)
    }
  } else if (pattern === 'calico') {
    const s = rnd() > 0.5 ? 1 : -1
    const second = look.belly ?? shade(mark, -0.35)
    bodyPattern.push(
      <path key="c1" d={blob(CX + s * rx * 0.6, top + ry * 0.55, rx * 0.55, rnd, 8, 1.2)} fill={mark} />,
      <path key="c2" d={blob(CX - s * rx * 0.7, GROUND - ry * 0.4, rx * 0.4, rnd, 8, 1.1)} fill={second} />,
    )
    headPattern.push(
      <path key="c3" d={blob(CX - s * W * 0.55, cy - H * 0.55, W * 0.55, rnd, 8, 0.9)} fill={mark} />,
      <path key="c4" d={blob(CX + s * W * 0.7, cy - H * 0.75, W * 0.3, rnd, 7)} fill={second} />,
    )
  } else if (pattern === 'bicolore') {
    bodyPattern.push(
      <path key="bb" d={`M ${CX - rx * 0.55} ${GROUND} Q ${CX - rx * 0.6} ${top + ry * 0.2} ${CX} ${top - 4} Q ${CX + rx * 0.6} ${top + ry * 0.2} ${CX + rx * 0.55} ${GROUND} Z`} fill={belly} />,
    )
  } else if (pattern === 'smoking') {
    bodyPattern.push(
      <path
        key="sb"
        d={`M ${CX - nw * 0.8} ${top - 2} Q ${CX} ${top + 4} ${CX + nw * 0.8} ${top - 2} Q ${CX + rx * 0.4} ${GROUND - ry * 0.7} ${CX} ${GROUND - ry * 0.42} Q ${CX - rx * 0.4} ${GROUND - ry * 0.7} ${CX - nw * 0.8} ${top - 2} Z`}
        fill={belly}
      />,
    )
  } else if (pattern === 'masque') {
    // Dos et flancs foncés, calotte foncée avec une liste blanche au milieu
    for (const s of [-1, 1]) {
      bodyPattern.push(
        <path key={`ms${s}`} d={blob(CX + s * rx * 0.95, top + ry * 0.65, rx * 0.42, rnd, 8, 1.6)} fill={mark} />,
      )
      headPattern.push(
        <path
          key={`mh${s}`}
          d={`M ${CX + s * 4} ${cy - H * 1.1} Q ${CX + s * W * 0.25} ${cy - H * 0.55} ${CX + s * ex * 0.6} ${ey - eh * 1.4} Q ${CX + s * (ex + ew)} ${ey - eh * 2} ${CX + s * W * 0.98} ${ey + eh * 1.5} L ${CX + s * W * 1.2} ${cy - H * 1.2} Z`}
          fill={mark}
        />,
      )
    }
  }

  // Liste blanche sur le front (par-dessus le motif)
  if (look.blaze) {
    headPattern.push(
      <path
        key="blaze"
        d={`M ${CX - W * 0.18} ${cy - H * 1.05} Q ${CX - 4} ${cy - H * 0.3} ${CX - 3} ${ny - 4} L ${CX + 3} ${ny - 4} Q ${CX + 4} ${cy - H * 0.3} ${CX + W * 0.24} ${cy - H * 1.05} Z`}
        fill={belly}
      />,
    )
  }

  // ───── Yeux ─────
  const eye = (side: -1 | 1) => {
    const x = CX + side * ex
    const y = ey
    const col = side === 1 && look.eyes2 ? look.eyes2 : look.eyes
    const clip = id(side === -1 ? 'el' : 'er')
    const tilt = ew * 0.16
    // coin interne (vers le nez) un peu plus bas que le coin externe
    const xi = x - side * ew
    const xo = x + side * ew
    const almond = `M ${xi} ${y + tilt} Q ${x - side * ew * 0.1} ${y - eh * 1.85} ${xo} ${y - tilt} Q ${x + side * ew * 0.1} ${y + eh * 1.75} ${xi} ${y + tilt} Z`

    if (mood === 'joie') {
      return <path key={`e${side}`} d={`M ${xi} ${y + 2} Q ${x} ${y - eh * 1.2} ${xo} ${y}`} stroke="#141014" strokeWidth={2.6} strokeLinecap="round" fill="none" />
    }
    if (mood === 'dodo') {
      return <path key={`e${side}`} d={`M ${xi} ${y} Q ${x} ${y + eh * 0.9} ${xo} ${y - tilt}`} stroke="#141014" strokeWidth={2.4} strokeLinecap="round" fill="none" />
    }
    if (eyeShape === 'points') {
      return (
        <g key={`e${side}`}>
          <ellipse cx={x} cy={y + 2} rx={hr * 0.09} ry={hr * 0.11} fill="#111" />
          <circle cx={x - 1.2} cy={y} r={1.4} fill="#fff" />
        </g>
      )
    }
    const round = eyeShape === 'grands'
    return (
      <g key={`e${side}`}>
        <defs>
          <clipPath id={clip}>
            <path d={almond} />
          </clipPath>
          <radialGradient id={`${clip}g`} cx="50%" cy="60%" r="60%">
            <stop offset="0%" stopColor={shade(col, 0.45)} />
            <stop offset="55%" stopColor={col} />
            <stop offset="100%" stopColor={shade(col, -0.45)} />
          </radialGradient>
        </defs>
        <path d={almond} fill={`url(#${clip}g)`} />
        <g clipPath={`url(#${clip})`}>
          {round ? <circle cx={x} cy={y + 0.5} r={eh * 0.62} fill="#0c0a0c" /> : <ellipse cx={x} cy={y} rx={ew * 0.17} ry={eh * 0.95} fill="#0c0a0c" />}
          {/* ombre de la paupière */}
          <path d={`M ${xi - 2} ${y - eh * 1.2} H ${xo + 2} V ${y - eh * 0.45} Q ${x} ${y - eh * 0.15} ${xi - 2} ${y - eh * 0.45} Z`} fill="#000" opacity={0.22} />
          {eyeShape === 'endormis' && <rect x={x - ew - 3} y={y - eh * 1.4} width={ew * 2 + 6} height={eh * 1.25} fill={fur} />}
          {eyeShape === 'mechants' && (
            <path d={`M ${xi - side * 2} ${y - eh * 0.15} L ${xo + side * 2} ${y - eh * 0.95} L ${xo + side * 2} ${y - eh * 2} L ${xi - side * 2} ${y - eh * 2} Z`} fill={fur} />
          )}
          <circle cx={x - side * ew * 0.25} cy={y - eh * 0.35} r={ew * (round ? 0.24 : 0.17)} fill="#fff" opacity={0.95} />
          <circle cx={x + side * ew * 0.25} cy={y + eh * 0.35} r={ew * 0.08} fill="#fff" opacity={0.7} />
        </g>
        <path d={almond} fill="none" stroke="#141014" strokeWidth={1.8} strokeLinejoin="round" />
        {eyeShape === 'endormis' && (
          <path d={`M ${xi - side} ${y - eh * 0.15} Q ${x} ${y - eh * 0.4} ${xo + side} ${y - eh * 0.3}`} stroke="#141014" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        )}
        {eyeShape === 'mechants' && <path d={`M ${xi - side * 3} ${y - eh * 0.2} L ${xo + side * 3} ${y - eh * 1.05}`} stroke="#141014" strokeWidth={2.4} strokeLinecap="round" />}
      </g>
    )
  }

  // ───── Oreilles ─────
  const ear = (s: -1 | 1) => {
    const k = earScale * (ears === 'grandes' ? 1.35 : 1)
    const b1: P = [CX + s * W * 0.9, cy - H * 0.32]
    const b2: P = [CX + s * W * 0.2, cy - H * 0.9]
    const tip: P = [CX + s * W * (ears === 'grandes' ? 0.98 : 0.84), cy - H * (0.92 + 0.78 * k)]
    const eo = earDark ? '#060609' : shade(earFill, -0.5)
    if (ears === 'pliees') {
      return (
        <path
          key={`ear${s}`}
          d={`M ${b1[0]} ${b1[1]} Q ${CX + s * W * 0.85} ${cy - H * 1.18} ${CX + s * W * 0.45} ${cy - H * 1.08} Q ${CX + s * W * 0.62} ${cy - H * 0.88} ${CX + s * W * 0.82} ${cy - H * 0.76} L ${b2[0]} ${b2[1]} Z`}
          fill={earFill}
          stroke={eo}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      )
    }
    const inner = `M ${CX + s * W * 0.78} ${cy - H * 0.5} Q ${tip[0]} ${tip[1] + 14} ${tip[0] - s * 2} ${tip[1] + 9} Q ${tip[0] - s * 8} ${tip[1] + 14} ${CX + s * W * 0.34} ${cy - H * 0.86} Z`
    return (
      <g key={`ear${s}`}>
        <path
          d={`M ${b1[0]} ${b1[1]} Q ${tip[0] + s * 3} ${tip[1] + 10} ${tip[0]} ${tip[1]} Q ${tip[0] - s * 7} ${tip[1] + 8} ${b2[0]} ${b2[1]} Z`}
          fill={earFill}
          stroke={eo}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <path d={inner} fill={earDark ? '#7a4a58' : innerEar} />
        {coat !== 'nu' && (
          <path
            d={`M ${CX + s * W * 0.62} ${cy - H * 0.62} l ${s * 3} -10 M ${CX + s * W * 0.52} ${cy - H * 0.7} l ${s * 2} -11 M ${CX + s * W * 0.7} ${cy - H * 0.56} l ${s * 4} -8`}
            stroke={earDark ? '#b5aab0' : WHITE}
            strokeWidth={1.2}
            strokeLinecap="round"
            opacity={0.85}
          />
        )}
        {ears === 'plumets' && (
          <path d={`M ${tip[0]} ${tip[1]} l ${s * 2} -10 M ${tip[0]} ${tip[1]} l ${-s * 3} -8 M ${tip[0]} ${tip[1]} l ${s * 6} -6`} stroke={mark} strokeWidth={1.8} strokeLinecap="round" />
        )}
      </g>
    )
  }

  // ───── Accessoires ─────
  const { back, onBody, front } = renderAccessories(acc, { CX, GROUND, cy, hr: H, hrx: W, ex, ey, er: ew, neckY: cy + H * 0.92, rx, bodyCy: GROUND - ry })
  const boots = acc.has('bottes')

  // Pattes avant : deux colonnes du poitrail jusqu'au sol
  const legTop = GROUND - ry * 0.95
  const legSide = (s: number) =>
    `M ${CX + s * legX - 9} ${legTop} Q ${CX + s * legX - 7} ${pawY - 14} ${CX + s * legX - 8.5} ${pawY - 2} Q ${CX + s * legX} ${pawY + 5} ${CX + s * legX + 8.5} ${pawY - 2} Q ${CX + s * legX + 7} ${pawY - 14} ${CX + s * legX + 9} ${legTop}`
  const leg = (s: number) => `${legSide(s)} Z`

  const padColor = lightBelly || look.belly || pattern === 'masque' ? belly : light

  return (
    <svg viewBox="0 -10 220 230" className={className} style={silhouette ? { filter: 'brightness(0)', opacity: 0.22 } : undefined} aria-hidden>
      <defs>
        <clipPath id={id('b')}>
          <path d={bodyPath} />
        </clipPath>
        <clipPath id={id('h')}>
          <path d={headPath} />
        </clipPath>
        <clipPath id={id('l')}>
          <path d={leg(-1)} />
          <path d={leg(1)} />
        </clipPath>
        <radialGradient id={id('gb')} cx="50%" cy="30%" r="75%">
          <stop offset="0%" stopColor={light} />
          <stop offset="55%" stopColor={fur} />
          <stop offset="100%" stopColor={deep} />
        </radialGradient>
        <radialGradient id={id('gh')} cx="50%" cy="62%" r="70%">
          <stop offset="0%" stopColor={light} />
          <stop offset="60%" stopColor={fur} />
          <stop offset="100%" stopColor={deep} />
        </radialGradient>
        <radialGradient id={id('gp')} cx="50%" cy="65%" r="55%">
          <stop offset="0%" stopColor={mark} />
          <stop offset="100%" stopColor={mark} stopOpacity={0} />
        </radialGradient>
        {look.aura && (
          <radialGradient id={id('a')}>
            <stop offset="0%" stopColor={look.aura} stopOpacity={0.7} />
            <stop offset="60%" stopColor={look.aura} stopOpacity={0.22} />
            <stop offset="100%" stopColor={look.aura} stopOpacity={0} />
          </radialGradient>
        )}
      </defs>

      {look.aura && showAura && !silhouette && <circle cx={CX} cy={GROUND - 85} r={108} fill={`url(#${id('a')})`} className="cat-aura" />}

      {/* ombre au sol */}
      <ellipse cx={CX} cy={GROUND + 1} rx={rx + 16} ry={7} fill="#000" opacity={0.2} />

      {back}
      {tailUp && tail}

      {/* Fourrure longue : silhouette ébouriffée */}
      {coat === 'long' &&
        [true, false].map((withStroke) =>
          Array.from({ length: 14 }, (_, i) => {
            const t = i / 13
            const s = i % 2 ? 1 : -1
            const yy = top + 6 + t * (GROUND - top - 16)
            const xx = CX + s * (rx * (0.75 + 0.27 * Math.sin(Math.PI * (0.2 + t * 0.75))) + 1)
            const c = pattern === 'masque' && t < 0.6 ? mark : fur
            return (
              <path
                key={`fl${withStroke}${i}`}
                d={`M ${xx - s * 10} ${yy - 9} Q ${xx + s * 9} ${yy - 5} ${xx + s * 3} ${yy + 1} Q ${xx + s * 10} ${yy + 5} ${xx - s * 1} ${yy + 10} L ${xx - s * 12} ${yy + 6} Z`}
                fill={c}
                stroke={withStroke ? (luminance(c) < 0.3 ? '#060609' : outline) : 'none'}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            )
          }),
        )}

      {/* Corps */}
      <path d={bodyPath} fill={`url(#${id('gb')})`} />
      <g clipPath={`url(#${id('b')})`}>
        {bodyPattern}
        {pattern === 'points' && <ellipse cx={CX} cy={GROUND} rx={rx * 1.2} ry={ry * 0.35} fill={mark} opacity={0.55} />}
        {/* cuisses arrière */}
        {[-1, 1].map((s) => (
          <path
            key={`th${s}`}
            d={`M ${CX + s * rx * 1.02} ${GROUND - ry * 0.62} Q ${CX + s * rx * 0.35} ${GROUND - ry * 0.55} ${CX + s * rx * 0.45} ${GROUND}`}
            stroke={outline}
            strokeWidth={1.6}
            fill="none"
            opacity={0.45}
          />
        ))}
        {/* ombre de la tête sur le poitrail */}
        <ellipse cx={CX} cy={top + 6} rx={W * 0.9} ry={14} fill="#000" opacity={0.16} />
        {coat === 'long' && (
          <path
            d={`M ${CX - nw * 0.9} ${top} l 6 20 l 6 -12 l 6 18 l 6 -14 l 6 19 l 6 -15 l 6 18 l 6 -12 l 6 18 l ${nw * 1.8 - 60} -32 Z`}
            fill={lightBelly ? belly : light}
            opacity={0.9}
          />
        )}
      </g>
      {coat !== 'long' && <path d={bodyPath} fill="none" stroke={outline} strokeWidth={1.2} opacity={0.45} />}

      {/* Pieds arrière qui dépassent */}
      {[-1, 1].map((s) => (
        <ellipse key={`bf${s}`} cx={CX + s * rx * 0.66} cy={GROUND - 3} rx={11} ry={5} fill={whiteFeet ? belly : legColor} stroke={outline} strokeWidth={1.4} />
      ))}

      {/* Pattes avant */}
      {boots ? (
        [-1, 1].map((s) => (
          <g key={`boot${s}`}>
            <path d={leg(s)} fill={fur} stroke={outline} strokeWidth={1.4} />
            <path d={`M ${CX + s * legX - 10} ${pawY - 24} h 20 v 20 q 0 8 -8 8 h -12 q -6 0 -6 -6 Z`} fill="#5a3214" stroke="#2b1708" strokeWidth={2} strokeLinejoin="round" />
            <rect x={CX + s * legX - 12} y={pawY - 30} width={24} height={8} rx={3} fill="#7a4a24" stroke="#2b1708" strokeWidth={2} />
          </g>
        ))
      ) : (
        <>
          {[-1, 1].map((s) => (
            <path key={`leg${s}`} d={leg(s)} fill={legColor} />
          ))}
          <g clipPath={`url(#${id('l')})`}>
            {legPattern}
            {whiteFeet && <rect x={CX - legX - 12} y={pattern === 'chaussettes' ? pawY - 12 : legTop - 4} width={legX * 2 + 24} height={GROUND} fill={belly} />}
          </g>
          {[-1, 1].map((s) => (
            <g key={`legl${s}`}>
              <path d={legSide(s)} fill="none" stroke={outline} strokeWidth={1.3} opacity={0.55} />
              <path d={`M ${CX + s * legX - 3} ${pawY - 1} v 4 M ${CX + s * legX + 3} ${pawY - 1} v 4`} stroke={outline} strokeWidth={1.2} opacity={0.55} />
            </g>
          ))}
        </>
      )}

      {!tailUp && tail}

      {onBody}

      {/* Oreilles puis tête */}
      {ear(-1)}
      {ear(1)}
      {coat !== 'nu' &&
        [-1, 1].map((s) => (
          <path key={`ch${s}`} d={cheekFluff(s, coat === 'long')} fill={cheekColor} stroke={outline} strokeWidth={1.4} strokeLinejoin="round" />
        ))}
      <path d={headPath} fill={`url(#${id('gh')})`} />
      <g clipPath={`url(#${id('h')})`}>
        {pattern === 'points' && <ellipse cx={CX} cy={cy + H * 0.35} rx={W * 0.8} ry={H * 0.75} fill={`url(#${id('gp')})`} />}
        {/* chanfrein clair entre les yeux et le nez */}
        <ellipse cx={CX} cy={cy + H * 0.05} rx={W * 0.16} ry={H * 0.4} fill={light} opacity={0.35} />
        {(lightBelly || look.belly) && pattern !== 'calico' && (
          <>
            <ellipse cx={CX} cy={cy + H * 0.72} rx={W * 0.55} ry={H * 0.4} fill={belly} />
            {pattern === 'bicolore' && <path d={`M ${CX} ${cy - H * 0.7} L ${CX - 8} ${cy + H * 0.4} L ${CX + 8} ${cy + H * 0.4} Z`} fill={belly} />}
          </>
        )}
        {headPattern}
        {coat === 'nu' && (
          <path
            d={`M ${CX - 9} ${cy - H * 0.62} q 9 -4 18 0 M ${CX - 12} ${cy - H * 0.48} q 12 -5 24 0 M ${CX - 7} ${cy - H * 0.76} q 7 -3 14 0`}
            stroke={shade(fur, -0.25)}
            strokeWidth={1.4}
            fill="none"
            strokeLinecap="round"
          />
        )}
      </g>
      <path d={headPath} fill="none" stroke={outline} strokeWidth={1.2} opacity={0.45} />

      {/* Yeux */}
      <g className={mood === 'normal' ? 'cat-eyes' : undefined}>
        {eye(-1)}
        {eye(1)}
      </g>

      {/* Coussinets de moustaches */}
      {[-1, 1].map((s) => (
        <g key={`pad${s}`}>
          <ellipse cx={CX + s * hr * 0.17} cy={ny + H * 0.15} rx={hr * 0.2} ry={hr * 0.14} fill={padColor} opacity={0.75} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={CX + s * hr * (0.13 + i * 0.07)} cy={ny + H * (0.1 + (i % 2) * 0.08)} r={0.9} fill={dark ? '#000' : outline} opacity={0.5} />
          ))}
        </g>
      ))}

      {/* Marques foncées sur le museau */}
      {acc.has('tache-nez') && <path d={blob(CX + 2, ny + 7, hr * 0.13, rnd, 6, 0.8)} fill={mark} />}
      {acc.has('moustache') && (
        <path
          d={`M ${CX - W * 0.5} ${ny + 6} Q ${CX - W * 0.3} ${ny + H * 0.62} ${CX} ${ny + H * 0.42} Q ${CX + W * 0.3} ${ny + H * 0.62} ${CX + W * 0.5} ${ny + 6} Q ${CX + W * 0.3} ${ny + H * 0.45} ${CX} ${ny + H * 0.3} Q ${CX - W * 0.3} ${ny + H * 0.45} ${CX - W * 0.5} ${ny + 6} Z`}
          fill={mark}
        />
      )}

      {/* Nez et bouche */}
      <path
        d={`M ${CX - hr * 0.13} ${ny - 3} Q ${CX} ${ny - 5.5} ${CX + hr * 0.13} ${ny - 3} Q ${CX + hr * 0.1} ${ny + 1} ${CX} ${ny + 3} Q ${CX - hr * 0.1} ${ny + 1} ${CX - hr * 0.13} ${ny - 3} Z`}
        fill={nose}
        stroke={shade(nose, -0.35)}
        strokeWidth={1}
      />
      <ellipse cx={CX - 1.5} cy={ny - 2.6} rx={2} ry={1} fill="#fff" opacity={0.35} />
      {acc.has('sourire') ? (
        <path
          d={`M ${CX - W * 0.62} ${ny + 2} Q ${CX} ${ny + H * 0.85} ${CX + W * 0.62} ${ny + 2} Q ${CX} ${ny + H * 0.35} ${CX - W * 0.62} ${ny + 2} Z`}
          fill="#fff"
          stroke="#111"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ) : mood === 'joie' ? (
        <path d={`M ${CX - 6} ${ny + 6} Q ${CX} ${ny + 16} ${CX + 6} ${ny + 6} Z`} fill="#d9566f" stroke="#2a1a1e" strokeWidth={1.4} strokeLinejoin="round" />
      ) : (
        <path
          d={`M ${CX} ${ny + 3} v 3.5 M ${CX - 7} ${ny + 7} Q ${CX - 3} ${ny + 10} ${CX} ${ny + 6.5} Q ${CX + 3} ${ny + 10} ${CX + 7} ${ny + 7}`}
          stroke={dark ? '#000' : shade(fur, -0.6)}
          strokeWidth={1.4}
          fill="none"
          strokeLinecap="round"
        />
      )}

      {/* Moustaches et sourcils */}
      {[-1, 1].map((s) => (
        <g key={`w${s}`} stroke={whisker} strokeWidth={0.9} strokeLinecap="round" fill="none" opacity={0.9}>
          <path d={`M ${CX + s * hr * 0.3} ${ny + 4} q ${s * hr * 0.6} -8 ${s * hr * 1.25} -6`} />
          <path d={`M ${CX + s * hr * 0.3} ${ny + 6} q ${s * hr * 0.6} -2 ${s * hr * 1.3} 2`} />
          <path d={`M ${CX + s * hr * 0.3} ${ny + 8} q ${s * hr * 0.55} 3 ${s * hr * 1.15} 10`} />
          <path d={`M ${CX + s * ex * 0.7} ${ey - eh * 1.3} q ${s * 4} -8 ${s * 10} -12`} />
          <path d={`M ${CX + s * ex * 1.05} ${ey - eh * 1.2} q ${s * 4} -6 ${s * 11} -8`} />
        </g>
      ))}

      {front}
    </svg>
  )
}

export const CatSvg = memo(CatSvgInner)
