# Podz 49 — Remakes @psychlab0 (Sophia)

Atelier du podz 49, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des « sujets à explorer » de [@psychlab0](https://www.tiktok.com/@psychlab0)
(« psychology topics to explore when you're bored », 539,3 k vues), **sans
IA** : SES slides au pixel près, ses textes réécrits à la main dans les 7
langues du palier 1, en Playfair Display italique et Cormorant Garamond comme
chez lui, sur SON fond propre (sa même photo prise sur ses autres slides, où
le texte est ailleurs : `npm run fond`). Un point au milieu de sa liste devient
la **slide Sophia** : sa photo de livres, le logo de Sophia et une phrase vraie
sur l'appli. Les slides finies partent au label `psychlab_sophia` (Sophia
seule, 0908). Infra reprise des podz 41 et 42.

```
atelier/
  api.ts            constantes du podz (remakes_psychlab, Sophia, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, son fond propre sous nos textes, le logo de Sophia, le flou
  polices.ts        Playfair Display italique, Cormorant Garamond (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/<n>.jpg
  cli-fond.ts       son fond sans texte, refait de ses slides (images/fond/<nom>.jpg et sa provenance)
  cli-zones.ts      repère ses lignes de texte, ou trace les zones d'un post
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/sophia/      l'icône de Sophia (son logo)
images/source/      ses slides, par post (1080 × 1920)
images/fond/        ses fonds propres (livres, couverture-psych) et leur provenance
posts/ps-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses posts les plus vus : la preuve
```
