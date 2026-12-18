import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { CatSvg, type CatMood } from '../cat/CatSvg'
import { CAT_BY_ID } from '../data/cats'
import type { Cat } from '../data/types'
import { sfx, vibrate } from '../game/feedback'
import { HOUSE_MAX, type Game } from '../game/state'
import { Burst } from '../ui/Particles'

type Reaction = 'ronron' | 'saut' | 'roulade' | 'coeurs' | 'miaou'
const REACTIONS: Reaction[] = ['ronron', 'saut', 'roulade', 'coeurs', 'miaou']
const REACTION_MS: Record<Reaction, number> = { ronron: 1600, saut: 900, roulade: 1000, coeurs: 1200, miaou: 1100 }

type Mode = 'walk' | 'idle' | 'sleep'

interface Sim {
  x: number
  y: number
  tx: number
  ty: number
  speed: number
  mode: Mode
  until: number
  facing: 1 | -1
  busyUntil: number
  lastReaction?: Reaction
}

interface CatUi {
  mood: CatMood
  reaction?: Reaction
  key: number
}

const CAT_W = 104

const rand = (a: number, b: number) => a + Math.random() * (b - a)

export function Home({ game, onGoOpen }: { game: Game; onGoOpen: () => void }) {
  const cats = useMemo(() => game.state.house.map((id) => CAT_BY_ID[id]).filter(Boolean) as Cat[], [game.state.house])
  const roomRef = useRef<HTMLDivElement>(null)
  const elRefs = useRef(new Map<string, HTMLDivElement>())
  const sims = useRef(new Map<string, Sim>())
  const [ui, setUi] = useState<Record<string, CatUi>>({})
  const [ripples, setRipples] = useState<{ x: number; y: number; k: number }[]>([])

  const bounds = useCallback(() => {
    const r = roomRef.current
    const w = r?.clientWidth ?? 360
    const h = r?.clientHeight ?? 600
    return { minX: CAT_W * 0.45, maxX: w - CAT_W * 0.45, minY: h * 0.44, maxY: h - 18, h }
  }, [])

  const setMood = useCallback((id: string, patch: Partial<CatUi>) => {
    setUi((u) => ({ ...u, [id]: { ...{ mood: 'normal' as CatMood, key: 0 }, ...u[id], ...patch } }))
  }, [])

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
          speed: (c.look.body === 'bebe' ? 75 : big ? 38 : 55) * rand(0.85, 1.15),
          mode: 'idle',
          until: performance.now() + rand(200, 1800),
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
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const b = bounds()
      for (const [id, s] of sims.current) {
        const el = elRefs.current.get(id)
        if (!el) continue
        if (now >= s.busyUntil) {
          if (s.mode === 'walk') {
            const dx = s.tx - s.x
            const dy = s.ty - s.y
            const d = Math.hypot(dx, dy)
            if (d < 2) {
              const r = Math.random()
              s.mode = r < 0.18 ? 'sleep' : 'idle'
              s.until = now + (s.mode === 'sleep' ? rand(6000, 12000) : rand(1200, 4000))
              if (s.mode === 'sleep') setMood(id, { mood: 'dodo' })
            } else {
              const step = Math.min(d, s.speed * dt)
              s.x += (dx / d) * step
              s.y += (dy / d) * step
              if (Math.abs(dx) > 1) s.facing = dx > 0 ? 1 : -1
            }
          } else if (now > s.until) {
            if (s.mode === 'sleep') setMood(id, { mood: 'normal' })
            s.mode = 'walk'
            s.tx = rand(b.minX, b.maxX)
            s.ty = rand(b.minY, b.maxY)
          }
        }
        s.x = Math.max(b.minX, Math.min(b.maxX, s.x))
        s.y = Math.max(b.minY, Math.min(b.maxY, s.y))
        const depth = 0.72 + 0.38 * ((s.y - b.minY) / Math.max(1, b.maxY - b.minY))
        el.style.transform = `translate3d(${s.x - CAT_W / 2}px, ${s.y - CAT_W * 1.05}px, 0) scale(${depth})`
        el.style.zIndex = String(Math.round(s.y))
        el.dataset.mode = now < s.busyUntil ? 'busy' : s.mode
        el.dataset.facing = String(s.facing)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [bounds, setMood])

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
    s.until = s.busyUntil + rand(500, 1500)
    setMood(id, { mood: reaction === 'miaou' ? 'normal' : 'joie', reaction, key: Date.now() })
    setTimeout(() => setMood(id, { mood: 'normal', reaction: undefined }), REACTION_MS[reaction])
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

  /** Taper le sol appelle les chats éveillés. */
  const onFloorTap = (e: PointerEvent<HTMLDivElement>) => {
    const r = roomRef.current?.getBoundingClientRect()
    if (!r) return
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const b = bounds()
    if (y < b.minY - 30) return
    sfx.tap()
    setRipples((rs) => [...rs.slice(-4), { x, y, k: Date.now() }])
    for (const s of sims.current.values()) {
      if (s.mode === 'sleep') continue
      s.mode = 'walk'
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
        <div className="room-shelf" />
      </div>
      <div className="room-floor">
        <div className="room-rug" />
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
              <div key={u?.key} className={`house-cat-body ${u?.reaction ? `react-${u.reaction}` : ''}`}>
                <CatSvg look={c.look} seed={c.id} mood={u?.mood ?? 'normal'} showAura={false} />
              </div>
            </div>
            {u?.reaction === 'coeurs' && <Burst key={u.key} count={10} colors={['#ff4d79', '#ff8fb1', '#ffc2d4']} shape="heart" spread={80} duration={1100} className="burst-cat" />}
            {u?.reaction === 'ronron' && <span key={u.key} className="bubble bubble-purr">rrrrr…</span>}
            {u?.reaction === 'miaou' && <span key={u.key} className="bubble">Miaou !</span>}
            {u?.reaction === 'saut' && <Burst key={u.key} count={8} colors={['#fff', '#ffe9a8']} spread={50} duration={600} className="burst-feet" />}
            {u?.mood === 'dodo' && !u.reaction && <span className="zzz">z<b>z</b><i>z</i></span>}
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
