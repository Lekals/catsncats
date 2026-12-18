/**
 * Chat articulé vu de profil, animé image par image.
 *
 * Le chat est un petit squelette : bassin, épaules, quatre pattes à deux segments
 * (placées par cinématique inverse), une tête et une queue en chaîne de segments.
 * Chaque « pose » donne des cibles ; on s'en approche en douceur, et la marche
 * génère un vrai cycle de pas (les pieds au sol ne glissent pas).
 *
 * Tout est construit en SVG avec le DOM natif et mis à jour sans React pour rester fluide.
 */
import type { Body, CatLook } from '../data/types'
import { luminance, seededRandom, shade } from './color'

const NS = 'http://www.w3.org/2000/svg'

export type Pose =
  | 'stand'
  | 'sit'
  | 'loaf'
  | 'sleep'
  | 'stretch'
  | 'groom'
  | 'eat'
  | 'scratch'
  | 'crouch'
  | 'headrub'
  | 'rear'
  | 'meow'

/** État piloté par le « cerveau » du chat (Home.tsx). */
export interface RigDrive {
  pose: Pose
  /** Vitesse horizontale signée (px/s) dans le repère du chat, pour la démarche. */
  speed: number
  /** Hauteur au-dessus du sol (sauts). */
  z: number
  /** Rotation du corps entier (roulade), en radians. */
  roll: number
  /** 1 = regarde à droite, -1 = à gauche. */
  facing: 1 | -1
  /** Ronronnement : petite vibration. */
  purr: boolean
}

interface V {
  x: number
  y: number
}

const BODY_K: Record<Body, { len: number; thick: number; leg: number; head: number }> = {
  bebe: { len: 0.62, thick: 0.78, leg: 0.62, head: 0.88 },
  maigre: { len: 1.0, thick: 0.78, leg: 1.05, head: 0.95 },
  normal: { len: 1.0, thick: 1.0, leg: 1.0, head: 1.0 },
  gros: { len: 1.05, thick: 1.35, leg: 0.92, head: 1.08 },
  grand: { len: 1.2, thick: 1.12, leg: 1.18, head: 1.12 },
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const approach = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt))

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  parent?.appendChild(e)
  return e
}

/** Cinématique inverse à deux os : renvoie l'articulation du milieu. */
function ik(p: V, t: V, a: number, b: number, bendSign: number): V {
  const dx = t.x - p.x
  const dy = t.y - p.y
  let d = Math.hypot(dx, dy)
  d = Math.max(Math.abs(a - b) + 0.1, Math.min(a + b - 0.01, d))
  const base = Math.atan2(dy, dx)
  const cos = (a * a + d * d - b * b) / (2 * a * d)
  const off = Math.acos(Math.max(-1, Math.min(1, cos)))
  const ang = base + bendSign * off
  return { x: p.x + Math.cos(ang) * a, y: p.y + Math.sin(ang) * a }
}

export interface CatRig {
  svg: SVGSVGElement
  /** Avance l'animation de dt secondes. */
  update(drive: RigDrive, dt: number): void
  /** Hauteur visuelle approximative (px) pour placer bulles et effets. */
  height: number
}

