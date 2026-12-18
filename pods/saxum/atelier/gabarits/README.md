# Gabarits des comptes modèles

## @sharp_skincare (monté le 16/12, premier post : sx-016)

Son format : des slides de 750 × 1000 (`npm run source` les ramène à 1080 × 1440). Chaque slide a 4 photos **différentes**, sans doublons. Il écrit un titre et un paragraphe par-dessus sa rangée du bas. Sa coupure verticale n'est pas toujours à 540 : selon la slide, elle va de 519 à 545.

Le gabarit (`sharp_skincare.cjs`, qui écrit `posts/sx-0xx.json`) :

- **`T` / `R` : les photos du haut.** Elles sont gardées et recadrées sur leur vraie coupure, au-dessus de son titre quand celui-ci mord sur elles.
- **`diag` : la rangée du bas.** Elle est refaite en diagonale (TL→BR, TR→BL), car ses paragraphes ne s'effacent pas proprement sur des photos.
- **`rec` : une photo du bas recadrée sous son texte.** On la prend quand une photo du haut porte une marque (ses pots de Vaseline, ses tubes La Roche-Posay) ou quand la couverture a besoin d'une autre photo.
- **Le texte (mode texte)** reprend son titre et son paragraphe, en anglais. La slide Calyra va au milieu.
- **Les marques** sont nettoyées avec `atelier/nettoie.py`. C'est un remplissage par diffusion, sans IA :
  - masques `sombres` / `clair` (relatifs au fond local), `rouge` (les annotations rouges) ou `tout` (fond uni seulement) ;
  - formes en boîte, en tube incliné ou en polygone.

  Les cases nettoyées vont dans `images/source/<post>/cellule-*.jpg`, puis entrent dans le post par une zone `image` (`sharp_skincare.cellules.json`).

### Variante « texte sur noir » (`sharp_skincare_texte_noir.cjs`, sx-017)

Certains de ses posts ont une autre mise en page : sa photo en haut à gauche, son paragraphe sur fond noir en haut à droite, deux photos en bas et son titre au milieu (vers y 700–780).

- On garde sa photo du haut, coupée au-dessus de son titre.
- On prend ses photos du bas recadrées sous son titre (`rec`, `y0` vers 760–810).
- **`tri`** : 3 photos, celle du haut répétée en diagonale.
- **`deux`** : 2 photos du bas, en diagonale.

Les filigranes de comptes tiers (un nom d'utilisateur écrit sur la photo) sont effacés avec `nettoie.py`.

### Variante « infographies » (`sharp_skincare_infographies.cjs`, sx-018)

Certains de ses posts sont faits d'infographies couvertes de texte en haut, et de ses puces écrites sur des photos assombries en bas. On garde ses photos propres, avec un zoom (`Z`) pour une 2e case. Une étape sans photo propre prend une de nos grilles déjà propres, de lui ou de @project.saxum, sans rien écarter.
