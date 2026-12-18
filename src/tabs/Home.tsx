import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { CatSvg, type CatMood } from '../cat/CatSvg'
import { CAT_BY_ID } from '../data/cats'
import type { Cat } from '../data/types'
import { sfx, vibrate } from '../game/feedback'
import { HOUSE_MAX, type Game } from '../game/state'
import { Bowl, Cushion, Scratcher, Yarn } from '../ui/Furniture'
import { Burst } from '../ui/Particles'

/** Réactions quand on touche un chat. */
type Reaction = 'ronron' | 'saut' | 'roulade' | 'coeurs' | 'miaou'
const REACTIONS: Reaction[] = ['ronron', 'saut', 'roulade', 'coeurs', 'miaou']
const REACTION_MS: Record<Reaction, number> = { ronron: 1600, saut: 900, roulade: 1000, coeurs: 1200, miaou: 1100 }

/**
 * Ce que fait un chat quand on ne le touche pas.
 *  walk : se déplace vers une cible (avec éventuellement une intention)
 *  idle / sleep / groom : posé
 *  eat / scratch / play / nap : activité sur un meuble
 *  social : interaction avec un autre chat ; chase / flee : course-poursuite
 */
type Mode = 'walk' | 'idle' | 'sleep' | 'groom' | 'eat' | 'scratch' | 'play' | 'nap' | 'social' | 'chase' | 'flee'
type Intent = 'eat' | 'nap' | 'scratch' | 'play' | 'social' | null
type Social = 'calin' | 'jeu' | 'toilette'

interface Sim {
  x: number
  y: number
  tx: number
  ty: number
  speed: number
  mode: Mode
  intent: Intent
  partner?: string
  social?: Social
  until: number
  facing: 1 | -1
  busyUntil: number
  lastReaction?: Reaction
}

interface CatUi {
  mood: CatMood
  reaction?: Reaction
  /** Petite bulle ou effet déclenché par une activité autonome. */
  fx?: 'miam' | 'coeur' | 'jeu' | 'scritch' | 'lick'
  key: number
}

interface Yarnball {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
}

