# Podz 43 — Remakes @theyesmethod (Calyra)

Atelier du podz 43, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des listes de repas de [@theyesmethod](https://www.tiktok.com/@theyesmethod)
(« 5 low-calorie dinners for colder, darker nights »), **sans IA** : SES photos
au pixel près, ses pastilles roses réécrites à la main dans les 7 langues du
palier 1, en League Spartan comme chez elle. Sa slide de méthode devient la
**slide Calyra**, au milieu du post : la vraie carte calories et macros de
l'appli (libellés traduits), son logo, et une phrase vraie sur Calyra. Les
slides finies partent au label `yes_calyra` (Calyra seule, 0902). Infra
reprise des podz 40 à 42.

```
atelier/
  api.ts            constantes du podz (remakes_yesmethod, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses pastilles vidées et réécrites, le panneau Calyra
  polices.ts        League Spartan, TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/
  cli-zones.ts      repère ses pastilles roses, ou trace les zones d'un post
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (sa carte calories et macros) et son logo
images/source/      ses slides, par post (1080 × 1350)
posts/ym-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
