/**
 * Données des chats de Catsncats.
 *
 * Pour ajouter un chat : copier une ligne et changer le nom, la rareté,
 * la description et l'apparence. L'identifiant est calculé à partir du nom
 * (attention : renommer un chat le fait « disparaître » des sauvegardes existantes).
 *
 * Apparence (voir types.ts) :
 *   fur      couleur du pelage          mark     couleur des rayures / taches
 *   belly    couleur du ventre           pattern  uni, tigre, taches, smoking, bicolore, calico, points, chaussettes
 *   body     bebe, maigre, normal, gros, grand
 *   coat     court, long, nu             ears     normales, pliees, grandes, plumets
 *   eyes     couleur des yeux (eyes2 pour des yeux vairons)
 *   eyeShape ronds, endormis, mechants, grands, points
 *   accessories  noeud, collier, couronne, lunettes, cornes...  aura  couleur d'aura
 */
import type { Cat, CatLook, Rarity } from './types'

/** Couleurs de pelage. */
const F = {
  noir: '#2a2a30',
  blanc: '#f6f3ee',
  gris: '#8d939c',
  bleu: '#7c8798',
  fumee: '#55585f',
  argent: '#c7ccd3',
  creme: '#f1dcb4',
  roux: '#e8852c',
  rouxClair: '#f2aa5c',
  rouxFonce: '#c4581c',
  brun: '#7a5136',
  chocolat: '#58382a',
  cannelle: '#a8643a',
  fauve: '#c9a27e',
  lilas: '#b9a8b6',
  sable: '#dcc092',
  peau: '#e9b9a9',
  peauGrise: '#b9a9a6',
  caramel: '#d08a3c',
  rose: '#f59ac0',
}

