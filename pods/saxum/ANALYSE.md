# @project.saxum — analyse (relevé du 01/12)

60 posts relevés (Apify, 01/12), tous des diaporamas en anglais, un par jour
depuis le 14/09. 5,2 k abonnés mais des tubes : 888,1 k, 761,7 k, 665 k vues.
Un compte de soin de la peau pour hommes (« The new standard in men's
skincare », un lien vers sa communauté Telegram en bio).

## Ses deux familles

| Famille | Exemples | Vues | Pour ce podz ? |
| --- | --- | --- | --- |
| Listes de produits de soin | « How to ascend each feature (eye edition) » (07/10), « How to glow up (top 5 products apt) » (23/09), « Top 5 skin products (of all time) » (15/09) | 888,1 k, 761,7 k, 665 k | **Pas encore** : une marque lisible sur chaque photo (The Ordinary, Garnier, Kirkland, Lumify, NYX, Differin…) et des médicaments (trétinoïne, minoxidil, collyre) |
| Listes de conseils de glow-up | « Glow up tips for white guys (best tips of all time) » (25/11), « Glow up tips for black guys » (27/11), « How to debloat in 24H » (01/10) | 213,5 k, 108,4 k, 57,8 k | **Oui** |

## Son gabarit

- 2160 × 2878 (3:4), ramené à 1080 × 1440 par `npm run source`.
- Chaque slide est une **grille de quatre photos** : en fait DEUX photos,
  chacune posée deux fois en diagonale (haut-gauche = bas-droite, haut-droite
  = bas-gauche), décalées de 1080 × 1440 pile. Sa couverture : quatre
  photos d'hommes différentes.
- Sa légende au centre, sur la ligne qui sépare les photos du haut et celles
  du bas, en **blanc cerclé de noir** (le texte de TikTok, TikTok Sans
  Medium) : 55 px sur ses slides (« Debloat with lemon balm »), 71 px sur
  sa couverture (« Glow up tips for white guys »), et une petite ligne entre
  parenthèses dessous (45 px, « (best tips of all time) »). Mesuré par
  `npm run zones -- … --ancien "<son texte>"`.
- Pas de numéro sur ses listes de conseils, pas de slide de fin.
- Ses à-côtés à retirer : « join our free community link in bio 🔗 » en
  rouge sur une photo, un filigrane @ sur une photo de coupe de cheveux.

## Ce qui se refait sans IA

Ses légendes sont toujours sur les cases du HAUT (ou, pour la petite ligne,
en haut des cases du BAS) : la même photo, propre, est dans l'autre case de
la diagonale. On l'efface en recopiant cette case (zone `copie`), au pixel
près. Sa couverture (quatre photos différentes) : son texte est redessiné
en masque, à sa taille et à sa place mesurées, et retouché de ses voisins.

## L'angle de Calyra

Ses conseils parlent déjà d'assiette (« Debloat with lemon balm », son
« 24H debloating guide » et sa grille « High protein, low carb meal ») :
une page « Eat healthy and track your carbs » s'y glisse naturellement. Elle
reprend SA grille de repas (œufs brouillés, tartines d'avocat, fruits rouges)
et cite l'appli dans sa petite ligne entre parenthèses : « (I snap my plate
in the Calyra app: it estimates the carbs, protein and fat for me) ». Sans
logo ni capture (Adrien, 01/12).
