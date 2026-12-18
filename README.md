# Catsncats 🐱

Jeu mobile-first de collection de chats : ouvre des coffres, collectionne 100 chats (Commun → Légendaire) et regarde-les se balader dans ta maison.

![Aperçu](docs/apercu.jpg)

## Lancer le jeu

```bash
npm install
npm run dev      # puis ouvrir l'URL affichée (ajouter --host pour tester sur son téléphone)
npm run build    # version de production dans dist/
```

## Règles

- 10 coffres au départ, +1 coffre toutes les 30 minutes (le timer continue hors ligne).
- Probabilités : Commun 55 %, Peu commun 25 %, Rare 13 %, Épique 6 %, Légendaire 1 %.
- Un doublon donne une petite âme ; 2 petites âmes = 1 nouveau coffre.
- Jusqu'à 10 chats dans la Maison (à choisir depuis la fiche d'un chat dans la Collection).
- Sauvegarde automatique dans le `localStorage` du navigateur.

## La Maison

Les chats de la Maison sont des squelettes articulés vus de profil (`src/cat/rig.ts`) : quatre pattes à deux segments placées par cinématique inverse, une tête et une queue en chaîne de segments. La marche, le trot et le galop suivent un vrai cycle de pas.

Sans qu'on les touche, les chats vivent leur vie : ils mangent à la gamelle, font la sieste sur le coussin, se font les griffes, jouent avec la pelote, se font des câlins, se lavent entre eux ou se courent après. Taper le sol les appelle, taper la pelote la lance.

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/data/cats.ts` | **Les 100 chats** : nom, rareté, description, apparence. Une ligne par chat. |
| `src/data/rarities.ts` | Raretés, couleurs et probabilités. |
| `src/data/types.ts` | Options d'apparence disponibles (motifs, silhouettes, yeux, accessoires). |
| `src/cat/CatSvg.tsx` | Générateur SVG paramétrable qui dessine chaque chat. |
| `src/game/state.ts` | Logique : coffres, timer, doublons, âmes, sauvegarde. |
| `src/game/feedback.ts` | Sons synthétisés (Web Audio) et vibrations. |
| `src/tabs/` | Les 3 onglets : Maison, Collection, Ouverture. |
| `src/ui/ChestReveal.tsx` | Mise en scène d'ouverture de coffre. |

### Ajouter un chat

Dans `src/data/cats.ts`, copier une ligne et l'adapter. Pour voir tous les chats d'un coup pendant le développement, ouvrir `http://localhost:5173/?gallery`, et pour voir toutes les poses d'un chat articulé : `/?rig=kumo`.

```ts
cat('Patapouf', 'commun', 'Un gros câlin sur pattes.', { fur: F.gris, pattern: 'tigre', mark: F.fumee, eyes: E.ambre, body: 'gros' }),
```

L'identifiant est dérivé du nom : renommer un chat le retire des sauvegardes existantes.
