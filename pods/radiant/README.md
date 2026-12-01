# Podz 51 — Remakes @radiantnova7 (Calyra)

Atelier du podz 51, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des diaporamas « healthy meals ideas » de
[@radiantnova7](https://www.tiktok.com/@radiantnova7), **sans IA** : SES
slides au pixel près (la couverture en trois photos, puis un repas par slide :
le plat, son nom, une phrase, ses ingrédients en vignettes), ses textes
effacés par retouche (seuls les pixels de ses lettres et leur halo, refaits
par diffusion, le grain du fond redonné) et réécrits à la main dans les 7
langues du palier 1, en Figtree et TikTok Sans comme chez elle. Puis une
**page Calyra ajoutée à la fin** (demande d'Adrien), dans son gabarit : la
vraie capture de l'appli à la place du plat, libellés traduits, « How I track
it » et une phrase vraie, le logo en vignette. Les slides finies partent au
label `radiant_calyra` (Calyra seule, 0910). Infra reprise des podz 42 et 43.

```
atelier/
  api.ts            constantes du podz (remakes_radiant, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses textes retouchés et réécrits, la page Calyra ajoutée
  polices.ts        Figtree, TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/, en 1080 × 1920
  cli-zones.ts      repère ses textes noirs et leur encre sur une grille, ou trace les zones d'un post
  cli-rendu.ts      rend un post et ses planches (`--efface` : ses textes effacés seuls, pour vérifier)
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (fond transparent) et son logo
images/source/      ses slides, par post (1080 × 1920)
posts/rn-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
