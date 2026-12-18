import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { createCatRig, type CatRig, type Pose } from '../cat/rig'
import { CAT_BY_ID } from '../data/cats'
import type { Cat } from '../data/types'
import { sfx, vibrate } from '../game/feedback'
import { HOUSE_MAX, type Game } from '../game/state'
import { Bowl, Cushion, Scratcher, Yarn } from '../ui/Furniture'
import { Burst } from '../ui/Particles'
import { Scene } from '../ui/Scene'

/** Réactions quand on touche un chat. */
type Reaction = 'ronron' | 'saut' | 'roulade' | 'coeurs' | 'miaou'
const REACTIONS: Reaction[] = ['ronron', 'saut', 'roulade', 'coeurs', 'miaou']
const REACTION_MS: Record<Reaction, number> = { ronron: 2200, saut: 1000, roulade: 1300, coeurs: 1600, miaou: 1200 }

/**
 * Ce que fait un chat quand on ne le touche pas :
 *  move    se déplace vers une cible (marche, ou course pour chase / flee), avec une intention
 *  rest    reste dans une pose (assis, couché, toilette, manger, griffer...) jusqu'à `until`
 *  pounce  bondit vers la pelote
 */
type Mode = 'move' | 'rest' | 'pounce'
type Intent = 'eat' | 'nap' | 'scratch' | 'play' | 'social' | 'chase' | 'flee' | null
type Social = 'calin' | 'jeu' | 'toilette'

interface Sim {
  x: number
  y: number
  vx: number
  vy: number
  z: number
  vz: number
  roll: number
  rollV: number
  tx: number
  ty: number
  maxSpeed: number
  mode: Mode
  pose: Pose
  intent: Intent
  /** Pose à prendre après la pose courante (ex. s'étirer après la sieste). */
  next?: Pose
  partner?: string
  until: number
  facing: 1 | -1
  busyUntil: number
  purr: boolean
  lastReaction?: Reaction
}

interface Fx {
  kind: Reaction | 'miam' | 'coeur' | 'jeu' | 'scritch' | 'zzz'
  key: number
}

interface Yarnball {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
}

/** Taille d'affichage d'un chat (px) et position du sol dans son cadre SVG. */
const CAT_W = 176
const CAT_H = (CAT_W * 160) / 220
const GROUND_Y = (CAT_W * 150) / 220

