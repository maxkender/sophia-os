# Podz 65 — Remakes @victoire.km24 (Sophia)

Atelier du podz 65, lancé par Adrien le 10/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md`.

## Ce qu'il fait

Des remakes des pages de texte de [@victoire.km24](https://www.tiktok.com/@victoire.km24)
(« 11 missions à faire avec tes parents tant qu'ils sont là », 285,5 k vues),
**sans IA** : SES slides au pixel près, son texte effacé (la zone refaite de
son papier : son éclairage et son grain, pris sur la même slide) puis réécrit
à la main dans les 7 langues du palier 1, en Liberation Serif (le Times, OFL),
à sa place et à sa taille. Sa slide d'appli (BedOut, au milieu de sa liste)
devient la **slide Sophia** : « lis UN cours par jour », un point à sa façon
dont la fin dit la phrase vraie sur l'appli, sans logo ni capture. Les slides
finies partent au label `victoire_sophia` (Sophia seule, 1077). Atelier repris
du podz 54 (@pagine.disciplina, le même réseau en italien).

```
atelier/
  api.ts            constantes du podz (remakes_victoire, Sophia, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, son texte effacé (son papier refait), notre texte
  polices.ts        Liberation Serif (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/<n>.jpg
  cli-zones.ts      repère ses lignes de texte : le bloc et la zone à effacer
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/sophia/      l'icône de Sophia (plus posée sur les slides)
images/source/      ses slides, par post (1080 de large)
posts/vk-NNN.json   les remakes (versionnés) : zones, blocs et textes dans les 7 langues
```
