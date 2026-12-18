import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { CatSvg, type CatMood } from '../cat/CatSvg'
import { RARITIES, RARITY } from '../data/rarities'
import type { OpenResult } from '../game/state'
import { sfx, vibrate } from '../game/feedback'
import { Burst } from './Particles'
import { Chest } from './Chest'
import { SoulIcon } from './icons'

interface Props {
  result: OpenResult
  chestsLeft: number
  onAgain: () => void
  onClose: () => void
}

type Phase = 'drop' | 'charge' | 'burst' | 'reveal'

const BEAT_MS = 620

/**
 * Mise en scène d'ouverture :
 *  1. le coffre tombe,
 *  2. il tremble de plus en plus fort (le joueur peut taper pour accélérer) ;
 *     la lumière qui s'échappe monte de rareté en rareté jusqu'à la vraie,
 *  3. explosion de lumière + particules,
 *  4. le chat apparaît avec son nom et sa rareté.
 */
export function ChestReveal({ result, chestsLeft, onAgain, onClose }: Props) {
  const { cat, isNew, soul, bonusChest } = result
  const info = RARITY[cat.rarity]
  const tier = info.tier
  const beatsNeeded = 3 + tier

  const [phase, setPhase] = useState<Phase>('drop')
  const [beat, setBeat] = useState(0)
  const [showInfo, setShowInfo] = useState(false)
  const [mood, setMood] = useState<CatMood>('joie')
  const [catBursts, setCatBursts] = useState<number[]>([])
  const timer = useRef<number | undefined>(undefined)

  const glowInfo = RARITIES[Math.max(0, Math.min(tier, beat - 2))]

  const beatRef = useRef(0)
  const doBeat = useCallback(() => {
    const nb = beatRef.current + 1
    beatRef.current = nb
    sfx.thud(nb)
    vibrate(15 + nb * 12)
    setBeat(nb)
  }, [])

  // Phase 1 → 2
  useEffect(() => {
    sfx.whoosh()
    const t = setTimeout(() => {
      sfx.thud(0)
      vibrate(30)
      setPhase('charge')
    }, 480)
    return () => clearTimeout(t)
  }, [])

  // Battements automatiques pendant la charge
  useEffect(() => {
    if (phase !== 'charge') return
    if (beat >= beatsNeeded) {
      // Petite pause dramatique pour Épique / Légendaire
      const t = setTimeout(() => setPhase('burst'), tier >= 3 ? 450 : 120)
      return () => clearTimeout(t)
    }
    timer.current = window.setTimeout(doBeat, beat === 0 ? 300 : BEAT_MS - Math.min(beat * 40, 250))
    return () => clearTimeout(timer.current)
  }, [phase, beat, beatsNeeded, doBeat, tier])

  // Explosion puis révélation
  useEffect(() => {
    if (phase !== 'burst') return
    sfx.burst(tier)
    vibrate(tier >= 4 ? [80, 40, 80, 40, 200] : tier >= 3 ? [60, 40, 140] : 40 + tier * 20)
    const t = setTimeout(() => setPhase('reveal'), 160)
    return () => clearTimeout(t)
  }, [phase, tier])

  useEffect(() => {
    if (phase !== 'reveal') return
    const timers = [
      setTimeout(() => {
        setShowInfo(true)
        if (isNew) sfx.meow(1 + (Math.random() - 0.5) * 0.3)
      }, 450),
      setTimeout(() => setMood('normal'), 1600),
    ]
    if (soul) timers.push(setTimeout(() => sfx.soul(), 900))
    if (bonusChest) timers.push(setTimeout(() => { sfx.chest(); vibrate([30, 30, 30]) }, 1500))
    return () => timers.forEach(clearTimeout)
  }, [phase, isNew, soul, bonusChest])

  const onChestTap = () => {
    if (phase !== 'charge' || beat >= beatsNeeded) return
    clearTimeout(timer.current)
    doBeat()
  }

  const onCatTap = () => {
    sfx.meow(0.9 + Math.random() * 0.4)
    vibrate(20)
    setMood('joie')
    setCatBursts((b) => [...b.slice(-3), Date.now()])
  }

  const revealed = phase === 'reveal' || phase === 'burst'
  const shakeLevel = Math.min(beat, 7)
  const style = {
    '--rc': info.color,
    '--rg': info.glow,
    '--gc': glowInfo.color,
    '--gg': glowInfo.glow,
    '--shake': `${2 + shakeLevel * 1.6}px`,
    '--glow-size': `${20 + beat * 14}px`,
  } as CSSProperties

  return (
    <div className={`reveal tier-${tier} phase-${phase} ${revealed ? 'revealed' : ''}`} style={style}>
      <div className="reveal-bg" />
      {revealed && <div className="reveal-rays" />}
      {revealed && tier >= 3 && <div className="reveal-rays reveal-rays-2" />}

      {phase !== 'reveal' && (
        <button className="reveal-chest-btn" onPointerDown={onChestTap} aria-label="Ouvrir">
          <div className={`reveal-chest ${phase === 'charge' && beat > 0 ? 'shake' : ''}`} key={beat}>
            <Chest glow={beat > 0 ? glowInfo.glow : undefined} open={phase === 'burst'} />
          </div>
          {phase === 'charge' && beat > 0 && <Burst key={`b${beat}`} count={6 + beat * 2} colors={[glowInfo.color, glowInfo.glow]} spread={70 + beat * 12} duration={600} />}
        </button>
      )}

      {revealed && (
        <>
          <div className="reveal-flash" />
          <Burst count={30 + tier * 22} colors={[info.color, info.glow, '#ffffff']} spread={170 + tier * 35} shape={tier >= 2 ? 'star' : 'dot'} duration={1100 + tier * 150} className="burst-center" />
          {tier >= 3 && <Burst count={60} colors={['#ff5c8a', '#ffd34d', '#5fd068', '#3ea7ff', '#b25cff']} spread={260} shape="confetti" duration={1800} className="burst-center" />}
        </>
      )}

      {phase === 'reveal' && (
        <div className="reveal-content">
          <div className="reveal-cat" onPointerDown={onCatTap}>
            <CatSvg look={cat.look} seed={cat.id} mood={mood} className="reveal-cat-svg" />
            {catBursts.map((k) => (
              <Burst key={k} count={8} colors={['#ff5c8a', '#ff8fb1']} shape="heart" spread={90} duration={900} />
            ))}
          </div>
          <div className={`reveal-info ${showInfo ? 'show' : ''}`}>
            <div className="rarity-pill" style={{ background: info.color }}>
              {info.label}
            </div>
            <h2 className="reveal-name">{cat.name}</h2>
            {isNew ? (
              <div className="badge-new">NOUVEAU !</div>
            ) : (
              <div className="soul-gain">
                <SoulIcon />
                <span>+1 petite âme</span>
              </div>
            )}
            {bonusChest && <div className="bonus-chest">2 âmes = +1 coffre !</div>}
          </div>
          <div className={`reveal-actions ${showInfo ? 'show' : ''}`}>
            {chestsLeft > 0 && (
              <button className="btn btn-primary" onClick={onAgain}>
                Encore <span className="btn-count">{chestsLeft}</span>
              </button>
            )}
            <button className="btn btn-ghost" onClick={onClose}>
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
