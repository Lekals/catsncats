import { useMemo, useState, type CSSProperties } from 'react'
import { CatSvg, type CatMood } from '../cat/CatSvg'
import { CATS } from '../data/cats'
import { RARITIES, RARITY } from '../data/rarities'
import type { Cat, Rarity } from '../data/types'
import { sfx, vibrate } from '../game/feedback'
import { HOUSE_MAX, type Game } from '../game/state'
import { Burst } from '../ui/Particles'

export function Collection({ game }: { game: Game }) {
  const { state } = game
  const [filter, setFilter] = useState<Rarity | 'all'>('all')
  const [open, setOpen] = useState<Cat | null>(null)

  const ownedCount = useMemo(() => CATS.filter((c) => state.owned[c.id]).length, [state.owned])
  const list = filter === 'all' ? CATS : CATS.filter((c) => c.rarity === filter)
  const pct = (ownedCount / CATS.length) * 100

  const select = (c: Cat) => {
    sfx.tap()
    vibrate(10)
    setOpen(c)
    if (state.unseen.includes(c.id)) game.markSeen(c.id)
  }

  return (
    <div className="collection">
      <header className="col-header">
        <div className="col-count">
          <b>{ownedCount}</b>/{CATS.length}
        </div>
        <div className="progress">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="chips">
          <button className={`chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            Tous
          </button>
          {RARITIES.map((r) => {
            const total = CATS.filter((c) => c.rarity === r.id).length
            const got = CATS.filter((c) => c.rarity === r.id && state.owned[c.id]).length
            return (
              <button
                key={r.id}
                className={`chip ${filter === r.id ? 'active' : ''}`}
                style={{ '--chip': r.color } as CSSProperties}
                onClick={() => {
                  sfx.tap()
                  setFilter(r.id)
                }}
              >
                <span className="chip-dot" />
                {got}/{total}
              </button>
            )
          })}
        </div>
      </header>

      <div className="grid">
        {list.map((c) => {
          const n = state.owned[c.id] ?? 0
          const r = RARITY[c.rarity]
          return (
            <button
              key={c.id}
              className={`card ${n ? 'owned' : 'locked'} r-${c.rarity}`}
              style={{ '--rc': r.color } as CSSProperties}
              onClick={() => select(c)}
            >
              <CatSvg look={c.look} seed={c.id} silhouette={!n} showAura={false} className="card-svg" />
              <span className="card-name">{n ? c.name : '?'}</span>
              {n > 1 && <span className="card-count">×{n}</span>}
              {state.house.includes(c.id) && <span className="card-home">🏠</span>}
              {state.unseen.includes(c.id) && <span className="card-new" />}
            </button>
          )
        })}
      </div>

      {open && <CatSheet cat={open} game={game} onClose={() => setOpen(null)} />}
    </div>
  )
}

function CatSheet({ cat, game, onClose }: { cat: Cat; game: Game; onClose: () => void }) {
  const n = game.state.owned[cat.id] ?? 0
  const r = RARITY[cat.rarity]
  const inHouse = game.state.house.includes(cat.id)
  const full = !inHouse && game.state.house.length >= HOUSE_MAX
  const [mood, setMood] = useState<CatMood>('normal')
  const [hearts, setHearts] = useState<number[]>([])

  const pet = () => {
    if (!n) return
    sfx.meow(0.9 + Math.random() * 0.3)
    vibrate(20)
    setMood('joie')
    setHearts((h) => [...h.slice(-3), Date.now()])
    setTimeout(() => setMood('normal'), 900)
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" style={{ '--rc': r.color, '--rg': r.glow } as CSSProperties} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-cat" onPointerDown={pet}>
          <div className="sheet-glow" />
          <CatSvg look={cat.look} seed={cat.id} silhouette={!n} mood={mood} />
          {hearts.map((k) => (
            <Burst key={k} count={8} colors={['#ff4d79', '#ff8fb1']} shape="heart" spread={90} duration={900} />
          ))}
        </div>
        <div className="rarity-pill" style={{ background: r.color }}>
          {r.label}
        </div>
        <h2 className="sheet-name">{n ? cat.name : '???'}</h2>
        <p className="sheet-desc">{n ? cat.description : 'Pas encore trouvé. Ouvre des coffres !'}</p>
        {n > 0 && (
          <>
            <div className="sheet-owned">×{n}</div>
            <button
              className={`btn ${inHouse ? 'btn-ghost' : 'btn-primary'} btn-big`}
              disabled={full}
              onClick={() => {
                sfx.tap()
                vibrate(15)
                game.toggleHouse(cat.id)
              }}
            >
              {inHouse ? '🏠 Retirer de la maison' : full ? 'Maison pleine (10)' : '🏠 Mettre dans la maison'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
