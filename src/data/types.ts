export type Rarity = 'commun' | 'peu-commun' | 'rare' | 'epique' | 'legendaire'

/** Motif du pelage. */
export type Pattern =
  | 'uni' // couleur unie
  | 'tigre' // rayures (tabby)
  | 'taches' // taches rondes
  | 'smoking' // noir et blanc façon smoking (ventre, museau, pattes)
  | 'bicolore' // dessus coloré, dessous blanc
  | 'calico' // grandes taches de deux couleurs
  | 'points' // extrémités foncées (siamois)
  | 'chaussettes' // pattes blanches seulement
  | 'masque' // corps blanc, calotte, oreilles, dos et queue de la couleur `mark`

/** Silhouette générale. */
export type Body = 'bebe' | 'maigre' | 'normal' | 'gros' | 'grand'

export type Coat = 'court' | 'long' | 'nu'

export type Ears = 'normales' | 'pliees' | 'grandes' | 'plumets'

export type EyeShape = 'ronds' | 'endormis' | 'mechants' | 'grands' | 'points'

export type Accessory =
  | 'noeud'
  | 'collier'
  | 'grelot'
  | 'chapeau-plume'
  | 'bottes'
  | 'couronne'
  | 'lunettes'
  | 'lunettes-noires'
  | 'echarpe'
  | 'chapeau-sorciere'
  | 'bandana'
  | 'fleur'
  | 'monocle'
  | 'cravate'
  | 'noeud-pap'
  | 'aureole'
  | 'cornes'
  | 'casque'
  | 'lune'
  | 'sourire'
  | 'arc-en-ciel'
  | 'cape'
  | 'grelot-dore'
  | 'moustache' // marque de couleur `mark` en forme de moustache sous la bouche
  | 'tache-nez' // petite tache de couleur `mark` sous le nez

export interface CatLook {
  /** Couleur principale du pelage. */
  fur: string
  /** Couleur secondaire (rayures, taches, extrémités...). */
  mark?: string
  /** Couleur du ventre / museau (blanc par défaut pour smoking, bicolore, chaussettes). */
  belly?: string
  pattern?: Pattern
  body?: Body
  coat?: Coat
  ears?: Ears
  /** Couleur des yeux. */
  eyes: string
  /** Couleur de l'œil droit si yeux vairons. */
  eyes2?: string
  eyeShape?: EyeShape
  accessories?: Accessory[]
  /** Couleur de l'aura pour les chats spéciaux. */
  aura?: string
  /** Liste blanche sur le front (entre les yeux). */
  blaze?: boolean
}

export interface Cat {
  id: string
  name: string
  rarity: Rarity
  description: string
  look: CatLook
}
