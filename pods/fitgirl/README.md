# Podz 50 — Remakes @fitgirlglowup (Calyra)

Atelier du podz 50, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des infographies de musculation de [@fitgirlglowup](https://www.tiktok.com/@fitgirlglowup)
(« How to grow your glutes properly », 1,1 M de vues), **sans IA** : SES slides
au pixel près (ses planches d'anatomie, ses exercices dessinés), ses textes
effacés sur son fond lavande et réécrits à la main dans les 7 langues du
palier 1, dans ses polices (League Gothic, Great Vibes, Nunito). Sa slide
d'appli (une appli de suivi d'entraînement) devient la **slide Calyra**, au
milieu du post : la vraie capture de l'appli à la place de son téléphone
(libellés traduits) et un témoignage (« What actually changed things for me:
tracking my plates with the Calyra app. »). Les slides finies partent au label
`fitgirl_calyra` (Calyra seule, 0909). Infra reprise des podz 42 et 44.

```
atelier/
  api.ts            constantes du podz (remakes_fitgirl, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : ses textes effacés puis réécrits, la capture de Calyra
  polices.ts        League Gothic, Great Vibes, Nunito, TikTok Sans (OFL)
  cli-reprendre.ts  ses slides d'un post (cache de la veille) dans images/siennes/<post>/
  cli-zones.ts      repère ses textes, ou trace les zones d'un post sur sa slide rendue
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (sa carte calories et macros) et son logo
images/siennes/     ses slides, par post (1080 × 1920)
posts/fg-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
