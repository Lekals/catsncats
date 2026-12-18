import { useCallback, useEffect, useReducer, useState } from 'react'
import { CATS, CAT_BY_ID } from '../data/cats'
import { RARITIES } from '../data/rarities'
import type { Cat } from '../data/types'

export const CHEST_INTERVAL_MS = 30 * 60 * 1000
export const START_CHESTS = 10
export const HOUSE_MAX = 10
export const SOULS_PER_CHEST = 2
const STORAGE_KEY = 'catsncats-save-v1'

export interface SaveData {
  v: 1
  /** Nombre d'exemplaires obtenus par chat. */
  owned: Record<string, number>
  /** Chats présents dans la maison (max 10). */
  house: string[]
  chests: number
  /** Horodatage (ms) de l'arrivée du prochain coffre gratuit. */
  nextChestAt: number
  souls: number
  /** Chats obtenus mais pas encore vus dans la collection. */
  unseen: string[]
}

export interface OpenResult {
  cat: Cat
  isNew: boolean
  /** Un doublon a donné une petite âme. */
  soul: boolean
  /** Deux petites âmes se sont transformées en coffre. */
  bonusChest: boolean
}

function freshSave(now: number): SaveData {
  return { v: 1, owned: {}, house: [], chests: START_CHESTS, nextChestAt: now + CHEST_INTERVAL_MS, souls: 0, unseen: [] }
}

function load(): SaveData {
  const now = Date.now()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshSave(now)
    const data = JSON.parse(raw) as SaveData
    if (data.v !== 1) return freshSave(now)
    // On ignore les chats supprimés du fichier de données.
    data.owned = Object.fromEntries(Object.entries(data.owned).filter(([id]) => CAT_BY_ID[id]))
    data.house = data.house.filter((id) => CAT_BY_ID[id] && data.owned[id])
    data.unseen = (data.unseen ?? []).filter((id) => CAT_BY_ID[id])
    return accrue(data, now)
  } catch {
    return freshSave(now)
  }
}

/** Ajoute les coffres gagnés pendant l'absence (le timer tourne hors ligne). */
function accrue(s: SaveData, now: number): SaveData {
  if (now < s.nextChestAt) return s
  const gained = 1 + Math.floor((now - s.nextChestAt) / CHEST_INTERVAL_MS)
  return { ...s, chests: s.chests + gained, nextChestAt: s.nextChestAt + gained * CHEST_INTERVAL_MS }
}

const CATS_BY_RARITY = Object.fromEntries(RARITIES.map((r) => [r.id, CATS.filter((c) => c.rarity === r.id)]))

export function rollCat(rand = Math.random): Cat {
  const total = RARITIES.reduce((a, r) => a + r.chance, 0)
  let x = rand() * total
  let rarity = RARITIES[0]
  for (const r of RARITIES) {
    if (x < r.chance) {
      rarity = r
      break
    }
    x -= r.chance
  }
  const pool = CATS_BY_RARITY[rarity.id]
  return pool[Math.floor(rand() * pool.length)]
}

type Action =
  | { type: 'tick'; now: number }
  | { type: 'open'; result: OpenResult }
  | { type: 'toggleHouse'; id: string }
  | { type: 'seen'; id: string }
  | { type: 'reset'; now: number }

function reducer(s: SaveData, a: Action): SaveData {
  switch (a.type) {
    case 'tick':
      return accrue(s, a.now)
    case 'open': {
      const { cat, isNew, bonusChest, soul } = a.result
      const souls = s.souls + (soul ? 1 : 0) - (bonusChest ? SOULS_PER_CHEST : 0)
      return {
        ...s,
        chests: s.chests - 1 + (bonusChest ? 1 : 0),
        souls,
        owned: { ...s.owned, [cat.id]: (s.owned[cat.id] ?? 0) + 1 },
        house: isNew && s.house.length < HOUSE_MAX ? [...s.house, cat.id] : s.house,
        unseen: isNew ? [...s.unseen, cat.id] : s.unseen,
      }
    }
    case 'toggleHouse': {
      if (s.house.includes(a.id)) return { ...s, house: s.house.filter((id) => id !== a.id) }
      if (s.house.length >= HOUSE_MAX || !s.owned[a.id]) return s
      return { ...s, house: [...s.house, a.id] }
    }
    case 'seen':
      return s.unseen.includes(a.id) ? { ...s, unseen: s.unseen.filter((id) => id !== a.id) } : s
    case 'reset':
      return freshSave(a.now)
  }
}

export function useGame() {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* stockage indisponible (navigation privée, iframe) : on joue sans sauvegarde */
    }
  }, [state])

  useEffect(() => {
    const tick = () => {
      const n = Date.now()
      setNow(n)
      dispatch({ type: 'tick', now: n })
    }
    const t = setInterval(tick, 1000)
    const onVisible = tick
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  /** Tire un chat et l'enregistre. Renvoie null s'il n'y a plus de coffre. */
  const openChest = useCallback((): OpenResult | null => {
    if (state.chests <= 0) return null
    const cat = rollCat()
    const isNew = !state.owned[cat.id]
    const soul = !isNew
    const bonusChest = soul && state.souls + 1 >= SOULS_PER_CHEST
    const result = { cat, isNew, soul, bonusChest }
    dispatch({ type: 'open', result })
    return result
  }, [state.chests, state.owned, state.souls])

  const toggleHouse = useCallback((id: string) => dispatch({ type: 'toggleHouse', id }), [])
  const markSeen = useCallback((id: string) => dispatch({ type: 'seen', id }), [])
  const reset = useCallback(() => dispatch({ type: 'reset', now: Date.now() }), [])

  return { state, now, openChest, toggleHouse, markSeen, reset }
}

export type Game = ReturnType<typeof useGame>
