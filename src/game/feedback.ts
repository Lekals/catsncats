/**
 * Sons synthétisés (Web Audio, aucun fichier externe) et vibrations.
 * Tous les sons sont très courts pour rester agréables en boucle.
 */

let ctx: AudioContext | null = null
function readMuted() {
  try {
    return localStorage.getItem('catsncats-muted') === '1'
  } catch {
    return false
  }
}

let muted = readMuted()

export const isMuted = () => muted
export function setMuted(m: boolean) {
  muted = m
  try {
    localStorage.setItem('catsncats-muted', m ? '1' : '0')
  } catch {
    /* stockage indisponible */
  }
}

function ac(): AudioContext | null {
  if (muted) return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function vibrate(pattern: number | number[]) {
  if (muted) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* non supporté */
  }
}

function tone(
  freq: number,
  dur: number,
  { type = 'sine', gain = 0.2, delay = 0, slideTo }: { type?: OscillatorType; gain?: number; delay?: number; slideTo?: number } = {},
) {
  const a = ac()
  if (!a) return
  const t = a.currentTime + delay
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

function noise(dur: number, { gain = 0.2, delay = 0, filter = 1200, q = 1 } = {}) {
  const a = ac()
  if (!a) return
  const t = a.currentTime + delay
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const src = a.createBufferSource()
  src.buffer = buf
  const f = a.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = filter
  f.Q.value = q
  const g = a.createGain()
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(a.destination)
  src.start(t)
}

export const sfx = {
  tap() {
    tone(660, 0.06, { type: 'triangle', gain: 0.12 })
  },
  /** Miaulement : glissando de fréquence filtré. */
  meow(pitch = 1) {
    const a = ac()
    if (!a) return
    const t = a.currentTime
    const o = a.createOscillator()
    const f = a.createBiquadFilter()
    const g = a.createGain()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(520 * pitch, t)
    o.frequency.linearRampToValueAtTime(820 * pitch, t + 0.12)
    o.frequency.linearRampToValueAtTime(480 * pitch, t + 0.42)
    f.type = 'bandpass'
    f.frequency.setValueAtTime(900, t)
    f.frequency.linearRampToValueAtTime(1800, t + 0.15)
    f.frequency.linearRampToValueAtTime(700, t + 0.42)
    f.Q.value = 4
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.05)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
    o.connect(f).connect(g).connect(a.destination)
    o.start(t)
    o.stop(t + 0.5)
  },
  /** Ronronnement : bruit grave modulé. */
  purr() {
    for (let i = 0; i < 8; i++) noise(0.09, { gain: 0.25, delay: i * 0.11, filter: 120, q: 2 })
  },
  boing() {
    tone(220, 0.25, { type: 'sine', gain: 0.25, slideTo: 660 })
  },
  roll() {
    tone(300, 0.35, { type: 'triangle', gain: 0.15, slideTo: 900 })
    tone(900, 0.2, { type: 'triangle', gain: 0.1, delay: 0.3, slideTo: 450 })
  },
  hearts() {
    ;[880, 1108, 1318].forEach((f, i) => tone(f, 0.18, { type: 'sine', gain: 0.12, delay: i * 0.07 }))
  },
  /** Coup sourd du coffre qui tremble ; plus aigu à chaque étape. */
  thud(step: number) {
    tone(90 + step * 25, 0.18, { type: 'sine', gain: 0.4, slideTo: 50 })
    noise(0.08, { gain: 0.15, filter: 400 + step * 150 })
  },
  whoosh() {
    noise(0.4, { gain: 0.25, filter: 1800, q: 0.7 })
  },
  /** Explosion d'ouverture + accord selon la rareté (0 à 4). */
  burst(tier: number) {
    noise(0.5, { gain: 0.35, filter: 2500, q: 0.5 })
    tone(120, 0.4, { type: 'sine', gain: 0.4, slideTo: 40 })
    const scale = [523, 659, 784, 1046, 1318, 1568, 2093]
    const notes = scale.slice(0, 3 + tier)
    notes.forEach((f, i) => tone(f, 0.5 + tier * 0.1, { type: 'triangle', gain: 0.14, delay: 0.08 + i * 0.07 }))
    if (tier >= 3) notes.forEach((f, i) => tone(f * 2, 0.6, { type: 'sine', gain: 0.06, delay: 0.5 + i * 0.05 }))
  },
  soul() {
    tone(1200, 0.3, { type: 'sine', gain: 0.12, slideTo: 1800 })
    tone(1800, 0.3, { type: 'sine', gain: 0.08, delay: 0.1, slideTo: 2400 })
  },
  chest() {
    ;[523, 784, 1046].forEach((f, i) => tone(f, 0.15, { type: 'square', gain: 0.06, delay: i * 0.06 }))
  },
}
