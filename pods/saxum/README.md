# Podz 52 — Remakes @project.saxum (Calyra)

Atelier du podz 52, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des listes de glow-up pour hommes de
[@project.saxum](https://www.tiktok.com/@project.saxum) (« Glow up tips for
white guys (best tips of all time) »), **sans IA** : SES grilles de photos au
pixel près, ses légendes effacées (la même photo, propre, recopiée depuis
l'autre case de sa diagonale) et réécrites à la main dans les 7 langues du
palier 1, en TikTok Sans Medium blanc cerclé de noir comme chez lui ; ses
marques effacées. Une page **« Eat healthy and track your carbs »** est
ajoutée au milieu de chaque post (demande d'Adrien du 01/12) : une de ses
grilles de repas et une petite ligne qui cite l'appli Calyra, **sans logo ni
capture**. Les slides finies partent au label `saxum_calyra` (Calyra seule,
0911). Infra reprise des podz 40 à 45.

```
atelier/
  api.ts            constantes du podz (remakes_saxum, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : ses cases recopiées, ses marques effacées, ses légendes réécrites
  polices.ts        TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) en 1080 × 1440, sa grille coupée à 540 × 720
  cli-zones.ts      ses cases en double, ses textes repérés et mesurés, ou les zones d'un post tracées
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
images/source/      ses slides, par post (1080 × 1440)
posts/sx-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
