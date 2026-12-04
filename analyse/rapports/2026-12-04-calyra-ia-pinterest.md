# Analyse du 2026-12-04 : Calyra, posts tout IA ou mélange Pinterest et IA ?

Données : base de prod, posts mûrs du 15/10 au 01/12, hors rappels.
**Réserve : la base ne sait pas dire quelles images sont générées par IA**
(voir « Mesure impossible »). Tout ce qui suit est une piste, pas une preuve.

## En bref

- **Aucun post Calyra n'a encore utilisé d'image IA ni Pinterest.** Les 242
  posts mûrs sont des imports, avec les images des TikToks sources.
- **Sur Sophia, l'IA ne fait ni gagner ni perdre.** Les podz à photos Seedream
  et les podz sans IA sont tous entre 0,9 et 1,05 de r. Ce qui sépare les
  podz, c'est le format et le compte copié, pas l'origine des images.
- **Les « images finies » des podz font 0,79 × les imports, sur les mêmes
  comptes** (45 comptes qui postent les deux, 1 164 contre 1 681 posts ; à
  10 k ou plus : 1,5 % contre 2,3 %). Ces images finies sont avec ou sans IA,
  donc ça ne dit rien de l'IA.
- **Pinterest** : 932 images importées le 19/11 (#1927), toutes pour des labels
  running (classic_girl_run 314, clean_girl_run 313, male_run 305). Elles n'ont
  jamais été utilisées dans un post. classic_girl_run et clean_girl_run servent
  Calyra, mais leurs comptes n'ont encore aucun créneau.
- **Le 07/12 donne une comparaison naturelle.** Les podz Calyra à Seedream
  (atala, built, maya : 88 contenus) et les podz sans IA (kai, inkform,
  fitgirl, recetas, radiant, patricia, kitty, yesmethod, zayn, modernman,
  louaannee, saxum : environ 70 contenus) démarrent le même jour, sur des
  comptes qui sortent tous du warm-up le 06/12.

## Podz Sophia, Artura et micabo (r compte, 50 jours)

| Images | Podz | Posts | r médian | Vues médianes | ≥ 10 k |
| --- | --- | --- | --- | --- | --- |
| Seedream + tableaux | dorian | 153 | 1,03 | 1 065 | 9,2 % |
| Seedream (fond) + Met | highlevel (Artura) | 49 | 0,99 | 596 | 10,2 % |
| Photos Seedream | appshelf | 27 | 1,03 | 207 | 0 % |
| Couvertures Seedream | inspogirly | 44 | 0,97 | 1 068 | 0 % |
| Stickers Seedream | studyingsmiski | 132 | 0,89 | 280 | 0 % |
| Mascotte générée | kaja | 95 | 0,99 | 586 | 0 % |
| Sans IA (siennes) | sagace | 239 | 1,00 | 1 847 | 5,9 % |
| Sans IA | mentalapp | 282 | 1,04 | 1 028 | 2,5 % |
| Sans IA (banque, Met) | mariadiana (Artura) | 72 | 0,95 | 546 | 0 % |
| Banque | tracey (Artura) | 108 | 1,01 | 609 | 0,9 % |
| Vraies vidéos YouTube | fathom | 730 | 0,96 | 790 | 2,7 % |

Un podz a ses propres comptes : le r d'un podz vaut donc à peu près 1 par
construction. Les vues médianes et le % à 10 k ou plus dépendent surtout de
ces comptes. Avec les deux mesures, aucun écart lié à l'IA.

## Mesure impossible aujourd'hui

`media_library.source = 'genere_ia'` (78 757 images) ne veut pas dire « image
IA ». Les slides finies des podz sans IA (mariadiana, saxum, louaannee) y sont
marquées aussi. Seuls `pinterest` (932) et `nettoye_reference` (51 623) sont
fiables. Aucun passage ne porte un `media_id` Pinterest ou `nettoye_reference`.

## Pour Calyra

1. **Ne pas passer en tout IA par défaut** : sur Sophia, rien ne montre un
   gain. Le choix se joue sur le coût, le stock et le risque.
2. **Le risque est plus fort sur Calyra** :
   - la promesse de l'appli, c'est la photo d'une vraie assiette : un plat
     généré qui « fait IA » abîme la crédibilité ;
   - des corps générés sur un sujet de poids et d'image du corps posent problème
     (garde-fous de pods/CALYRA.md) ;
   - TikTok demande d'étiqueter les contenus IA réalistes (risque de visibilité
     à vérifier) ;
   - Pinterest est plein d'images IA (« Meta AI ») : un « mix Pinterest » sans
     tri devient du tout IA déguisé.
3. **Le mélange qui tient la route** :
   - le réel pour ce qui doit être cru : plats, corps, couvertures
     (`nettoye_reference`, Pinterest trié à l'œil comme chez mariadiana) ;
   - l'IA pour le neutre : objets détourés, décors, rendus anatomiques façon
     maya, stickers.
4. **Le mesurer au lieu d'en débattre** :
   - le 10/12, comparer les podz Seedream aux podz sans IA sur Calyra (vues
     médianes, % ≥ 1 k et ≥ 10 k, sur les mêmes jours et des comptes de même
     âge) ;
   - en parallèle, brancher les 932 images Pinterest des labels running sur un
     petit lot de posts.

## À proposer (hors analyse, à valider)

| Action | Qui | Comment on saura |
| --- | --- | --- |
| Marquer les images vraiment générées : une source `rendu_podz` pour les slides finies, ou un booléen `images_ia` sur `contenus` rempli par les podz | moteur | posts par origine d'image, r compte |
| Utiliser la banque Pinterest des labels running quand leurs comptes sortent du warm-up | moteur, podz | passages avec un `media_id` Pinterest |
| Comparatif du 10/12 : podz Seedream contre podz sans IA (Calyra) | analyste | `11` filtré sur les labels Calyra |
