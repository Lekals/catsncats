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
  { id: 'commun', label: 'Commun', chance: 55, color: '#bcc4b4', glow: '#fffaf0', tier: 0 },
  { id: 'peu-commun', label: 'Peu commun', chance: 25, color: '#86b86a', glow: '#d4f2b8', tier: 1 },
  { id: 'rare', label: 'Rare', chance: 13, color: '#5fa9c9', glow: '#bfe6f2', tier: 2 },
  { id: 'epique', label: 'Épique', chance: 6, color: '#a881cf', glow: '#e4d0f5', tier: 3 },
  { id: 'legendaire', label: 'Légendaire', chance: 1, color: '#f2b84b', glow: '#fff0c2', tier: 4 },
]

export const RARITY: Record<Rarity, RarityInfo> = Object.fromEntries(
  RARITIES.map((r) => [r.id, r]),
) as Record<Rarity, RarityInfo>