const CAT_W = 104
/** Position des meubles en fraction de la pièce (x, y du pied). */
const SPOTS = {
  bowl: { x: 0.15, y: 0.6 },
  cushion: { x: 0.78, y: 0.93 },
  scratcher: { x: 0.9, y: 0.6 },
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(items: [T, number][]): T => {
  let r = Math.random() * items.reduce((a, [, w]) => a + w, 0)
  for (const [v, w] of items) if ((r -= w) < 0) return v
  return items[0][0]
}

export function Home({ game, onGoOpen }: { game: Game; onGoOpen: () => void }) {
  const cats = useMemo(() => game.state.house.map((id) => CAT_BY_ID[id]).filter(Boolean) as Cat[], [game.state.house])
  const roomRef = useRef<HTMLDivElement>(null)
  const yarnRef = useRef<HTMLDivElement>(null)
  const elRefs = useRef(new Map<string, HTMLDivElement>())
  const sims = useRef(new Map<string, Sim>())
  const yarn = useRef<Yarnball | null>(null)
  const [ui, setUi] = useState<Record<string, CatUi>>({})
  const [ripples, setRipples] = useState<{ x: number; y: number; k: number }[]>([])
  const [bowlFull, setBowlFull] = useState(true)

  const bounds = useCallback(() => {
    const r = roomRef.current
    const w = r?.clientWidth ?? 360
    const h = r?.clientHeight ?? 600
    return { w, h, minX: CAT_W * 0.45, maxX: w - CAT_W * 0.45, minY: h * 0.46, maxY: h - 18 }
  }, [])

  const setCatUi = useCallback((id: string, patch: Partial<CatUi>) => {
    setUi((u) => ({ ...u, [id]: { ...{ mood: 'normal' as CatMood, key: 0 }, ...u[id], ...patch } }))
  }, [])

  const fx = useCallback(
    (id: string, effect: CatUi['fx'], mood: CatMood = 'normal') => {
      setCatUi(id, { fx: effect, mood, key: Date.now() + Math.random() })
    },
    [setCatUi],
  )

  // Crée / retire les simulations quand la maison change.
  useEffect(() => {
    const b = bounds()
    for (const c of cats) {
      if (!sims.current.has(c.id)) {
        const big = c.look.body === 'gros' || c.look.body === 'grand'
        const x = rand(b.minX, b.maxX)
        const y = rand(b.minY, b.maxY)
        sims.current.set(c.id, {
          x,
          y,
          tx: x,
          ty: y,
          speed: (c.look.body === 'bebe' ? 75 : big ? 40 : 56) * rand(0.85, 1.15),
          mode: 'idle',
          intent: null,
          until: performance.now() + rand(300, 2500),
          facing: Math.random() > 0.5 ? 1 : -1,
          busyUntil: 0,
        })
      }
    }
    for (const id of [...sims.current.keys()]) if (!cats.some((c) => c.id === id)) sims.current.delete(id)
  }, [cats, bounds])

  // Boucle d'animation : on manipule directement le DOM pour rester fluide.
  useEffect(() => {
    let raf = 0
    let last = performance.now()

    const spot = (k: keyof typeof SPOTS) => {
      const b = bounds()
      return { x: SPOTS[k].x * b.w, y: SPOTS[k].y * b.h }
    }
    const takenBy = (intent: Intent, except: string) =>
      [...sims.current.entries()].some(([id, s]) => id !== except && (s.intent === intent || s.mode === intent))

    const goTo = (s: Sim, x: number, y: number, intent: Intent) => {
      const b = bounds()
      s.mode = 'walk'
      s.intent = intent
      s.tx = Math.max(b.minX, Math.min(b.maxX, x))
      s.ty = Math.max(b.minY, Math.min(b.maxY, y))
    }

    /** Choisit la prochaine envie d'un chat qui s'ennuie. */
    const decide = (id: string, s: Sim, now: number) => {
      const b = bounds()
      const others = [...sims.current.entries()].filter(
        ([oid, o]) => oid !== id && !['sleep', 'nap', 'social', 'chase', 'flee', 'eat'].includes(o.mode) && now > o.busyUntil,
      )
      const choice = pick<string>([
        ['wander', 30],
        ['eat', takenBy('eat', id) ? 0 : 12],
        ['nap', takenBy('nap', id) ? 0 : 9],
        ['scratch', takenBy('scratch', id) ? 0 : 10],
        ['play', 12],
        ['social', others.length ? 20 : 0],
        ['groom', 7],
      ])
      if (choice === 'eat') {
        const p = spot('bowl')
        goTo(s, p.x + 40, p.y + 2, 'eat')
      } else if (choice === 'nap') {
        const p = spot('cushion')
        goTo(s, p.x, p.y - 8, 'nap')
      } else if (choice === 'scratch') {
        const p = spot('scratcher')
        goTo(s, p.x - 36, p.y + 2, 'scratch')
      } else if (choice === 'play' && yarn.current) {
        const side = s.x < yarn.current.x ? -1 : 1
        goTo(s, yarn.current.x + side * 30, yarn.current.y, 'play')
      } else if (choice === 'social') {
        const [oid, o] = others[Math.floor(Math.random() * others.length)]
        s.partner = oid
        // le partenaire attend un peu
        o.mode = 'idle'
        o.intent = null
        o.until = now + 6000
        const side = s.x < o.x ? -1 : 1
        goTo(s, o.x + side * 52, o.y + rand(-4, 4), 'social')
      } else if (choice === 'groom') {
        s.mode = 'groom'
        s.until = now + rand(2500, 4000)
        fx(id, 'lick', 'joie')
      } else {
        goTo(s, rand(b.minX, b.maxX), rand(b.minY, b.maxY), null)
      }
    }

    /** Arrivée à destination : démarre l'activité prévue. */
    const arrive = (id: string, s: Sim, now: number) => {
      const intent = s.intent
      s.intent = null
      if (intent === 'eat') {
        s.mode = 'eat'
        s.facing = -1
        s.until = now + rand(3500, 5500)
        fx(id, 'miam')
        sfx.tap()
        setBowlFull(false)
        setTimeout(() => setBowlFull(true), 9000)
      } else if (intent === 'nap') {
        s.mode = 'nap'
        s.until = now + rand(8000, 14000)
        setCatUi(id, { mood: 'dodo' })
      } else if (intent === 'scratch') {
        s.mode = 'scratch'
        s.facing = 1
        s.until = now + rand(2500, 3800)
        fx(id, 'scritch')
      } else if (intent === 'play' && yarn.current) {
        s.mode = 'play'
        s.until = now + 700
        const y = yarn.current
        s.facing = y.x > s.x ? 1 : -1
        // pichenette dans la pelote
        y.vx = s.facing * rand(160, 320)
        y.vy = rand(-120, 120)
        fx(id, 'jeu', 'joie')
      } else if (intent === 'social' && s.partner) {
        const o = sims.current.get(s.partner)
        if (!o || ['sleep', 'nap', 'eat', 'chase', 'flee'].includes(o.mode)) {
          s.mode = 'idle'
          s.until = now + 1000
          return
        }
        const kind = pick<Social | 'chase'>([
          ['calin', 4],
          ['jeu', 3],
          ['toilette', 2],
          ['chase', 3],
        ])
        s.facing = o.x > s.x ? 1 : -1
        o.facing = (s.facing * -1) as 1 | -1
        if (kind === 'chase') {
          // course-poursuite : l'autre détale, celui-ci le suit
          const b = bounds()
          s.mode = 'chase'
          s.until = now + 3500
          o.mode = 'flee'
          o.until = now + 3500
          o.tx = o.x < b.w / 2 ? b.maxX : b.minX
          o.ty = rand(b.minY, b.maxY)
          fx(id, 'jeu', 'joie')
          sfx.boing()
        } else {
          s.mode = 'social'
          s.social = kind
          o.mode = 'social'
          o.social = kind
          o.partner = id
          s.until = o.until = now + rand(2600, 3600)
          if (kind === 'calin') {
            fx(id, 'coeur', 'joie')
            fx(s.partner, 'coeur', 'joie')
          } else if (kind === 'jeu') {
            fx(id, 'jeu', 'joie')
          } else {
            fx(id, 'lick')
            setCatUi(s.partner, { mood: 'joie' })
          }
        }
      } else {
        const r = Math.random()
        s.mode = r < 0.15 ? 'sleep' : 'idle'
        s.until = now + (s.mode === 'sleep' ? rand(6000, 11000) : rand(1500, 4500))
        if (s.mode === 'sleep') setCatUi(id, { mood: 'dodo' })
      }
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const b = bounds()

      // Pelote : roule avec frottement et rebondit sur les murs
      if (!yarn.current) yarn.current = { x: b.w * 0.55, y: b.minY + (b.maxY - b.minY) * 0.5, vx: 0, vy: 0, rot: 0 }
      const yb = yarn.current
      yb.x += yb.vx * dt
      yb.y += yb.vy * dt
      yb.rot += (yb.vx * dt * 180) / (Math.PI * 14)
      const f = Math.pow(0.25, dt)
      yb.vx *= f
      yb.vy *= f
      if (yb.x < 20 || yb.x > b.w - 20) yb.vx *= -0.8
      if (yb.y < b.minY + 10 || yb.y > b.maxY) yb.vy *= -0.8
      yb.x = Math.max(20, Math.min(b.w - 20, yb.x))
      yb.y = Math.max(b.minY + 10, Math.min(b.maxY, yb.y))
      if (yarnRef.current) {
        yarnRef.current.style.transform = `translate3d(${yb.x - 16}px, ${yb.y - 30}px, 0) rotate(${yb.rot}deg)`
        yarnRef.current.style.zIndex = String(Math.round(yb.y))
      }

      for (const [id, s] of sims.current) {
        const el = elRefs.current.get(id)
        if (!el) continue
        if (now >= s.busyUntil) {
          if (s.mode === 'chase' && s.partner) {
            const o = sims.current.get(s.partner)
            if (o) {
              s.tx = o.x - o.facing * 40
              s.ty = o.y
            }
          }
          if (s.mode === 'walk' || s.mode === 'chase' || s.mode === 'flee') {
            const dx = s.tx - s.x
            const dy = s.ty - s.y
            const d = Math.hypot(dx, dy)
            const speed = s.speed * (s.mode === 'walk' ? 1 : 2.4)
            if (d < 2) {
              if (s.mode === 'walk') arrive(id, s, now)
              else if (s.mode === 'flee') {
                // arrivé au bout : on repart dans l'autre sens
                s.tx = s.x < b.w / 2 ? b.maxX : b.minX
                s.ty = rand(b.minY, b.maxY)
              }
            } else {
              const step = Math.min(d, speed * dt)
              s.x += (dx / d) * step
              s.y += (dy / d) * step
              if (Math.abs(dx) > 1) s.facing = dx > 0 ? 1 : -1
            }
            if ((s.mode === 'chase' || s.mode === 'flee') && now > s.until) {
              s.mode = 'idle'
              s.until = now + rand(1200, 2500)
              s.partner = undefined
              setCatUi(id, { mood: 'normal' })
            }
          } else if (now > s.until) {
            // fin de l'activité en cours
            if (s.mode === 'sleep' || s.mode === 'nap' || s.mode === 'social' || s.mode === 'groom') setCatUi(id, { mood: 'normal' })
            s.partner = undefined
            s.social = undefined
            decide(id, s, now)
          }
        }
        s.x = Math.max(b.minX, Math.min(b.maxX, s.x))
        s.y = Math.max(b.minY, Math.min(b.maxY, s.y))
        const depth = 0.72 + 0.38 * ((s.y - b.minY) / Math.max(1, b.maxY - b.minY))
        el.style.transform = `translate3d(${s.x - CAT_W / 2}px, ${s.y - CAT_W * 1.05}px, 0) scale(${depth})`
        el.style.zIndex = String(Math.round(s.y) + 1)
        const shown = now < s.busyUntil ? 'busy' : s.mode === 'social' ? `social-${s.social}` : s.mode
        if (el.dataset.mode !== shown) el.dataset.mode = shown
        el.dataset.facing = String(s.facing)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [bounds, setCatUi, fx])

  const onCatTap = (e: PointerEvent, id: string) => {
    e.stopPropagation()
    const s = sims.current.get(id)
    if (!s) return
    const now = performance.now()
    if (now < s.busyUntil - 300) return
    const choices = REACTIONS.filter((r) => r !== s.lastReaction)
    const reaction = choices[Math.floor(Math.random() * choices.length)]
    s.lastReaction = reaction
    s.busyUntil = now + REACTION_MS[reaction]
    s.mode = 'idle'
    s.intent = null
    s.until = s.busyUntil + rand(500, 1500)
    setCatUi(id, { mood: reaction === 'miaou' ? 'normal' : 'joie', reaction, fx: undefined, key: Date.now() })
    setTimeout(() => setCatUi(id, { mood: 'normal', reaction: undefined }), REACTION_MS[reaction])
    switch (reaction) {
      case 'ronron':
        sfx.purr()
        vibrate([15, 30, 15, 30, 15, 30, 15, 30, 15, 30, 15])
        break
      case 'saut':
        sfx.boing()
        vibrate(30)
        break
      case 'roulade':
        sfx.roll()
        vibrate([10, 40, 10, 40, 30])
        break
      case 'coeurs':
        sfx.hearts()
        vibrate([20, 60, 20])
        break
      case 'miaou':
        sfx.meow(0.85 + Math.random() * 0.4)
        vibrate(25)
        break
    }
  }

  /** Taper le sol appelle les chats éveillés ; taper la pelote la lance. */
  const onFloorTap = (e: PointerEvent<HTMLDivElement>) => {
    const r = roomRef.current?.getBoundingClientRect()
    if (!r) return
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const b = bounds()
    const yb = yarn.current
    if (yb && Math.hypot(yb.x - x, yb.y - 14 - y) < 34) {
      yb.vx = rand(-380, 380)
      yb.vy = rand(-200, 200)
      sfx.boing()
      vibrate(15)
      return
    }
    if (y < b.minY - 30) return
    sfx.tap()
    setRipples((rs) => [...rs.slice(-4), { x, y, k: Date.now() }])
    for (const s of sims.current.values()) {
      if (s.mode === 'sleep' || s.mode === 'nap') continue
      s.mode = 'walk'
      s.intent = null
      s.tx = x + rand(-60, 60)
      s.ty = y + rand(-25, 25)
    }
  }

  return (
    <div className="room" ref={roomRef} onPointerDown={onFloorTap}>
      <div className="room-wall">
        <div className="room-window">
          <div className="room-sun" />
          <div className="room-cloud" />
        </div>
        <div className="room-frame" />
      </div>
      <div className="room-floor">
        <div className="room-rug" />
      </div>

      <div className="furniture" style={{ left: `${SPOTS.bowl.x * 100}%`, top: `${SPOTS.bowl.y * 100}%`, width: 70, zIndex: 0 }}>
        <Bowl full={bowlFull} />
      </div>
      <div className="furniture" style={{ left: `${SPOTS.cushion.x * 100}%`, top: `${SPOTS.cushion.y * 100}%`, width: 130, zIndex: 0 }}>
        <Cushion />
      </div>
      <div className="furniture" style={{ left: `${SPOTS.scratcher.x * 100}%`, top: `${SPOTS.scratcher.y * 100}%`, width: 54 }}>
        <Scratcher />
      </div>
      <div className="yarn" ref={yarnRef}>
        <Yarn />
      </div>

      <div className="room-hud">
        <span className="hud-pill">
          🐱 {cats.length}/{HOUSE_MAX}
        </span>
      </div>

      {ripples.map((r) => (
        <span key={r.k} className="ripple" style={{ left: r.x, top: r.y }} />
      ))}

      {cats.map((c) => {
        const u = ui[c.id]
        return (
          <div
            key={c.id}
            className="house-cat"
            ref={(el) => {
              if (el) elRefs.current.set(c.id, el)
              else elRefs.current.delete(c.id)
            }}
            style={{ width: CAT_W, height: CAT_W * 1.05 }}
            onPointerDown={(e) => onCatTap(e, c.id)}
          >
            <div className="house-cat-flip">
              <div key={u?.reaction ? u.key : 'still'} className={`house-cat-body ${u?.reaction ? `react-${u.reaction}` : ''}`}>
                <CatSvg look={c.look} seed={c.id} mood={u?.mood ?? 'normal'} showAura={false} />
              </div>
            </div>
            {u?.reaction === 'coeurs' && <Burst key={u.key} count={10} colors={['#ff4d79', '#ff8fb1', '#ffc2d4']} shape="heart" spread={80} duration={1100} className="burst-cat" />}
            {u?.reaction === 'ronron' && <span key={u.key} className="bubble bubble-purr">rrrrr…</span>}
            {u?.reaction === 'miaou' && <span key={u.key} className="bubble">Miaou !</span>}
            {u?.reaction === 'saut' && <Burst key={u.key} count={8} colors={['#fff', '#ffe9a8']} spread={50} duration={600} className="burst-feet" />}
            {!u?.reaction && u?.fx === 'miam' && <span key={u.key} className="bubble bubble-small">miam miam</span>}
            {!u?.reaction && u?.fx === 'scritch' && <span key={u.key} className="bubble bubble-small">scritch !</span>}
            {!u?.reaction && u?.fx === 'jeu' && <span key={u.key} className="bubble bubble-small">!</span>}
            {!u?.reaction && u?.fx === 'coeur' && <Burst key={u.key} count={4} colors={['#ff4d79', '#ff8fb1']} shape="heart" spread={45} duration={1200} className="burst-cat" />}
            {!u?.reaction && u?.mood === 'dodo' && <span className="zzz">z<b>z</b><i>z</i></span>}
            <span className="house-cat-name">{c.name}</span>
          </div>
        )
      })}

      {cats.length === 0 && (
        <div className="home-empty">
          <p>La maison est vide…</p>
          <button className="btn btn-primary btn-big" onClick={onGoOpen} onPointerDown={(e) => e.stopPropagation()}>
            Ouvrir un coffre
          </button>
        </div>
      )}
    </div>
  )
}
