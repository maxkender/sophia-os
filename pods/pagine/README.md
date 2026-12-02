# Podz 54 — Remakes @pagine.disciplina (Sophia)

Atelier du podz 54, lancé par Adrien le 02/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des pages de texte de [@pagine.disciplina](https://www.tiktok.com/@pagine.disciplina)
(« 11 missioni da fare con la tua migliore amica prima dei 30 anni », 139,3 k
vues), **sans IA** : SES slides au pixel près, son texte effacé (la zone
refaite de son papier : son éclairage et son grain, pris sur la même slide)
puis réécrit à la main dans les 7 langues du palier 1, en Liberation Serif
(le Times, OFL), à sa place et à sa taille. Sa slide d'appli (BedOut, au
milieu de sa liste) devient la **slide Sophia** : une mission à sa façon, la
phrase vraie sur l'appli, sans logo (Adrien, 02/12), à la place de son icône. Les
slides finies partent au label `pagine_sophia` (Sophia seule, 0913). Infra
reprise des podz 41 et 49.

```
atelier/
  api.ts            constantes du podz (remakes_pagine, Sophia, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, son texte effacé (son papier refait), notre texte (plus de logo de Sophia depuis le 02/12)
  polices.ts        Liberation Serif (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/<n>.jpg
  cli-zones.ts      repère ses lignes de texte : le bloc et la zone à effacer
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/sophia/      l'icône de Sophia (son logo)
images/source/      ses slides, par post (1080 de large)
posts/pg-NNN.json   les remakes (versionnés) : zones, blocs et textes dans les 7 langues
sources/manifeste.json  ses posts les plus vus : la preuve
```
