import { CatSvg } from '../cat/CatSvg'
import { CATS } from '../data/cats'
import { RARITY } from '../data/rarities'

/** Planche de tous les chats, pour vérifier le dessin en développement : ouvrir /?gallery */
export default function Gallery() {
  const only = new URLSearchParams(location.search).get('gallery')
  const list = only ? CATS.filter((c) => only.split(',').includes(c.id)) : CATS
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${only ? 5 : 10}, 1fr)`, gap: 6, padding: 8, background: '#f3e4d2', color: '#222', height: '100%', overflow: 'auto' }}>
      {list.map((c) => (
        <div key={c.id} style={{ fontSize: 11, textAlign: 'center', borderBottom: `3px solid ${RARITY[c.rarity].color}` }}>
          <CatSvg look={c.look} seed={c.id} />
          {c.name}
        </div>
      ))}
    </div>
  )
}