/** Position des meubles en fraction de la pièce (x, y du pied). */
const SPOTS = {
  bowl: { x: 0.14, y: 0.6 },
  cushion: { x: 0.72, y: 0.93 },
  scratcher: { x: 0.9, y: 0.58 },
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
  const rigs = useRef(new Map<string, CatRig>())
  const sims = useRef(new Map<string, Sim>())
  const yarn = useRef<Yarnball | null>(null)
  const [fx, setFx] = useState<Record<string, Fx | undefined>>({})
  const [ripples, setRipples] = useState<{ x: number; y: number; k: number }[]>([])
  const [bowlFull, setBowlFull] = useState(true)

  const bounds = useCallback(() => {
    const r = roomRef.current
    const w = r?.clientWidth ?? 360
    const h = r?.clientHeight ?? 600
    return { w, h, minX: 40, maxX: w - 40, minY: h * 0.56, maxY: h - 14 }
  }, [])

  const showFx = useCallback((id: string, kind: Fx['kind'] | undefined) => {
    setFx((f) => ({ ...f, [id]: kind ? { kind, key: Date.now() + Math.random() } : undefined }))
  }, [])

  // Crée les chats articulés et leurs simulations quand la maison change.
  useEffect(() => {
    const b = bounds()
    for (const c of cats) {
      if (!sims.current.has(c.id)) {
        const x = rand(b.minX, b.maxX)
        const y = rand(b.minY, b.maxY)
        const k = c.look.body === 'bebe' ? 1.25 : c.look.body === 'gros' ? 0.8 : c.look.body === 'grand' ? 1.05 : 1
        sims.current.set(c.id, {
          x,
          y,
          vx: 0,
          vy: 0,
          z: 0,
          vz: 0,
          roll: 0,
          rollV: 0,
          tx: x,
          ty: y,
          maxSpeed: 48 * k * rand(0.9, 1.1),
          mode: 'rest',
          pose: Math.random() > 0.5 ? 'sit' : 'loaf',
          intent: null,
          until: performance.now() + rand(400, 3000),
          facing: Math.random() > 0.5 ? 1 : -1,
          busyUntil: 0,
          purr: false,
        })
      }
      const host = elRefs.current.get(c.id)
      if (host && !rigs.current.has(c.id)) {
        const rig = createCatRig(c.look, c.id)
        rig.svg.classList.add('rig-svg')
        host.prepend(rig.svg)
        rigs.current.set(c.id, rig)
      }
    }
    for (const id of [...sims.current.keys()]) {
      if (!cats.some((c) => c.id === id)) {
        sims.current.delete(id)
        rigs.current.get(id)?.svg.remove()
        rigs.current.delete(id)
      }
    }
  }, [cats, bounds])

  // Cerveau + animation, image par image.
  useEffect(() => {
    let raf = 0
    let last = performance.now()

    const spot = (k: keyof typeof SPOTS) => {
      const b = bounds()
      return { x: SPOTS[k].x * b.w, y: SPOTS[k].y * b.h }
    }
    const takenBy = (intent: Intent, except: string) =>
      [...sims.current.entries()].some(
        ([id, s]) => id !== except && (s.intent === intent || (intent === 'eat' && s.pose === 'eat') || (intent === 'scratch' && s.pose === 'scratch')),
      )

    const goTo = (s: Sim, x: number, y: number, intent: Intent, speed = 1) => {
      const b = bounds()
      s.mode = 'move'
      s.intent = intent
      s.tx = Math.max(b.minX, Math.min(b.maxX, x))
      s.ty = Math.max(b.minY, Math.min(b.maxY, y))
      s.maxSpeed = Math.abs(s.maxSpeed) * (speed > 1 ? 1 : 1)
      ;(s as Sim & { boost?: number }).boost = speed
    }
    const rest = (s: Sim, pose: Pose, ms: number, now: number, next?: Pose) => {
      s.mode = 'rest'
      s.pose = pose
      s.until = now + ms
      s.next = next
    }

    /** Choisit la prochaine envie d'un chat qui s'ennuie. */
    const decide = (id: string, s: Sim, now: number) => {
      const b = bounds()
      const others = [...sims.current.entries()].filter(
        ([oid, o]) => oid !== id && o.mode === 'rest' && !['sleep', 'eat', 'scratch'].includes(o.pose) && !o.intent && now > o.busyUntil,
      )
      const choice = pick<string>([
        ['wander', 26],
        ['sit', 10],
        ['eat', takenBy('eat', id) ? 0 : 10],
        ['nap', takenBy('nap', id) ? 0 : 8],
        ['scratch', takenBy('scratch', id) ? 0 : 9],
        ['play', 12],
        ['social', others.length ? 20 : 0],
        ['groom', 8],
        ['zoomies', 4],
      ])
      if (choice === 'eat') {
        const p = spot('bowl')
        goTo(s, p.x + 46, p.y + 2, 'eat')
      } else if (choice === 'nap') {
        const p = spot('cushion')
        goTo(s, p.x, p.y - 6, 'nap')
      } else if (choice === 'scratch') {
        const p = spot('scratcher')
        goTo(s, p.x - 40, p.y + 3, 'scratch')
      } else if (choice === 'play' && yarn.current) {
        const side = s.x < yarn.current.x ? -1 : 1
        goTo(s, yarn.current.x + side * 70, yarn.current.y + rand(-4, 4), 'play')
      } else if (choice === 'social') {
        const [oid, o] = others[Math.floor(Math.random() * others.length)]
        s.partner = oid
        o.until = now + 8000 // le partenaire attend
        const side = s.x < o.x ? -1 : 1
        goTo(s, o.x + side * 62, o.y + rand(-3, 3), 'social')
      } else if (choice === 'groom') {
        rest(s, 'groom', rand(3000, 5000), now)
      } else if (choice === 'sit') {
        rest(s, Math.random() > 0.4 ? 'sit' : 'loaf', rand(2500, 6000), now)
      } else if (choice === 'zoomies') {
        // folie passagère : traverse la pièce en courant
        goTo(s, s.x < b.w / 2 ? b.maxX - 10 : b.minX + 10, rand(b.minY, b.maxY), null, 3.4)
        showFx(id, 'jeu')
      } else {
        goTo(s, rand(b.minX, b.maxX), rand(b.minY, b.maxY), null)
      }
    }

    /** Arrivée à destination : démarre l'activité prévue. */
    const arrive = (id: string, s: Sim, now: number) => {
      const intent = s.intent
      s.intent = null
      if (intent === 'eat') {
        s.facing = -1
        rest(s, 'eat', rand(4000, 6500), now, 'groom')
        showFx(id, 'miam')
        setBowlFull(false)
        setTimeout(() => setBowlFull(true), 12000)
      } else if (intent === 'nap') {
        rest(s, 'sleep', rand(10000, 18000), now, 'stretch')
        showFx(id, 'zzz')
      } else if (intent === 'scratch') {
        s.facing = 1
        rest(s, 'scratch', rand(2500, 4000), now, 'sit')
        showFx(id, 'scritch')
      } else if (intent === 'play' && yarn.current) {
        s.facing = yarn.current.x > s.x ? 1 : -1
        rest(s, 'crouch', rand(900, 1600), now)
        s.next = undefined
        ;(s as Sim & { pounceNext?: boolean }).pounceNext = true
      } else if (intent === 'social' && s.partner) {
        const o = sims.current.get(s.partner)
        if (!o || o.mode !== 'rest' || o.pose === 'sleep') {
          rest(s, 'sit', 1500, now)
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
        o.partner = id
        if (kind === 'chase') {
          const b = bounds()
          o.mode = 'move'
          o.intent = 'flee'
          o.tx = o.x < b.w / 2 ? b.maxX : b.minX
          o.ty = rand(b.minY, b.maxY)
          ;(o as Sim & { boost?: number }).boost = 3.3
          s.mode = 'move'
          s.intent = 'chase'
          ;(s as Sim & { boost?: number }).boost = 3.5
          s.until = o.until = now + 3500
          showFx(id, 'jeu')
          sfx.boing()
        } else {
          const ms = rand(2800, 4200)
          if (kind === 'calin') {
            rest(s, 'headrub', ms, now, 'sit')
            rest(o, 'headrub', ms, now, 'sit')
            showFx(id, 'coeur')
            showFx(s.partner, 'coeur')
          } else if (kind === 'jeu') {
            rest(s, 'rear', ms, now, 'sit')
            rest(o, 'crouch', ms, now, 'sit')
            showFx(id, 'jeu')
          } else {
            rest(s, 'groom', ms, now, 'sit')
            rest(o, 'loaf', ms, now, 'sit')
            showFx(s.partner, 'coeur')
          }
        }
      } else {
        rest(s, pick<Pose>([['sit', 4], ['stand', 2], ['loaf', 2], ['sleep', 1]]), rand(1800, 5000), now)
        if (s.pose === 'sleep') {
          s.until = now + rand(7000, 12000)
          s.next = 'stretch'
          showFx(id, 'zzz')
        }
      }
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const b = bounds()

      // Pelote : roule avec frottement et rebondit sur les bords
      if (!yarn.current) yarn.current = { x: b.w * 0.5, y: b.minY + (b.maxY - b.minY) * 0.45, vx: 0, vy: 0, rot: 0 }
      const yb = yarn.current
      yb.x += yb.vx * dt
      yb.y += yb.vy * dt
      yb.rot += (yb.vx * dt * 180) / (Math.PI * 14)
      const f = Math.pow(0.3, dt)
      yb.vx *= f
      yb.vy *= f
      if (yb.x < 20 || yb.x > b.w - 20) yb.vx *= -0.8
      if (yb.y < b.minY || yb.y > b.maxY) yb.vy *= -0.8
      yb.x = Math.max(20, Math.min(b.w - 20, yb.x))
      yb.y = Math.max(b.minY, Math.min(b.maxY, yb.y))
      if (yarnRef.current) {
        yarnRef.current.style.transform = `translate3d(${yb.x - 14}px, ${yb.y - 26}px, 0) rotate(${yb.rot}deg)`
        yarnRef.current.style.zIndex = String(Math.round(yb.y))
      }

      for (const [id, s] of sims.current) {
        const el = elRefs.current.get(id)
        const rig = rigs.current.get(id)
        if (!el || !rig) continue
        const sx = s as Sim & { boost?: number; pounceNext?: boolean }
        const busy = now < s.busyUntil

        if (!busy) {
          if (s.mode === 'move') {
            if (s.intent === 'chase' && s.partner) {
              const o = sims.current.get(s.partner)
              if (o) {
                s.tx = o.x - Math.sign(o.vx || 1) * 50
                s.ty = o.y
              }
            }
            const dx = s.tx - s.x
            const dy = s.ty - s.y
            const d = Math.hypot(dx, dy)
            const boost = sx.boost ?? 1
            const top = s.maxSpeed * boost
            // ralentit en approchant (arrivée douce), accélère progressivement
            const want = Math.min(top, Math.sqrt(2 * 160 * Math.max(0, d - 1)))
            const dvx = d > 0.5 ? (dx / d) * want : 0
            const dvy = d > 0.5 ? (dy / d) * want * 0.75 : 0
            const accel = boost > 1.5 ? 900 : 260
            const ax = dvx - s.vx
            const ay = dvy - s.vy
            const al = Math.hypot(ax, ay)
            const maxA = accel * dt
            s.vx += al > maxA ? (ax / al) * maxA : ax
            s.vy += al > maxA ? (ay / al) * maxA : ay
            if (Math.abs(s.vx) > 6) s.facing = s.vx > 0 ? 1 : -1
            const done = d < 3 && Math.hypot(s.vx, s.vy) < 12
            if ((s.intent === 'chase' || s.intent === 'flee') && now > s.until) {
              sx.boost = 1
              s.intent = null
              s.partner = undefined
              rest(s, 'sit', rand(1500, 3000), now, 'groom')
            } else if (done) {
              s.vx = s.vy = 0
              if (s.intent === 'flee') {
                s.tx = s.x < b.w / 2 ? b.maxX : b.minX
                s.ty = rand(b.minY, b.maxY)
              } else {
                sx.boost = 1
                arrive(id, s, now)
              }
            }
          } else if (s.mode === 'pounce') {
            if (s.z <= 0 && s.vz <= 0) {
              s.z = 0
              s.vx = 0
              rest(s, 'stand', 600, now, 'sit')
              // la pelote part
              if (yarn.current && Math.abs(yarn.current.x - s.x) < 90) {
                yarn.current.vx = s.facing * rand(220, 380)
                yarn.current.vy = rand(-90, 90)
                sfx.tap()
              }
            }
          } else {
            s.vx *= Math.pow(0.02, dt)
            s.vy *= Math.pow(0.02, dt)
            if (now > s.until) {
              if (sx.pounceNext) {
                sx.pounceNext = false
                s.mode = 'pounce'
                s.vz = 230
                s.vx = s.facing * 150
                s.pose = 'stand'
              } else if (s.next) {
                const nxt = s.next
                s.next = undefined
                rest(s, nxt, nxt === 'stretch' ? 1800 : nxt === 'groom' ? rand(2500, 4000) : rand(1500, 3500), now)
                if (nxt === 'stretch') showFx(id, undefined)
              } else {
                s.partner = undefined
                decide(id, s, now)
              }
            }
          }
        }

        // Physique : déplacement, saut, roulade
        s.x += s.vx * dt
        s.y += s.vy * dt
        if (s.z > 0 || s.vz > 0) {
          s.vz -= 900 * dt
          s.z = Math.max(0, s.z + s.vz * dt)
        }
        if (s.rollV) {
          s.roll += s.rollV * dt
          if (Math.abs(s.roll) >= Math.PI * 2) {
            s.roll = 0
            s.rollV = 0
          }
        }
        s.x = Math.max(b.minX, Math.min(b.maxX, s.x))
        s.y = Math.max(b.minY, Math.min(b.maxY, s.y))

        const speed = s.mode === 'move' ? Math.hypot(s.vx, s.vy) : 0
        rig.update({ pose: s.mode === 'pounce' ? 'stand' : s.pose, speed, z: s.z, roll: s.roll, facing: s.facing, purr: s.purr }, dt)

        const depth = 0.68 + 0.42 * ((s.y - b.minY) / Math.max(1, b.maxY - b.minY))
        el.style.transform = `translate3d(${s.x - CAT_W / 2}px, ${s.y - GROUND_Y}px, 0) scale(${depth})`
        el.style.zIndex = String(Math.round(s.y) + 1)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [bounds, showFx])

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
    s.mode = 'rest'
    s.intent = null
    s.vx = s.vy = 0
    s.until = s.busyUntil + rand(500, 1500)
    s.next = undefined
    showFx(id, reaction)
    switch (reaction) {
      case 'ronron':
        s.pose = 'loaf'
        s.purr = true
        setTimeout(() => (s.purr = false), REACTION_MS.ronron)
        sfx.purr()
        vibrate([15, 30, 15, 30, 15, 30, 15, 30, 15, 30, 15])
        break
      case 'saut':
        s.pose = 'stand'
        s.vz = 300
        sfx.boing()
        vibrate(30)
        break
      case 'roulade':
        s.pose = 'loaf'
        s.rollV = Math.PI * 2 * 1.1 * (s.facing === 1 ? 1 : -1)
        sfx.roll()
        vibrate([10, 40, 10, 40, 30])
        break
      case 'coeurs':
        s.pose = 'headrub'
        sfx.hearts()
        vibrate([20, 60, 20])
        break
      case 'miaou':
        s.pose = 'meow'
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
    if (yb && Math.hypot(yb.x - x, yb.y - 12 - y) < 34) {
      yb.vx = rand(-380, 380)
      yb.vy = rand(-160, 160)
      sfx.boing()
      vibrate(15)
      return
    }
    if (y < b.minY - 40) return
    sfx.tap()
    setRipples((rs) => [...rs.slice(-4), { x, y, k: Date.now() }])
    for (const [id, s] of sims.current) {
      if (s.pose === 'sleep' && s.mode === 'rest') continue
      if (s.intent === 'chase' || s.intent === 'flee') continue
      s.partner = undefined
      s.mode = 'move'
      s.intent = null
      s.tx = x + rand(-70, 70)
      s.ty = y + rand(-20, 20)
      ;(s as Sim & { boost?: number }).boost = 1.6
      showFx(id, undefined)
    }
  }

  return (
    <div className="room" ref={roomRef} onPointerDown={onFloorTap}>
      <Scene />

      <div className="furniture" style={{ left: `${SPOTS.bowl.x * 100}%`, top: `${SPOTS.bowl.y * 100}%`, width: 64, zIndex: 0 }}>
        <Bowl full={bowlFull} />
      </div>
      <div className="furniture" style={{ left: `${SPOTS.cushion.x * 100}%`, top: `${SPOTS.cushion.y * 100}%`, width: 150, zIndex: 0 }}>
        <Cushion />
      </div>
      <div className="furniture" style={{ left: `${SPOTS.scratcher.x * 100}%`, top: `${SPOTS.scratcher.y * 100}%`, width: 50, zIndex: 0 }}>
        <Scratcher />
      </div>
      <div className="yarn" ref={yarnRef}>
        <Yarn />
      </div>

      <div className="room-hud">
        <span className="hud-pill">
          {cats.length}/{HOUSE_MAX}
        </span>
      </div>

      {ripples.map((r) => (
        <span key={r.k} className="ripple" style={{ left: r.x, top: r.y }} />
      ))}

      {cats.map((c) => {
        const f = fx[c.id]
        return (
          <div
            key={c.id}
            className="house-cat"
            ref={(el) => {
              if (el) elRefs.current.set(c.id, el)
              else elRefs.current.delete(c.id)
            }}
            style={{ width: CAT_W, height: CAT_H }}
            onPointerDown={(e) => {
              if ((e.target as Element).closest('svg')) onCatTap(e, c.id)
            }}
          >
            <div className="house-cat-fx" style={{ top: GROUND_Y - 70 }}>
              {f?.kind === 'coeurs' && <Burst key={f.key} count={10} colors={['#e8738a', '#f3a6b5', '#ffd6de']} shape="heart" spread={80} duration={1300} />}
              {f?.kind === 'ronron' && <span key={f.key} className="bubble bubble-purr">rrrrr…</span>}
              {f?.kind === 'miaou' && <span key={f.key} className="bubble">Miaou !</span>}
              {f?.kind === 'miam' && <span key={f.key} className="bubble bubble-small">miam</span>}
              {f?.kind === 'scritch' && <span key={f.key} className="bubble bubble-small">scritch</span>}
              {f?.kind === 'jeu' && <span key={f.key} className="bubble bubble-small">!</span>}
              {f?.kind === 'coeur' && <Burst key={f.key} count={4} colors={['#e8738a', '#f3a6b5']} shape="heart" spread={45} duration={1400} />}
              {f?.kind === 'zzz' && <span className="zzz">z<b>z</b><i>z</i></span>}
            </div>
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
