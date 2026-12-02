# Podz 46 — Remakes @recetassaludables_3 + @diyetteyz (Calyra)

Atelier du podz 46, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse les deux comptes modèles.

## Ce qu'il fait

Des remakes des diaporamas de repas sains de
[@recetassaludables_3](https://www.tiktok.com/@recetassaludables_3) (en
espagnol : le jour et les aliments écrits sur la photo) et de
[@diyetteyz](https://www.tiktok.com/@diyetteyz) (en turc : des collages de
quatre repas, une phrase au centre), **sans IA** : LEURS photos au pixel
près, leurs textes effacés (retouche des seuls pixels du texte, ou la photo
recopiée d'à côté, sa lumière raccordée) et réécrits à la main dans les 7
langues du palier 1, dans leur style. Une **slide Calyra est ajoutée à la
fin** de chaque post (demande d'Adrien du 01/12) : des photos de la banque de
l'OS, la vraie capture de l'appli (libellés traduits) et une phrase vraie
(l'appli estime les calories et les macros d'une photo du plat). Les slides
finies partent au label `recetas_calyra` (Calyra seule, 0905). Infra reprise
du podz 42.

```
atelier/
  api.ts            constantes du podz (remakes_recetas, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : leur slide, leurs textes retouchés et réécrits, la slide ajoutée, la capture de Calyra traduite
  polices.ts        Oswald, DM Serif Display, TikTok Sans (OFL)
  cli-source.ts     leurs slides d'un post (cache de la veille) dans images/source/<post>/, à 1080 de large
  cli-zones.ts      repère leurs textes sur une grille, ou trace les zones d'un post
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (fond transparent) et son logo
images/source/      leurs slides, par post (1080 de large)
images/banque/      les photos de la banque des slides Calyra ajoutées
posts/rc-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  leurs 30 posts les plus vus, par compte : la preuve
```