export function createCatRig(look: CatLook, seed: string): CatRig {
  const rnd = seededRandom(seed + ':rig')
  const bk = BODY_K[look.body ?? 'normal']
  const coat = look.coat ?? 'court'
  const pattern = look.pattern ?? 'uni'
  const acc = new Set(look.accessories ?? [])

  // ───── Couleurs ─────
  const fur = look.fur
  const mark = look.mark ?? shade(fur, -0.35)
  const belly = look.belly ?? '#f3efe8'
  const dark = luminance(fur) < 0.3
  const farShade = (c: string) => shade(c, -0.28)
  const rim = shade(fur, dark ? 0.25 : 0.35)
  const whiteLow = pattern === 'smoking' || pattern === 'bicolore' || pattern === 'chaussettes'
  const legCol = pattern === 'points' ? mark : fur
  const tailCol = pattern === 'points' || pattern === 'masque' ? mark : fur
  const headTop = pattern === 'masque' ? mark : fur
  const noseCol = coat === 'nu' ? shade(fur, -0.2) : luminance(fur) < 0.25 ? '#3b2e33' : '#d98593'

  // ───── Dimensions ─────
  const L = 66 * bk.len // longueur du torse
  const T = 30 * bk.thick // épaisseur du torse
  const legA = 23 * bk.leg
  const legB = 22 * bk.leg
  const hindA = 24 * bk.leg
  const hindB = 20 * bk.leg
  const hindC = 14 * bk.leg
  const H0 = (legA + legB) * 0.9 // hauteur des épaules debout
  const hk = bk.head * (look.body === 'bebe' ? 1.1 : 0.92) // échelle de la tête
  const tailN = 10
  const tailLen = (look.body === 'bebe' ? 44 : 62) * (0.9 + rnd() * 0.2) * (look.body === 'grand' ? 1.15 : 1)
  const tailW0 = (coat === 'long' ? 12 : coat === 'nu' ? 5 : 7.5) * (look.body === 'gros' ? 1.15 : 1)
  const legW = (coat === 'nu' ? 0.85 : 1) * (look.body === 'maigre' ? 0.85 : look.body === 'gros' ? 1.2 : 1)
  const height = H0 + T + 40 * hk

  // ───── Construction du SVG ─────
  const W = 220
  const svg = el('svg', { viewBox: `${-W / 2} ${-150} ${W} 160`, class: 'rig' })
  svg.style.overflow = 'visible'
  const uid = Math.floor(rnd() * 1e9).toString(36)
  const defs = el('defs', {}, svg)

  // Dégradé du torse : dos plus foncé, ventre éclairé par la lumière ambiante
  const gBody = el('linearGradient', { id: `tb${uid}`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs)
  el('stop', { offset: '0', 'stop-color': shade(fur, -0.12) }, gBody)
  el('stop', { offset: '0.45', 'stop-color': fur }, gBody)
  el('stop', { offset: '1', 'stop-color': shade(fur, dark ? 0.08 : -0.08) }, gBody)

  const shadow = el('ellipse', { cx: 0, cy: 2, rx: L * 0.65, ry: 5, fill: '#2a1a10', opacity: 0.22 }, svg)
  shadow.style.filter = 'blur(2px)'
  const root = el('g', {}, svg)
  svg.style.pointerEvents = 'none'
  root.style.pointerEvents = 'auto'
  const flip = el('g', {}, root)

  const farHind = el('g', {}, flip)
  const farFront = el('g', {}, flip)
  const tailG = el('g', {}, flip)
  const torsoG = el('g', {}, flip)
  const nearHind = el('g', {}, flip)
  const nearFront = el('g', {}, flip)
  const headG = el('g', {}, flip)
  // zone de toucher généreuse autour du chat
  const hit = el('ellipse', { cx: 0, cy: 0, rx: 1, ry: 1, fill: 'transparent' }, flip)

  // Pattes : trois segments dessinés en traits arrondis
  const mkLeg = (parent: SVGGElement, far: boolean, hind: boolean) => {
    const c = far ? farShade(legCol) : legCol
    const upper = el('path', { stroke: c, 'stroke-width': (hind ? 13 : 10) * legW * bk.thick ** 0.4, 'stroke-linecap': 'round', fill: 'none' }, parent)
    const lower = el('path', { stroke: c, 'stroke-width': (hind ? 7.5 : 7.5) * legW, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, parent)
    const sockCol = far ? farShade(belly) : belly
    const sock = whiteLow ? el('path', { stroke: sockCol, 'stroke-width': 7.5 * legW, 'stroke-linecap': 'round', fill: 'none' }, parent) : null
    const stripes =
      pattern === 'tigre' ? el('path', { stroke: far ? farShade(mark) : mark, 'stroke-width': 7.6 * legW, 'stroke-dasharray': '2.5 5', fill: 'none' }, parent) : null
    const bootCol = '#5a3214'
    const boot = acc.has('bottes') ? el('path', { stroke: far ? farShade(bootCol) : bootCol, 'stroke-width': 9 * legW, 'stroke-linecap': 'round', fill: 'none' }, parent) : null
    const paw = el('ellipse', { rx: 4.6 * legW, ry: 3 * legW, fill: whiteLow ? sockCol : c }, parent)
    return { upper, lower, sock, stripes, boot, paw }
  }
  const legs = {
    farHind: mkLeg(farHind, true, true),
    farFront: mkLeg(farFront, true, false),
    nearHind: mkLeg(nearHind, false, true),
    nearFront: mkLeg(nearFront, false, false),
  }

  // Queue : polygone effilé recalculé à chaque image
  const tailPath = el('path', { fill: tailCol }, tailG)
  const tailRings = pattern === 'tigre' ? el('path', { stroke: mark, fill: 'none', 'stroke-dasharray': '4 7', 'stroke-linecap': 'butt' }, tailG) : null
  const tailTip = pattern === 'masque' || pattern === 'points' ? null : look.mark && pattern === 'bicolore' ? null : null
  void tailTip

  // Torse dans son repère local (axe de la colonne, centre au milieu)
  const torsoLocal = el('g', {}, torsoG)
  const torsoD = `M ${-L / 2} 0 C ${-L / 2} ${-T * 0.66} ${-L * 0.3} ${-T * 0.56} 0 ${-T * 0.5} C ${L * 0.3} ${-T * 0.45} ${L / 2 + 2} ${-T * 0.62} ${L / 2 + 3} ${-T * 0.08} C ${L / 2 + 3} ${T * 0.38} ${L * 0.28} ${T * 0.5} 0 ${T * 0.46} C ${-L * 0.3} ${T * 0.52} ${-L / 2 - 1} ${T * 0.48} ${-L / 2} 0 Z`
  const clipT = el('clipPath', { id: `tc${uid}` }, defs)
  el('path', { d: torsoD }, clipT)
  if (coat === 'long') {
    // frange de poils sous le ventre et sur la poitrine
    let d = `M ${-L / 2 + 2} ${T * 0.3}`
    for (let i = 0; i <= 10; i++) {
      const x = -L / 2 + 2 + (i / 10) * (L + 2)
      d += ` L ${x + 3} ${T * 0.5 + 5 + (i % 2) * 3} L ${x + 6} ${T * 0.42}`
    }
    el('path', { d: d + ' Z', fill: pattern === 'smoking' || pattern === 'bicolore' ? belly : fur }, torsoLocal)
    el('path', { d: `M ${L / 2 - 6} ${-T * 0.4} l 12 6 l -4 4 l 9 5 l -6 3 l 7 7 l -12 2 Z`, fill: pattern === 'smoking' || pattern === 'bicolore' ? belly : fur }, torsoLocal)
  }
  el('path', { d: torsoD, fill: `url(#tb${uid})` }, torsoLocal)
  const pat = el('g', { 'clip-path': `url(#tc${uid})` }, torsoLocal)

  if (pattern === 'tigre') {
    for (let i = 0; i < 7; i++) {
      const x = -L / 2 + 8 + i * (L - 12) / 6
      el('path', { d: `M ${x - 3} ${-T * 0.6} Q ${x + 3} ${-T * 0.1} ${x - 1 + rnd() * 3} ${T * 0.18}`, stroke: mark, 'stroke-width': 3.6, fill: 'none', 'stroke-linecap': 'round' }, pat)
    }
  } else if (pattern === 'taches') {
    for (let i = 0; i < 10; i++) el('ellipse', { cx: -L / 2 + rnd() * L, cy: -T * 0.4 + rnd() * T * 0.6, rx: 2.5 + rnd() * 3, ry: 2 + rnd() * 2, fill: mark }, pat)
  } else if (pattern === 'calico') {
    el('ellipse', { cx: -L * 0.2, cy: -T * 0.35, rx: L * 0.25, ry: T * 0.35, fill: mark }, pat)
    el('ellipse', { cx: L * 0.25, cy: -T * 0.2, rx: L * 0.18, ry: T * 0.3, fill: look.belly ?? shade(mark, -0.35) }, pat)
  } else if (pattern === 'smoking') {
    el('path', { d: `M ${L * 0.05} ${T} Q ${L * 0.2} ${T * 0.1} ${L / 2 + 4} ${-T * 0.25} L ${L / 2 + 4} ${T} Z`, fill: belly }, pat)
    el('ellipse', { cx: 0, cy: T * 0.5, rx: L * 0.4, ry: T * 0.16, fill: belly }, pat)
  } else if (pattern === 'bicolore') {
    el('path', { d: `M ${-L / 2 - 2} ${T * 0.15} Q 0 ${-T * 0.05} ${L / 2 + 4} ${-T * 0.35} L ${L / 2 + 4} ${T} L ${-L / 2 - 2} ${T} Z`, fill: belly }, pat)
  } else if (pattern === 'masque') {
    el('path', { d: `M ${-L / 2 - 2} ${-T} L ${L * 0.25} ${-T} Q ${L * 0.15} ${-T * 0.2} ${-L * 0.1} ${-T * 0.05} Q ${-L * 0.35} ${T * 0.1} ${-L / 2 - 2} ${-T * 0.05} Z`, fill: mark }, pat)
  } else if (pattern === 'points') {
    el('ellipse', { cx: 0, cy: T * 0.6, rx: L * 0.7, ry: T * 0.25, fill: mark, opacity: 0.35 }, pat)
  }
  // lumière douce sur le dos et ombre sous le ventre (style peint)
  el('path', { d: `M ${-L * 0.42} ${-T * 0.5} Q 0 ${-T * 0.62} ${L * 0.42} ${-T * 0.5}`, stroke: rim, 'stroke-width': 3, fill: 'none', opacity: 0.55, 'stroke-linecap': 'round' }, pat)
  el('ellipse', { cx: 0, cy: T * 0.62, rx: L * 0.6, ry: T * 0.3, fill: '#000', opacity: 0.16 }, pat)
  const breathe = torsoLocal

  // ───── Tête (profil, regarde vers la droite) ─────
  const head = el('g', {}, headG)
  const hs = (n: number) => n * hk
  const headD = `M ${hs(-9)} ${hs(-4)} C ${hs(-10)} ${hs(-20)} ${hs(4)} ${hs(-26)} ${hs(15)} ${hs(-21)} C ${hs(22)} ${hs(-18)} ${hs(24)} ${hs(-11)} ${hs(27)} ${hs(-6)} C ${hs(30)} ${hs(-3)} ${hs(29)} ${hs(2)} ${hs(25)} ${hs(4)} C ${hs(21)} ${hs(8)} ${hs(13)} ${hs(9)} ${hs(6)} ${hs(8)} C ${hs(-2)} ${hs(7)} ${hs(-9)} ${hs(5)} ${hs(-9)} ${hs(-4)} Z`
  const earFar = el('path', { d: `M ${hs(-6)} ${hs(-15)} L ${hs(-6)} ${hs(-34)} L ${hs(5)} ${hs(-22)} Z`, fill: farShade(headTop), 'stroke-linejoin': 'round' }, head)
  void earFar
  const clipH = el('clipPath', { id: `hc${uid}` }, defs)
  el('path', { d: headD }, clipH)
  el('path', { d: headD, fill: fur }, head)
  const hp = el('g', { 'clip-path': `url(#hc${uid})` }, head)
  // museau / joues claires
  if (pattern === 'smoking' || pattern === 'bicolore' || look.belly) el('path', { d: `M ${hs(12)} ${hs(-4)} Q ${hs(30)} ${hs(-8)} ${hs(30)} ${hs(4)} L ${hs(4)} ${hs(12)} Q ${hs(4)} ${hs(0)} ${hs(12)} ${hs(-4)} Z`, fill: belly }, hp)
  if (pattern === 'masque') {
    el('path', { d: `M ${hs(-12)} ${hs(-30)} L ${hs(20)} ${hs(-30)} Q ${hs(14)} ${hs(-14)} ${hs(10)} ${hs(-8)} Q ${hs(0)} ${hs(-6)} ${hs(-12)} ${hs(0)} Z`, fill: mark }, hp)
  }
  if (pattern === 'tigre') {
    for (let i = 0; i < 3; i++) el('path', { d: `M ${hs(2 + i * 5)} ${hs(-24)} l ${hs(1)} ${hs(7)}`, stroke: mark, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, hp)
    el('path', { d: `M ${hs(0)} ${hs(-4)} q ${hs(6)} ${hs(-2)} ${hs(10)} ${hs(-6)} M ${hs(-2)} ${hs(1)} q ${hs(6)} ${hs(-1)} ${hs(11)} ${hs(-3)}`, stroke: mark, 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' }, hp)
  }
  if (pattern === 'taches' || pattern === 'calico') el('ellipse', { cx: hs(0), cy: hs(-14), rx: hs(8), ry: hs(6), fill: mark }, hp)
  if (pattern === 'points') el('ellipse', { cx: hs(26), cy: hs(0), rx: hs(14), ry: hs(11), fill: mark, opacity: 0.85 }, hp)
  if (look.blaze) el('path', { d: `M ${hs(6)} ${hs(-26)} Q ${hs(20)} ${hs(-18)} ${hs(27)} ${hs(-7)} L ${hs(22)} ${hs(-5)} Q ${hs(16)} ${hs(-14)} ${hs(2)} ${hs(-24)} Z`, fill: belly }, hp)
  if (acc.has('moustache')) el('path', { d: `M ${hs(25)} ${hs(4)} Q ${hs(18)} ${hs(11)} ${hs(8)} ${hs(8)} Q ${hs(16)} ${hs(7)} ${hs(22)} ${hs(3)} Z`, fill: mark }, hp)
  if (acc.has('tache-nez')) el('ellipse', { cx: hs(27), cy: hs(0), rx: hs(2.6), ry: hs(2), fill: mark }, hp)
  el('path', { d: `M ${hs(-6)} ${hs(-14)} Q ${hs(6)} ${hs(-24)} ${hs(16)} ${hs(-20)}`, stroke: rim, 'stroke-width': 2.4, fill: 'none', opacity: 0.5 }, hp)
  // oreille proche
  el('path', { d: `M ${hs(-3)} ${hs(-18)} L ${hs(1)} ${hs(-37)} L ${hs(11)} ${hs(-22)} Z`, fill: headTop, 'stroke-linejoin': 'round' }, head)
  el('path', { d: `M ${hs(0)} ${hs(-20)} L ${hs(2)} ${hs(-32)} L ${hs(8)} ${hs(-22)} Z`, fill: dark || pattern === 'masque' ? '#7a4a58' : '#e9a0ae' }, head)
  if (look.ears === 'plumets') el('path', { d: `M ${hs(1)} ${hs(-37)} l ${hs(-1)} ${hs(-6)} M ${hs(1)} ${hs(-37)} l ${hs(3)} ${hs(-5)}`, stroke: mark, 'stroke-width': 1.5, 'stroke-linecap': 'round' }, head)
  // œil
  const eyeCol = look.eyes
  const eyeG = el('g', {}, head)
  el('path', { d: `M ${hs(12)} ${hs(-11)} Q ${hs(16)} ${hs(-16)} ${hs(21)} ${hs(-11)} Q ${hs(16)} ${hs(-7)} ${hs(12)} ${hs(-11)} Z`, fill: eyeCol }, eyeG)
  el('ellipse', { cx: hs(17.5), cy: hs(-11.2), rx: hs(1.1), ry: hs(3), fill: '#0c0a0c' }, eyeG)
  el('circle', { cx: hs(16.4), cy: hs(-12.6), r: hs(0.9), fill: '#fff' }, eyeG)
  const lid = el('path', { d: `M ${hs(12)} ${hs(-11)} Q ${hs(16)} ${hs(-8.5)} ${hs(21)} ${hs(-11)}`, stroke: '#141014', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }, head)
  const lidFill = el('path', { d: `M ${hs(11.5)} ${hs(-11)} Q ${hs(16)} ${hs(-17)} ${hs(21.5)} ${hs(-11)} Q ${hs(16)} ${hs(-8.5)} ${hs(11.5)} ${hs(-11)} Z`, fill: headTop === mark && pattern === 'masque' ? fur : fur }, head)
  // nez, bouche, moustaches
  el('path', { d: `M ${hs(26)} ${hs(-6)} L ${hs(29.5)} ${hs(-5)} L ${hs(28)} ${hs(-2.5)} Z`, fill: noseCol, 'stroke-linejoin': 'round' }, head)
  const mouth = el('path', { d: `M ${hs(27)} ${hs(1)} Q ${hs(24)} ${hs(4)} ${hs(20)} ${hs(3)}`, stroke: '#2a1a1e', 'stroke-width': 1.1, fill: 'none', 'stroke-linecap': 'round' }, head)
  const mouthOpen = el('path', { d: `M ${hs(27)} ${hs(1)} Q ${hs(24)} ${hs(9)} ${hs(19)} ${hs(4)} Z`, fill: '#b5455e' }, head)
  const wc = luminance(fur) < 0.55 ? '#f4f4f4' : '#8a8080'
  el('path', { d: `M ${hs(23)} ${hs(0)} l ${hs(18)} ${hs(-4)} M ${hs(23)} ${hs(1)} l ${hs(18)} ${hs(2)} M ${hs(22)} ${hs(2)} l ${hs(15)} ${hs(7)}`, stroke: wc, 'stroke-width': 0.7, opacity: 0.85 }, head)

  // Accessoires de tête et de cou (version profil)
  const gold = '#f2c14e'
  if (acc.has('collier') || acc.has('grelot')) {
    el('path', { d: `M ${hs(-4)} ${hs(3)} Q ${hs(2)} ${hs(12)} ${hs(8)} ${hs(9)}`, stroke: '#c8323f', 'stroke-width': hs(3.5), fill: 'none', 'stroke-linecap': 'round' }, head)
    el('circle', { cx: hs(5), cy: hs(13), r: hs(acc.has('grelot') ? 3.2 : 2.2), fill: gold }, head)
  }
  if (acc.has('echarpe')) el('path', { d: `M ${hs(-6)} ${hs(2)} Q ${hs(3)} ${hs(14)} ${hs(10)} ${hs(8)} L ${hs(4)} ${hs(22)} L ${hs(-2)} ${hs(18)} Z`, fill: '#c8323f' }, head)
  if (acc.has('noeud-pap')) el('path', { d: `M ${hs(6)} ${hs(10)} l ${hs(-5)} ${hs(-4)} v ${hs(8)} Z M ${hs(6)} ${hs(10)} l ${hs(5)} ${hs(-4)} v ${hs(8)} Z`, fill: '#222' }, head)
  if (acc.has('cravate')) el('path', { d: `M ${hs(6)} ${hs(9)} l ${hs(-3)} ${hs(3)} l ${hs(3)} ${hs(14)} l ${hs(3)} ${hs(-14)} Z`, fill: '#b01e2b' }, head)
  if (acc.has('noeud')) el('path', { d: `M ${hs(9)} ${hs(-25)} q ${hs(-8)} ${hs(-8)} ${hs(-9)} ${hs(0)} q ${hs(1)} ${hs(7)} ${hs(9)} ${hs(0)} q ${hs(8)} ${hs(-8)} ${hs(9)} ${hs(0)} q ${hs(-1)} ${hs(7)} ${hs(-9)} ${hs(0)} Z`, fill: '#e8456b' }, head)
  if (acc.has('fleur')) el('circle', { cx: hs(10), cy: hs(-25), r: hs(4), fill: '#ff8fb1', stroke: '#fff', 'stroke-width': 1 }, head)
  if (acc.has('lunettes')) el('circle', { cx: hs(16.5), cy: hs(-11), r: hs(5), fill: 'rgba(255,255,255,0.15)', stroke: '#2b2b2b', 'stroke-width': 1.4 }, head)
  if (acc.has('lunettes-noires')) el('path', { d: `M ${hs(10)} ${hs(-14)} h ${hs(13)} q ${hs(0)} ${hs(8)} ${hs(-6)} ${hs(8)} q ${hs(-7)} 0 ${hs(-7)} ${hs(-8)} Z M ${hs(-4)} ${hs(-13)} H ${hs(10)}`, fill: '#111', stroke: '#111', 'stroke-width': 1.2 }, head)
  if (acc.has('cornes')) el('path', { d: `M ${hs(4)} ${hs(-23)} Q ${hs(4)} ${hs(-36)} ${hs(12)} ${hs(-40)} Q ${hs(8)} ${hs(-32)} ${hs(10)} ${hs(-21)} Z`, fill: '#2a0505', stroke: '#ff2a00', 'stroke-width': 1 }, head)
  if (acc.has('couronne')) el('path', { d: `M ${hs(-4)} ${hs(-24)} l ${hs(-1)} ${hs(-10)} l ${hs(5)} ${hs(5)} l ${hs(4)} ${hs(-8)} l ${hs(4)} ${hs(8)} l ${hs(5)} ${hs(-5)} l ${hs(-1)} ${hs(10)} Z`, fill: gold }, head)
  if (acc.has('aureole')) el('ellipse', { cx: hs(4), cy: hs(-40), rx: hs(9), ry: hs(2.5), fill: 'none', stroke: gold, 'stroke-width': 2 }, head)
  if (acc.has('lune')) el('path', { d: `M ${hs(8)} ${hs(-23)} a ${hs(4)} ${hs(4)} 0 1 0 ${hs(4)} ${hs(4)} a ${hs(3)} ${hs(3)} 0 1 1 ${hs(-4)} ${hs(-4)} Z`, fill: gold }, head)
  if (acc.has('bandana')) el('path', { d: `M ${hs(-9)} ${hs(-10)} Q ${hs(4)} ${hs(-30)} ${hs(20)} ${hs(-18)} Q ${hs(6)} ${hs(-16)} ${hs(-9)} ${hs(-10)} Z M ${hs(-9)} ${hs(-10)} l ${hs(-7)} ${hs(4)} l ${hs(2)} ${hs(-8)} Z`, fill: '#c8323f' }, head)
  if (acc.has('casque')) {
    el('path', { d: `M ${hs(-2)} ${hs(-4)} Q ${hs(-4)} ${hs(-34)} ${hs(14)} ${hs(-28)}`, stroke: '#333', 'stroke-width': 3, fill: 'none' }, head)
    el('ellipse', { cx: hs(0), cy: hs(-4), rx: hs(5), ry: hs(7), fill: '#ff4d8d', stroke: '#333', 'stroke-width': 1.5 }, head)
  }
  if (acc.has('chapeau-sorciere')) el('path', { d: `M ${hs(-16)} ${hs(-21)} Q ${hs(4)} ${hs(-27)} ${hs(24)} ${hs(-21)} Q ${hs(6)} ${hs(-19)} ${hs(-16)} ${hs(-21)} Z M ${hs(-6)} ${hs(-23)} Q ${hs(2)} ${hs(-40)} ${hs(-6)} ${hs(-52)} Q ${hs(10)} ${hs(-42)} ${hs(14)} ${hs(-24)} Z`, fill: '#2d2350' }, head)
  if (acc.has('chapeau-plume')) {
    el('path', { d: `M ${hs(-18)} ${hs(-22)} Q ${hs(4)} ${hs(-30)} ${hs(24)} ${hs(-22)} Q ${hs(4)} ${hs(-18)} ${hs(-18)} ${hs(-22)} Z M ${hs(-6)} ${hs(-24)} Q ${hs(4)} ${hs(-40)} ${hs(14)} ${hs(-25)} Z`, fill: '#7a4a24' }, head)
    el('path', { d: `M ${hs(-4)} ${hs(-30)} Q ${hs(-20)} ${hs(-44)} ${hs(-26)} ${hs(-30)}`, stroke: '#e84a4a', 'stroke-width': hs(4), fill: 'none', 'stroke-linecap': 'round' }, head)
  }
  if (acc.has('sourire')) el('path', { d: `M ${hs(28)} ${hs(0)} Q ${hs(20)} ${hs(12)} ${hs(6)} ${hs(2)} Q ${hs(18)} ${hs(6)} ${hs(28)} ${hs(0)} Z`, fill: '#fff', stroke: '#111', 'stroke-width': 1 }, head)

  // ───── État animé ─────
  const st = {
    hipX: -L * 0.36,
    hipH: H0,
    shX: L * 0.36,
    shH: H0,
    headPitch: 0,
    headLift: 0,
    tailBase: -1.9,
    tailCurl: 0.12,
    tailSway: 0.15,
    eyes: 0,
    mouth: 0,
    flip: 1,
    gait: 0,
    phase: rnd(),
    feet: [
      { x: -L * 0.34, y: 0 },
      { x: L * 0.38, y: 0 },
      { x: -L * 0.34, y: 0 },
      { x: L * 0.38, y: 0 },
    ],
    tail: Array.from({ length: tailN }, (_, i) => -1.9 + i * 0.1),
    t: rnd() * 10,
    blinkAt: 1 + rnd() * 3,
  }

  /** Cible de pose (hors marche). feet: [arrière loin, avant loin, arrière près, avant près] */
  interface PoseTarget {
    hipX: number
    hipH: number
    shX: number
    shH: number
    headPitch: number
    headLift: number
    tailBase: number
    tailCurl: number
    tailSway: number
    eyes: number
    mouth: number
    feet: V[]
  }
  function poseTarget(p: Pose, t: number): PoseTarget {
    const base: PoseTarget = {
      hipX: -L * 0.36,
      hipH: H0,
      shX: L * 0.36,
      shH: H0 * 1.02,
      headPitch: -0.08,
      headLift: 0,
      tailBase: -1.95,
      tailCurl: 0.14,
      tailSway: 0.18,
      eyes: 0,
      mouth: 0,
      feet: [
        { x: -L * 0.32, y: 0 },
        { x: L * 0.4, y: 0 },
        { x: -L * 0.4, y: 0 },
        { x: L * 0.34, y: 0 },
      ],
    }
    switch (p) {
      case 'stand':
        return base
      case 'sit':
      case 'meow':
        return {
          ...base,
          hipX: -L * 0.2,
          hipH: T * 0.42,
          shX: L * 0.24,
          shH: H0 * 1.22,
          headPitch: p === 'meow' ? -0.45 : -0.12,
          tailBase: 2.6,
          tailCurl: -0.04,
          tailSway: 0.06,
          mouth: p === 'meow' ? 1 : 0,
          feet: [
            { x: -L * 0.02, y: 0 },
            { x: L * 0.3, y: 0 },
            { x: -L * 0.06, y: 0 },
            { x: L * 0.26, y: 0 },
          ],
        }
      case 'loaf':
      case 'sleep': {
        const s = p === 'sleep'
        return {
          ...base,
          hipX: -L * 0.36,
          hipH: T * 0.45,
          shX: L * 0.36,
          shH: T * (s ? 0.42 : 0.5),
          headPitch: s ? 0.55 : 0.05,
          headLift: s ? hs(4) : 0,
          tailBase: s ? 2.1 : 2.75,
          tailCurl: s ? -0.2 : 0.03,
          tailSway: 0.03,
          eyes: s ? 1 : 0.55,
          feet: [
            { x: -L * 0.22, y: 0 },
            { x: L * 0.46, y: 0 },
            { x: -L * 0.26, y: 0 },
            { x: L * 0.5, y: 0 },
          ],
        }
      }
      case 'stretch':
        return {
          ...base,
          hipX: -L * 0.32,
          hipH: H0 * 1.12,
          shX: L * 0.44,
          shH: T * 0.5,
          headPitch: -0.45,
          tailBase: -1.55,
          tailCurl: 0.03,
          tailSway: 0.05,
          eyes: 0.7,
          mouth: 1,
          feet: [
            { x: -L * 0.32, y: 0 },
            { x: L * 0.85, y: 0 },
            { x: -L * 0.38, y: 0 },
            { x: L * 0.8, y: 0 },
          ],
        }
      case 'groom': {
        const lick = Math.sin(t * 9) * 0.12
        return {
          ...poseTarget('sit', t),
          headPitch: 0.85 + lick,
          headLift: hs(4),
          eyes: 0.8,
          feet: [
            { x: -L * 0.02, y: 0 },
            { x: L * 0.3, y: 0 },
            { x: -L * 0.06, y: 0 },
            { x: L * 0.36, y: -H0 * 0.95 + Math.sin(t * 9) * 3 },
          ],
        }
      }
      case 'eat':
        return {
          ...base,
          hipH: H0 * 0.98,
          shH: H0 * 0.72,
          shX: L * 0.34,
          headPitch: 1.25 + Math.sin(t * 7) * 0.08,
          headLift: hs(12),
          tailBase: -2.75,
          tailCurl: 0.12,
          tailSway: 0.1,
          eyes: 0.3,
          feet: [
            { x: -L * 0.32, y: 0 },
            { x: L * 0.34, y: 0 },
            { x: -L * 0.4, y: 0 },
            { x: L * 0.42, y: 0 },
          ],
        }
      case 'scratch':
      case 'rear': {
        const a = Math.sin(t * (p === 'scratch' ? 11 : 7))
        const b = Math.sin(t * (p === 'scratch' ? 11 : 7) + Math.PI)
        return {
          ...base,
          hipX: -L * 0.18,
          hipH: H0 * 0.8,
          shX: L * 0.05,
          shH: H0 * 2.1,
          headPitch: p === 'scratch' ? 0.15 : -0.2,
          tailBase: -2.5,
          tailCurl: 0.12,
          tailSway: 0.3,
          eyes: p === 'scratch' ? 0.5 : 0,
          feet: [
            { x: -L * 0.12, y: 0 },
            { x: L * 0.42, y: -H0 * 1.9 + a * 7 },
            { x: -L * 0.22, y: 0 },
            { x: L * 0.42, y: -H0 * 1.7 + b * 7 },
          ],
        }
      }
      case 'crouch':
        return {
          ...base,
          hipX: -L * 0.36 + Math.sin(t * 22) * 2.5,
          hipH: H0 * 0.78,
          shH: H0 * 0.5,
          headPitch: -0.05,
          headLift: -hs(2),
          tailBase: -2.95,
          tailCurl: 0.05,
          tailSway: 0.35,
          feet: [
            { x: -L * 0.3, y: 0 },
            { x: L * 0.44, y: 0 },
            { x: -L * 0.36, y: 0 },
            { x: L * 0.48, y: 0 },
          ],
        }
      case 'headrub':
        return {
          ...base,
          shH: H0 * 0.92,
          shX: L * 0.4,
          headPitch: 0.35 + Math.sin(t * 3) * 0.12,
          headLift: -hs(4),
          tailBase: -1.7,
          tailCurl: 0.32,
          tailSway: 0.2,
          eyes: 1,
        }
    }
  }

  function legPath(hip: V, foot: V, hind: boolean, isFar: boolean, L4: ReturnType<typeof mkLeg>) {
    let d1: string
    let d2: string
    let sockFrom: V
    let pawAt: V
    // Pattes repliées (couché) : on raccourcit les os pour que le genou ne dépasse pas du dos
    const reach = Math.hypot(foot.x - hip.x, foot.y - hip.y)
    const k = Math.max(0.3, Math.min(1, reach / ((hind ? hindA + hindB + hindC : legA + legB) * 0.82)))
    if (hind) {
      const hock = { x: foot.x - 5 * bk.leg * k, y: foot.y - hindC * k }
      const knee = ik(hip, hock, hindA * k, hindB * k, -1)
      d1 = `M ${hip.x} ${hip.y} L ${knee.x} ${knee.y}`
      d2 = `M ${knee.x} ${knee.y} L ${hock.x} ${hock.y} L ${foot.x} ${foot.y - 2}`
      sockFrom = hock
      pawAt = foot
    } else {
      const elbow = ik(hip, foot, legA * k, legB * k, 1)
      d1 = `M ${hip.x} ${hip.y} L ${elbow.x} ${elbow.y}`
      d2 = `M ${elbow.x} ${elbow.y} L ${foot.x} ${foot.y - 2}`
      sockFrom = { x: lerp(elbow.x, foot.x, 0.55), y: lerp(elbow.y, foot.y, 0.55) }
      pawAt = foot
    }
    L4.upper.setAttribute('d', d1)
    L4.lower.setAttribute('d', d2)
    if (L4.sock) L4.sock.setAttribute('d', `M ${sockFrom.x} ${sockFrom.y} L ${foot.x} ${foot.y - 2}`)
    if (L4.stripes) L4.stripes.setAttribute('d', d2)
    if (L4.boot) L4.boot.setAttribute('d', `M ${sockFrom.x} ${sockFrom.y} L ${foot.x} ${foot.y - 2}`)
    L4.paw.setAttribute('cx', String(pawAt.x + 2))
    L4.paw.setAttribute('cy', String(pawAt.y - 2))
    void isFar
  }

  function update(drive: RigDrive, dt: number) {
    st.t += dt
    const t = st.t
    const speed = Math.abs(drive.speed)
    const moving = speed > 3
    st.gait = approach(st.gait, moving ? 1 : 0, 7, dt)
    const run = speed > 95

    // Cycle de pas : avance avec la distance parcourue
    const strideD = run ? 95 * bk.leg : 46 * bk.leg + speed * 0.12
    st.phase = (st.phase + (speed * dt) / strideD) % 1
    const target = poseTarget(moving ? 'stand' : drive.pose, t)

    const rate = 7
    st.hipX = approach(st.hipX, target.hipX, rate, dt)
    st.hipH = approach(st.hipH, target.hipH, rate, dt)
    st.shX = approach(st.shX, target.shX, rate, dt)
    st.shH = approach(st.shH, target.shH, rate, dt)
    st.headPitch = approach(st.headPitch, target.headPitch + (moving ? 0.12 : 0), 6, dt)
    st.headLift = approach(st.headLift, target.headLift, 6, dt)
    st.tailBase = approach(st.tailBase, moving ? (run ? -2.85 : -1.75) : target.tailBase, 4, dt)
    st.tailCurl = approach(st.tailCurl, moving ? (run ? 0.03 : 0.16) : target.tailCurl, 4, dt)
    st.tailSway = approach(st.tailSway, moving ? 0.12 : target.tailSway, 3, dt)
    st.mouth = approach(st.mouth, target.mouth, 10, dt)

    // Clignement
    let eyes = target.eyes
    if (t > st.blinkAt) {
      if (t > st.blinkAt + 0.13) st.blinkAt = t + 2.5 + Math.random() * 4
      else eyes = 1
    }
    st.eyes = approach(st.eyes, eyes, 18, dt)

    // Pieds : démarche (marche latérale ou galop) mélangée à la pose
    const stance = run ? 0.42 : 0.62
    const offsets = run ? [0.1, 0.55, 0, 0.62] : [0.5, 0.75, 0, 0.25]
    const amp = stance * strideD
    const lift = (run ? 12 : 7) * bk.leg
    const baseX = [-L * 0.34, L * 0.38, -L * 0.34, L * 0.38]
    for (let i = 0; i < 4; i++) {
      const ph = (st.phase + offsets[i]) % 1
      let gx: number
      let gy: number
      if (ph < stance) {
        const u = ph / stance
        gx = baseX[i] + amp / 2 - u * amp
        gy = 0
      } else {
        const u = (ph - stance) / (1 - stance)
        gx = baseX[i] - amp / 2 + (u * u * (3 - 2 * u)) * amp
        gy = -Math.sin(u * Math.PI) * lift
      }
      const pf = target.feet[i]
      const fx = lerp(pf.x, gx, st.gait)
      const fy = lerp(pf.y, gy, st.gait)
      st.feet[i].x = approach(st.feet[i].x, fx, moving ? 40 : 9, dt)
      st.feet[i].y = approach(st.feet[i].y, fy, moving ? 40 : 9, dt)
    }

    // Balancement du corps pendant la marche
    const bob = st.gait * Math.sin(st.phase * Math.PI * 4) * (run ? 3.5 : 1.6)
    const pitchRun = run ? Math.sin(st.phase * Math.PI * 2) * 5 : 0
    const purr = drive.purr ? Math.sin(t * 90) * 0.6 : 0
    const breath = Math.sin(t * (drive.pose === 'sleep' ? 2.2 : 3.2)) * (moving ? 0 : 0.9)

    const hip: V = { x: st.hipX, y: -st.hipH + bob - pitchRun + purr }
    const sh: V = { x: st.shX, y: -st.shH - bob * 0.6 + pitchRun + purr }
    const ang = Math.atan2(sh.y - hip.y, sh.x - hip.x)
    const len = Math.hypot(sh.x - hip.x, sh.y - hip.y)
    const mid = { x: (hip.x + sh.x) / 2, y: (hip.y + sh.y) / 2 }
    const sx = len / (L * 0.72)
    torsoG.setAttribute('transform', `translate(${mid.x} ${mid.y}) rotate(${(ang * 180) / Math.PI}) scale(${sx} 1)`)
    breathe.setAttribute('transform', `scale(1 ${1 + breath * 0.02})`)

    // Pattes (les pattes éloignées sont un peu décalées pour la profondeur)
    const off = { x: 3, y: -2 }
    legPath({ x: hip.x + off.x, y: hip.y + off.y + 4 }, { x: st.feet[0].x + off.x, y: st.feet[0].y + off.y }, true, true, legs.farHind)
    legPath({ x: sh.x + off.x, y: sh.y + off.y + 4 }, { x: st.feet[1].x + off.x, y: st.feet[1].y + off.y }, false, true, legs.farFront)
    legPath({ x: hip.x, y: hip.y + 5 }, st.feet[2], true, false, legs.nearHind)
    legPath({ x: sh.x, y: sh.y + 5 }, st.feet[3], false, false, legs.nearFront)

    // Tête : au bout du cou, suit les épaules
    const c = Math.cos(ang)
    const s = Math.sin(ang)
    const nx = sh.x + c * (L * 0.1) - s * (-T * 0.42)
    const ny = sh.y + s * (L * 0.1) + c * (-T * 0.42) + st.headLift - bob * 0.3
    const look = moving ? 0 : Math.sin(t * 0.7) * 0.06
    headG.setAttribute('transform', `translate(${nx} ${ny}) rotate(${((st.headPitch + look) * 180) / Math.PI})`)

    // Paupières et bouche
    const e = st.eyes
    lidFill.style.opacity = String(Math.min(1, e * 1.3))
    lidFill.setAttribute('d', `M ${hs(11.5)} ${hs(-11)} Q ${hs(16)} ${hs(-17 + 6 * e)} ${hs(21.5)} ${hs(-11)} Q ${hs(16)} ${hs(-8.5)} ${hs(11.5)} ${hs(-11)} Z`)
    lid.style.opacity = String(e > 0.5 ? 1 : 0.25)
    mouthOpen.style.opacity = String(st.mouth)
    mouth.style.opacity = String(1 - st.mouth)

    // Queue : chaîne de segments avec retard et ondulation
    const base: V = { x: hip.x - c * L * 0.12 + s * T * 0.3, y: hip.y - s * L * 0.12 - c * T * 0.3 }
    const seg = tailLen / tailN
    const pts: V[] = [base]
    const swayF = moving ? 4 : 1.6
    for (let i = 0; i < tailN; i++) {
      const tgt = st.tailBase + st.tailCurl * i * (i > tailN * 0.55 ? 1.6 : 0.6) + Math.sin(t * swayF - i * 0.55) * st.tailSway * (0.3 + i / tailN)
      st.tail[i] = approach(st.tail[i], tgt, 9 - i * 0.5, dt)
      const p = pts[i]
      pts.push({ x: p.x + Math.cos(st.tail[i]) * seg, y: Math.min(-1, p.y + Math.sin(st.tail[i]) * seg) })
    }
    let left = ''
    let right = ''
    for (let i = 0; i <= tailN; i++) {
      const p = pts[i]
      const q = pts[Math.min(tailN, i + 1)]
      const r = pts[Math.max(0, i - 1)]
      const tx = q.x - r.x
      const ty = q.y - r.y
      const tl = Math.hypot(tx, ty) || 1
      const w = (tailW0 * (1 - (i / tailN) * 0.55)) / 2
      const nx2 = (-ty / tl) * w
      const ny2 = (tx / tl) * w
      left += `${i ? ' L' : 'M'} ${p.x + nx2} ${p.y + ny2}`
      right = ` L ${p.x - nx2} ${p.y - ny2}` + right
    }
    const tip = pts[tailN]
    tailPath.setAttribute('d', `${left} A ${tailW0 * 0.23} ${tailW0 * 0.23} 0 0 1 ${tip.x} ${tip.y}${right} Z`)
    if (tailRings) {
      tailRings.setAttribute('d', 'M ' + pts.map((p) => `${p.x} ${p.y}`).join(' L '))
      tailRings.setAttribute('stroke-width', String(tailW0 * 0.9))
    }

    // Retournement, saut, roulade
    st.flip = approach(st.flip, drive.facing, 9, dt)
    const fl = Math.abs(st.flip) < 0.08 ? Math.sign(st.flip || 1) * 0.08 : st.flip
    flip.setAttribute('transform', `scale(${fl} 1)`)
    const rollDeg = (drive.roll * 180) / Math.PI
    root.setAttribute('transform', `translate(0 ${-drive.z}) rotate(${rollDeg} 0 ${-H0 * 0.6})`)
    shadow.setAttribute('rx', String(L * 0.65 * Math.max(0.4, 1 - drive.z / 120)))
    shadow.setAttribute('opacity', String(0.22 * Math.max(0.3, 1 - drive.z / 100)))
  }

  hit.setAttribute('cx', '6')
  hit.setAttribute('cy', String(-H0 * 0.8))
  hit.setAttribute('rx', String(L * 0.75))
  hit.setAttribute('ry', String(H0 * 0.95))
  update({ pose: 'stand', speed: 0, z: 0, roll: 0, facing: 1, purr: false }, 0.016)
  return { svg, update, height }
}
