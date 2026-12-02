# Podz 41 — Remakes @noah.growth (Sophia)

Atelier du podz 41, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des diaporamas de développement personnel de
[@noah.growth](https://www.tiktok.com/@noah.growth) (« 10/10 habits of a
dangerous man »), **sans IA** : SES slides au pixel près (son moine, ses
tableaux, ses photos), ses textes effacés sur son fond blanc et réécrits à la
main dans les 7 langues du palier 1, en TikTok Sans. Ses images de
célébrités ou de marques sont remplacées (ses autres images, la banque de
l'OS). Sa slide d'appli (Wondering) devient la **slide Sophia** : son idée,
une phrase vraie sur Sophia et son logo. Les slides finies partent au label
`noah_sophia` (Sophia seule, 0900). Infra reprise du podz 40.

```
atelier/
  api.ts            constantes du podz (remakes_noah, Sophia, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses textes effacés et réécrits, ses images remplacées, le logo de Sophia
  polices.ts        TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/
  cli-zones.ts      propose les zones d'une slide (blocs de texte, images), avec un aperçu
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/sophia/      l'icône de Sophia
images/source/      ses slides, par post (1080 × 1350)
images/banque/      les photos de la banque qui remplacent ses célébrités
posts/nh-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
