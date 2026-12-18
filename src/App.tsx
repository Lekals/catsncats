import { useState } from 'react'
import { isMuted, setMuted, sfx, vibrate } from './game/feedback'
import { useGame } from './game/state'
import { Collection } from './tabs/Collection'
import { Home } from './tabs/Home'
import { Opening } from './tabs/Opening'
import { ChestIcon, GridIcon, HouseIcon, SoundIcon } from './ui/icons'

type Tab = 'maison' | 'collection' | 'ouverture'

export default function App() {
  const game = useGame()
  const [tab, setTab] = useState<Tab>(() => (game.state.house.length ? 'maison' : 'ouverture'))
  const [muted, setMutedState] = useState(isMuted())

  const go = (t: Tab) => {
    if (t === tab) return
    sfx.tap()
    vibrate(8)
    setTab(t)
  }

  return (
    <div className="app">
      <main className={`screen screen-${tab}`}>
        {tab === 'maison' && <Home game={game} onGoOpen={() => go('ouverture')} />}
        {tab === 'collection' && <Collection game={game} />}
        {tab === 'ouverture' && <Opening game={game} />}
      </main>

      <button
        className="sound-toggle"
        aria-label={muted ? 'Activer le son' : 'Couper le son'}
        onClick={() => {
          setMuted(!muted)
          setMutedState(!muted)
        }}
      >
        <SoundIcon on={!muted} />
      </button>

      <nav className="nav">
        <button className={`nav-btn ${tab === 'maison' ? 'active' : ''}`} onClick={() => go('maison')} aria-label="Maison">
          <HouseIcon />
        </button>
        <button className={`nav-btn ${tab === 'collection' ? 'active' : ''}`} onClick={() => go('collection')} aria-label="Collection">
          <GridIcon />
          {game.state.unseen.length > 0 && <span className="nav-badge dot" />}
        </button>
        <button className={`nav-btn ${tab === 'ouverture' ? 'active' : ''}`} onClick={() => go('ouverture')} aria-label="Ouverture">
          <ChestIcon />
          {game.state.chests > 0 && <span className="nav-badge">{game.state.chests}</span>}
        </button>
      </nav>
    </div>
  )
}
