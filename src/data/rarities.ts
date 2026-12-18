import type { Rarity } from './types'

export interface RarityInfo {
  id: Rarity
  label: string
  /** Probabilité de tirage, en pourcentage. Le total fait 100. */
  chance: number
  color: string
  glow: string
  /** Niveau de mise en scène de l'ouverture : 0 (simple) à 4 (grandiose). */
  tier: number
}

export const RARITIES: RarityInfo[] = [
  { id: 'commun', label: 'Commun', chance: 55, color: '#b8c2cc', glow: '#ffffff', tier: 0 },
  { id: 'peu-commun', label: 'Peu commun', chance: 25, color: '#5fd068', glow: '#a6ffb0', tier: 1 },
  { id: 'rare', label: 'Rare', chance: 13, color: '#3ea7ff', glow: '#9fd4ff', tier: 2 },
  { id: 'epique', label: 'Épique', chance: 6, color: '#b25cff', glow: '#e0b5ff', tier: 3 },
  { id: 'legendaire', label: 'Légendaire', chance: 1, color: '#ffb81c', glow: '#fff09a', tier: 4 },
]

export const RARITY: Record<Rarity, RarityInfo> = Object.fromEntries(
  RARITIES.map((r) => [r.id, r]),
) as Record<Rarity, RarityInfo>
