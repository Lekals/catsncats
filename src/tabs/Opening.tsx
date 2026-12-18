import { useState } from 'react'
import { CATS } from '../data/cats'
import { sfx, vibrate } from '../game/feedback'
import { CHEST_INTERVAL_MS, SOULS_PER_CHEST, type Game, type OpenResult } from '../game/state'
import { Chest } from '../ui/Chest'
import { ChestReveal } from '../ui/ChestReveal'
import { SoulIcon } from '../ui/icons'

function formatTime(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function Opening({ game }: { game: Game }) {
  const { state } = game
  const [reveal, setReveal] = useState<{ result: OpenResult; k: number } | null>(null)
  const remaining = state.nextChestAt - game.now
  const timerPct = 100 - (remaining / CHEST_INTERVAL_MS) * 100
  const ownedCount = CATS.filter((c) => state.owned[c.id]).length

  const open = () => {
    const result = game.openChest()
    if (!result) {
      sfx.tap()
      vibrate([10, 40, 10])
      return
    }
    setReveal({ result, k: Date.now() })
  }

  return (
    <div className="opening">
      <div className="open-top">
        <div className="souls" aria-label="Petites âmes">
          {Array.from({ length: SOULS_PER_CHEST }, (_, i) => (
            <SoulIcon key={i} filled={i < state.souls} />
          ))}
        </div>
        <div className="mini-progress">
          <span>
            {ownedCount}/{CATS.length}
          </span>
          <div className="progress small">
            <div className="progress-fill" style={{ width: `${(ownedCount / CATS.length) * 100}%` }} />
          </div>
        </div>
      </div>

      <button className={`big-chest ${state.chests > 0 ? 'ready' : 'empty'}`} onClick={open} aria-label="Ouvrir un coffre">
        <div className="big-chest-glow" />
        <Chest />
        <span className="chest-count">{state.chests}</span>
      </button>

      <div className="timer">
        <div className="timer-label">
          <span className="timer-plus">+1</span>
          <span className="timer-time">{formatTime(remaining)}</span>
        </div>
        <div className="progress timer-bar">
          <div className="progress-fill" style={{ width: `${timerPct}%` }} />
        </div>
      </div>

      {reveal && (
        <ChestReveal
          key={reveal.k}
          result={reveal.result}
          chestsLeft={state.chests}
          onAgain={open}
          onClose={() => setReveal(null)}
        />
      )}
    </div>
  )
}