/** Couleurs d'yeux. */
const E = {
  ambre: '#e8a221',
  vert: '#57b85a',
  bleu: '#47a2e0',
  jaune: '#f0d22c',
  cuivre: '#c8702b',
  noisette: '#9b8a3a',
  turquoise: '#2ec4b6',
  rouge: '#ff2a2a',
  noir: '#1a1a1a',
  violet: '#9b5de5',
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const cat = (name: string, rarity: Rarity, description: string, look: CatLook): Cat => ({
  id: slug(name),
  name,
  rarity,
  description,
  look,
})

export const CATS: Cat[] = [
  // ───────────────────────── COMMUNS (40) ─────────────────────────
  cat('Patapouf', 'commun', 'Fait du sport : il soulève sa gamelle trois fois par jour.', { fur: F.gris, pattern: 'tigre', mark: F.fumee, eyes: E.ambre, body: 'gros' }),
  cat('Minou', 'commun', 'Le modèle de base. Livré sans mode d’emploi, mais avec des griffes.', { fur: F.brun, pattern: 'tigre', mark: F.chocolat, eyes: E.vert }),
  cat('Caramel', 'commun', 'Colle aux doigts, aux pulls et au canapé.', { fur: F.caramel, eyes: E.ambre }),
  cat('Grisou', 'commun', 'Champion du monde de cache-cache dans la poussière.', { fur: F.gris, eyes: E.jaune }),
  cat('Moustache', 'commun', 'Ses moustaches ont leur propre compte Instagram.', { fur: F.blanc, pattern: 'taches', mark: F.noir, eyes: E.vert }),
  cat('Pistache', 'commun', 'A déjà mangé trois plantes vertes. Et un cactus, une fois.', { fur: F.creme, eyes: E.vert }),
  cat('Biscotte', 'commun', 'Fait « crac » quand on le prend dans les bras.', { fur: F.sable, pattern: 'tigre', mark: F.cannelle, eyes: E.noisette, body: 'maigre' }),
  cat('Chaussette', 'commun', 'On ne retrouve jamais l’autre chaussette. C’est lui.', { fur: F.noir, pattern: 'chaussettes', eyes: E.jaune }),
  cat('Nuage', 'commun', 'Perd assez de poils par jour pour tricoter un deuxième chat.', { fur: F.blanc, coat: 'long', eyes: E.bleu, body: 'gros' }),
  cat('Cookie', 'commun', 'Ne le trempez pas dans le lait, il déteste ça.', { fur: F.sable, pattern: 'taches', mark: F.chocolat, eyes: E.ambre }),
  cat('Filou', 'commun', 'Casier judiciaire : 47 vols de jambon.', { fur: F.roux, pattern: 'tigre', mark: F.rouxFonce, eyes: E.vert, body: 'maigre' }),
  cat('Pantoufle', 'commun', 'Dort dans vos chaussons. Avec vos pieds dedans si possible.', { fur: F.gris, pattern: 'chaussettes', eyes: E.ambre, eyeShape: 'endormis' }),
  cat('Réglisse', 'commun', 'Invisible la nuit. Très visible sur un pantalon blanc.', { fur: F.noir, eyes: E.ambre }),
  cat('Tigrou', 'commun', 'Rugit très fort. Enfin, il essaie. Ça fait « mip ».', { fur: F.roux, pattern: 'tigre', mark: F.chocolat, eyes: E.vert }),
  cat('Pompon', 'commun', 'Rebondit. On ne sait pas pourquoi. Il rebondit, c’est tout.', { fur: F.creme, coat: 'long', eyes: E.bleu, body: 'bebe' }),
  cat('Galette', 'commun', 'S’aplatit au soleil jusqu’à devenir un tapis.', { fur: F.fauve, eyes: E.noisette, body: 'gros' }),
  cat('Cachou', 'commun', 'Petit, noir, et persuadé d’être une panthère.', { fur: F.noir, eyes: E.vert, body: 'bebe' }),
  cat('Pixel', 'commun', 'S’assoit toujours sur le clavier pile pendant la réunion.', { fur: F.bleu, pattern: 'bicolore', eyes: E.ambre }),
  cat('Flocon', 'commun', 'Fond dès qu’on le gratte sous le menton.', { fur: F.blanc, eyes: E.bleu }),
  cat('Gribouille', 'commun', 'A été dessiné par un enfant de quatre ans. Et il en est fier.', { fur: F.argent, pattern: 'tigre', mark: F.noir, eyes: E.vert }),
  cat('Bouboule', 'commun', 'N’est pas gros. Il est en mode économie d’énergie.', { fur: F.roux, eyes: E.ambre, body: 'gros' }),
  cat('Domino', 'commun', 'Quand il tombe, tous les vases tombent avec lui.', { fur: F.noir, pattern: 'calico', mark: F.blanc, eyes: E.jaune }),
  cat('Pruneau', 'commun', 'Tout fripé, mais il assure que c’est la mode.', { fur: F.peauGrise, coat: 'nu', eyes: E.vert, body: 'maigre', ears: 'grandes' }),
  cat('Mistigri', 'commun', 'Connaît toutes les poubelles du quartier par leur prénom.', { fur: F.gris, pattern: 'tigre', mark: F.noir, eyes: E.jaune, body: 'maigre' }),
  cat('Patachon', 'commun', 'Fait la fête de 3 h à 5 h du matin. Tous les soirs.', { fur: F.noir, pattern: 'smoking', eyes: E.vert }),
  cat('Croquette', 'commun', 'Entend un paquet s’ouvrir à trois kilomètres.', { fur: F.caramel, pattern: 'tigre', mark: F.cannelle, eyes: E.ambre }),
  cat('Sushi', 'commun', 'Rêve de saumon. Se contente de pâtée.', { fur: F.blanc, pattern: 'calico', mark: F.roux, eyes: E.vert }),
  cat('Gamelle', 'commun', 'Sa gamelle est à moitié vide. Donc vide. Donc c’est un drame.', { fur: F.gris, pattern: 'bicolore', eyes: E.jaune, body: 'gros' }),
  cat('Ficelle', 'commun', 'Passe sous les portes. Littéralement.', { fur: F.fauve, eyes: E.vert, body: 'maigre' }),
  cat('Tartine', 'commun', 'Retombe toujours du côté du beurre.', { fur: F.rouxClair, pattern: 'tigre', mark: F.roux, eyes: E.ambre }),
  cat('Mochi', 'commun', 'Si on appuie dessus, il fait « pouic ».', { fur: F.blanc, eyes: E.noir, eyeShape: 'points', body: 'gros' }),
  cat('Roquette', 'commun', 'Passe de 0 à 50 km/h dans le couloir à 4 h du matin.', { fur: F.gris, pattern: 'chaussettes', eyes: E.vert, body: 'maigre' }),
  cat('Tonnerre', 'commun', 'Ses pas font trembler les verres. Il pèse 4 kilos.', { fur: F.fumee, eyes: E.jaune, body: 'grand' }),
  cat('Fripouille', 'commun', 'Un ange. Quand il dort. Donc rarement.', { fur: F.noir, pattern: 'chaussettes', eyes: E.vert, body: 'bebe' }),
  cat('Ratatouille', 'commun', 'Un peu de toutes les couleurs, comme les restes du frigo.', { fur: F.blanc, pattern: 'calico', mark: F.roux, belly: F.noir, eyes: E.vert }),
  cat('Hibou', 'commun', 'Vous fixe dans le noir. Sans cligner. Depuis 20 minutes.', { fur: F.gris, pattern: 'tigre', mark: F.fumee, eyes: E.ambre, eyeShape: 'grands' }),
  cat('Truffe', 'commun', 'Renifle tout. Même ce qui ne se renifle pas.', { fur: F.chocolat, eyes: E.ambre }),
  cat('Marmotte', 'commun', 'Dort 20 heures par jour et se plaint d’être fatigué.', { fur: F.fauve, eyes: E.ambre, eyeShape: 'endormis', body: 'gros' }),
  cat('Chipie', 'commun', 'Pousse les objets des tables en vous regardant droit dans les yeux.', { fur: F.blanc, pattern: 'calico', mark: F.noir, eyes: E.jaune, eyeShape: 'mechants' }),
  cat('Gaufrette', 'commun', 'Croustillante de caractère, fondante de câlins.', { fur: F.sable, pattern: 'tigre', mark: F.caramel, eyes: E.ambre, body: 'gros' }),

  // ───────────────────────── PEU COMMUNS (27) ─────────────────────────
  cat('Sphinxou', 'peu-commun', 'N’a pas de poils, mais un abonnement chez le dermato.', { fur: F.peau, coat: 'nu', ears: 'grandes', eyes: E.bleu }),
  cat('Persan Pompom', 'peu-commun', 'Fait un brushing tous les matins. Le vôtre, avec ses poils.', { fur: F.blanc, coat: 'long', eyes: E.cuivre, body: 'gros', ears: 'pliees' }),
  cat('Siamoise', 'peu-commun', 'Parle plus que votre tante au repas de Noël.', { fur: F.creme, pattern: 'points', mark: F.chocolat, eyes: E.bleu, body: 'maigre' }),
  cat('Maine Coon', 'peu-commun', 'Pas un chat : un petit lion qui a raté son casting.', { fur: F.brun, pattern: 'tigre', mark: F.noir, coat: 'long', eyes: E.ambre, body: 'grand', ears: 'plumets' }),
  cat('Scottish Fold', 'peu-commun', 'Ses oreilles sont pliées pour mieux ignorer vos ordres.', { fur: F.argent, pattern: 'tigre', mark: F.fumee, eyes: E.cuivre, ears: 'pliees', eyeShape: 'grands' }),
  cat('Bengal', 'peu-commun', 'Un léopard en version appartement. La version sauvage reste dispo.', { fur: F.caramel, pattern: 'taches', mark: F.chocolat, eyes: E.vert, body: 'grand' }),
  cat('Chartreux', 'peu-commun', 'Élevé par des moines. A gardé le vœu de silence, sauf à l’heure du repas.', { fur: F.bleu, eyes: E.cuivre, body: 'gros' }),
  cat('Ragdoll', 'peu-commun', 'Se laisse tomber dans vos bras comme un sac de linge propre.', { fur: F.blanc, pattern: 'points', mark: F.fumee, coat: 'long', eyes: E.bleu, body: 'grand' }),
  cat('Bleu Russe', 'peu-commun', 'Ne parle que russe. Enfin, il ne parle pas. Mais en russe.', { fur: F.bleu, eyes: E.vert, body: 'maigre' }),
  cat('Sacré de Birmanie', 'peu-commun', 'Porte des gants blancs pour ne pas laisser d’empreintes.', { fur: F.creme, pattern: 'points', mark: F.brun, coat: 'long', eyes: E.bleu }),
  cat('Devon Rex', 'peu-commun', 'Mi-chat, mi-elfe, cent pour cent farceur.', { fur: F.gris, coat: 'nu', eyes: E.ambre, ears: 'grandes', body: 'maigre', eyeShape: 'grands' }),
  cat('Norvégien', 'peu-commun', 'Prévu pour -30 °C. Se plaint quand le radiateur est éteint.', { fur: F.argent, pattern: 'tigre', mark: F.noir, coat: 'long', eyes: E.vert, ears: 'plumets', body: 'grand' }),
  cat('Angora', 'peu-commun', 'Un œil pour vous aimer, l’autre pour vous juger.', { fur: F.blanc, coat: 'long', eyes: E.bleu, eyes2: E.ambre, body: 'maigre' }),
  cat('Savannah', 'peu-commun', 'Saute jusqu’au frigo. Ouvre le frigo. Ferme pas le frigo.', { fur: F.sable, pattern: 'taches', mark: F.noir, eyes: E.ambre, ears: 'grandes', body: 'grand' }),
  cat('Munchkin', 'peu-commun', 'Pattes courtes, ambitions immenses.', { fur: F.fauve, pattern: 'tigre', mark: F.brun, eyes: E.vert, body: 'bebe' }),
  cat('Bombay', 'peu-commun', 'Une panthère de poche, garantie sans danger. Ou presque.', { fur: F.noir, eyes: E.cuivre, eyeShape: 'grands' }),
  cat('Lykoi', 'peu-commun', 'Le chat-garou. Se transforme en boule de poils à la pleine lune.', { fur: F.fumee, pattern: 'taches', mark: F.argent, coat: 'nu', eyes: E.ambre, eyeShape: 'mechants' }),
  cat('Grelot', 'peu-commun', 'Impossible de chasser discrètement. Les oiseaux le remercient.', { fur: F.blanc, pattern: 'bicolore', mark: F.roux, belly: F.blanc, eyes: E.vert, accessories: ['grelot'] }),
  cat('Pirate', 'peu-commun', 'A abordé le frigo, pillé le thon et caché le trésor sous le lit.', { fur: F.noir, pattern: 'smoking', eyes: E.jaune, accessories: ['bandana'] }),
  cat('Professeur', 'peu-commun', 'A lu tous les livres de la maison. En dormant dessus.', { fur: F.gris, pattern: 'tigre', mark: F.fumee, eyes: E.ambre, accessories: ['lunettes'] }),
  cat('Gentleman', 'peu-commun', 'Vomit sur le tapis, mais toujours avec élégance.', { fur: F.noir, pattern: 'smoking', eyes: E.vert, accessories: ['noeud-pap'] }),
  cat('Princesse', 'peu-commun', 'N’accepte que l’eau du robinet de la salle de bain. Celui de gauche.', { fur: F.blanc, coat: 'long', eyes: E.bleu, accessories: ['noeud'] }),
  cat('DJ Minou', 'peu-commun', 'Mixe des ronrons en boucle. Gros succès à 3 h du matin.', { fur: F.fumee, pattern: 'chaussettes', eyes: E.turquoise, accessories: ['casque'] }),
  cat('Banquier', 'peu-commun', 'Prend 30 % d’intérêt sur chaque croquette prêtée.', { fur: F.brun, pattern: 'bicolore', eyes: E.noisette, accessories: ['cravate'], body: 'gros' }),
  cat('Hipster', 'peu-commun', 'Aimait les cartons avant que ce soit cool.', { fur: F.gris, pattern: 'tigre', mark: F.brun, eyes: E.vert, accessories: ['lunettes', 'echarpe'] }),
  cat('Ninja', 'peu-commun', 'Vous ne l’avez pas vu. Il est déjà dans votre assiette.', { fur: F.noir, eyes: E.vert, eyeShape: 'mechants', body: 'maigre', accessories: ['bandana'] }),
  cat('Sumo', 'peu-commun', 'S’assoit sur vous. Vous ne vous relevez pas.', { fur: F.creme, pattern: 'bicolore', mark: F.creme, eyes: E.noisette, body: 'gros', eyeShape: 'endormis' }),

  // ───────────────────────── RARES (16) ─────────────────────────
  cat('Rouqui', 'rare', 'Le chat le plus paresseux du monde. Il a mis trois jours à lire cette phrase.', { fur: F.roux, pattern: 'tigre', mark: F.rouxFonce, eyes: E.ambre, eyeShape: 'endormis', body: 'gros', coat: 'long' }),
  cat('O’Malley', 'rare', 'Chat de gouttière, cœur de velours, voix de crooner.', { fur: F.rouxClair, pattern: 'tigre', mark: F.roux, eyes: E.bleu, body: 'grand', accessories: ['echarpe'] }),
  cat('Pattenrond', 'rare', 'Une tête écrasée contre une vitre, mais un flair infaillible pour les rats.', { fur: F.rouxClair, coat: 'long', eyes: E.jaune, body: 'gros', ears: 'pliees', eyeShape: 'mechants' }),
  cat('Lucifer', 'rare', 'Un gros chat très méchant. Il a mangé la pantoufle de verre.', { fur: F.noir, pattern: 'smoking', mark: F.gris, belly: F.gris, eyes: E.vert, eyeShape: 'mechants', body: 'gros' }),
  cat('Figaro', 'rare', 'Petit chaton boudeur. Boude même pendant qu’il boude.', { fur: F.noir, pattern: 'smoking', eyes: E.vert, body: 'bebe', eyeShape: 'grands' }),
  cat('Azraël', 'rare', 'Rêve d’attraper un petit bonhomme bleu. Échoue tous les épisodes.', { fur: F.rouxFonce, pattern: 'tigre', mark: F.brun, eyes: E.jaune, eyeShape: 'mechants', body: 'maigre' }),
  cat('Miss Teigne', 'rare', 'Rapporte tout au concierge. Absolument tout.', { fur: F.gris, eyes: E.rouge, eyeShape: 'mechants', body: 'maigre' }),
  cat('Mr. Bigglesworth', 'rare', 'Assis sur les genoux du méchant, il valide chaque plan diabolique.', { fur: F.peauGrise, coat: 'nu', eyes: E.bleu, ears: 'grandes', eyeShape: 'mechants', accessories: ['collier'] }),
  cat('Larry', 'rare', 'Chef souricier au gouvernement. A survécu à cinq Premiers ministres.', { fur: F.brun, pattern: 'bicolore', mark: F.chocolat, eyes: E.vert, accessories: ['cravate'] }),
  cat('Maru', 'rare', 'Voit un carton. Entre dans le carton. Fin de l’histoire.', { fur: F.blanc, pattern: 'bicolore', mark: F.brun, eyes: E.noisette, ears: 'pliees', body: 'gros' }),
  cat('Tama', 'rare', 'Cheffe de gare. Les trains partent quand elle a fini sa sieste.', { fur: F.blanc, pattern: 'calico', mark: F.roux, belly: F.noir, eyes: E.ambre, accessories: ['couronne'] }),
  cat('Magicien', 'rare', 'Fait disparaître le jambon. Le tour marche à tous les coups.', { fur: F.noir, pattern: 'smoking', eyes: E.violet, accessories: ['chapeau-sorciere'] }),
  cat('Chevalier', 'rare', 'A juré de défendre la maison contre l’aspirateur.', { fur: F.argent, pattern: 'tigre', mark: F.fumee, eyes: E.bleu, accessories: ['cape'] }),
  cat('Fantôme', 'rare', 'Traverse les murs. Sauf la baie vitrée, il s’y cogne à chaque fois.', { fur: '#e8ecf5', coat: 'long', eyes: E.turquoise, aura: '#bfe9ff' }),
  cat('Rockstar', 'rare', 'A cassé une guitare sur scène. Enfin, un rouleau de papier toilette.', { fur: F.noir, eyes: E.rouge, accessories: ['lunettes-noires', 'bandana'] }),
  cat('Sultan', 'rare', 'Exige trois coussins, un éventail et qu’on l’appelle Votre Ronronnerie.', { fur: F.creme, coat: 'long', eyes: E.cuivre, body: 'gros', accessories: ['couronne'] }),

  // ───────────────────────── ÉPIQUES (12) ─────────────────────────
  cat('Bellatrix', 'epique', 'Une toute petite chatte noire. Mignonne à 1000 %, dangereuse à 2000 %.', { fur: F.noir, eyes: E.jaune, eyeShape: 'grands', body: 'bebe', accessories: ['noeud'], aura: '#ffb3e1' }),
  cat('Neo', 'epique', 'Roux dessus, blanc dessous. Esquive les bisous au ralenti.', { fur: F.roux, pattern: 'bicolore', mark: F.rouxFonce, eyes: E.vert, accessories: ['lunettes-noires'], aura: '#5cff8a' }),
  cat('Kumo', 'epique', 'Smoking impeccable, moustache de gentleman et une liste blanche sur le front. Toujours au premier rang pour les photos.', { fur: F.noir, pattern: 'smoking', eyes: '#c9a043', blaze: true, accessories: ['moustache'], aura: '#d9e4ff' }),
  cat('Yami', 'epique', 'Grande fourrure blanche, calotte noire et petite moustache sous le nez. Te regarde de loin d’un air très, très sceptique.', { fur: F.blanc, pattern: 'masque', mark: F.noir, coat: 'long', eyes: '#a8a14a', eyeShape: 'endormis', accessories: ['tache-nez'], aura: '#e9f1ff' }),
  cat('Tom', 'epique', 'Poursuit la même souris depuis 1940. Ne lâche rien.', { fur: F.bleu, pattern: 'bicolore', eyes: E.jaune, body: 'grand', eyeShape: 'mechants' }),
  cat('Gros Minet', 'epique', 'Il est sûr d’avoir vu un rominet. Il l’a vu, il l’a vu !', { fur: F.noir, pattern: 'smoking', eyes: E.jaune, body: 'grand', aura: '#ff6b6b' }),
  cat('Félix le Chat', 'epique', 'Sourit depuis 1919. Ses joues n’en peuvent plus.', { fur: '#151518', pattern: 'smoking', belly: '#f2dcc2', eyes: '#ffffff', eyeShape: 'grands', accessories: ['sourire'], aura: '#ffffff' }),
  cat('Duchesse', 'epique', 'Ne miaule pas : elle fait des vocalises.', { fur: F.blanc, coat: 'long', eyes: E.bleu, accessories: ['noeud', 'collier'] }),
  cat('Jiji', 'epique', 'Le chat d’une sorcière. Il fait les commentaires pendant les vols.', { fur: F.noir, eyes: '#ffffff', eyeShape: 'grands', ears: 'grandes', body: 'maigre', accessories: ['grelot'] }),
  cat('Luna', 'epique', 'Une lune sur le front, et toujours un conseil à donner.', { fur: F.noir, eyes: E.rouge, accessories: ['lune'], aura: '#ffe680' }),
  cat('Pusheen', 'epique', 'Mange un cookie. Puis un autre. Puis le paquet.', { fur: F.gris, pattern: 'tigre', mark: F.fumee, eyes: E.noir, eyeShape: 'points', body: 'gros' }),
  cat('Grumpy Cat', 'epique', 'A lu ta description. Elle est nulle.', { fur: F.creme, pattern: 'points', mark: F.brun, eyes: E.bleu, eyeShape: 'mechants', body: 'bebe', aura: '#9aa8ff' }),

  // ───────────────────────── LÉGENDAIRES (5) ─────────────────────────
  cat('Fox', 'legendaire', 'Roux, démoniaque, yeux rouges. S’il ronronne, cours.', { fur: F.rouxFonce, pattern: 'tigre', mark: '#7a1f0a', eyes: E.rouge, eyeShape: 'mechants', accessories: ['cornes'], aura: '#ff2a00' }),
  cat('Garfield', 'legendaire', 'Déteste les lundis, adore les lasagnes, tolère les humains.', { fur: F.roux, pattern: 'tigre', mark: F.noir, eyes: '#f4f4f4', eyeShape: 'endormis', body: 'gros', aura: '#ffb347' }),
  cat('Le Chat Botté', 'legendaire', 'Bottes en cuir, chapeau à plume, et des yeux de chaton quand ça l’arrange.', { fur: F.roux, pattern: 'tigre', mark: F.rouxFonce, eyes: E.vert, eyeShape: 'grands', accessories: ['chapeau-plume', 'bottes'], aura: '#ffd34d' }),
  cat('McGonagall', 'legendaire', 'Professeure, animagus, et toujours 10 points de moins pour ta maison.', { fur: F.argent, pattern: 'tigre', mark: F.fumee, eyes: E.vert, eyeShape: 'mechants', accessories: ['lunettes', 'chapeau-sorciere'], aura: '#4cd964' }),
  cat('Chat du Cheshire', 'legendaire', 'Disparaît en ne laissant que son sourire. Et des poils violets.', { fur: '#c46bd6', pattern: 'tigre', mark: '#6b2a8f', eyes: E.jaune, accessories: ['sourire'], aura: '#ff7bf2' }),
]

export const CAT_BY_ID: Record<string, Cat> = Object.fromEntries(CATS.map((c) => [c.id, c]))
