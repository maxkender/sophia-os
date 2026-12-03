# Podz 56 — Remakes @bittersheeps (Sophia)

Atelier du podz 56, lancé par Adrien le 02/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des listes pour lycéens de
[@bittersheeps](https://www.tiktok.com/@bittersheeps) (« passion project
ideas for high schoolers »), **sans IA** : SES slides carrées au pixel près,
ses textes effacés et réécrits à la main dans les 7 langues du palier 1, en
Archivo Narrow, en minuscules, son mot clé en couleur. Ses personnages sous
licence (Sylvanian, Smiski, Pusheen, Korilakkuma…) sont remplacés par de vrais
objets du Met (netsuke du domaine public, détourés sans IA). Sa slide d'appli
devient la **slide Sophia** ; sans slide d'appli, un point est ajouté au
milieu de sa liste : une phrase vraie sur Sophia et son logo. Les slides
finies partent au label `bitter_sophia` (Sophia seule, 0915). Infra reprise
des podz 41 (noah) et 38 (ivy, objets du Met).

```
atelier/
  api.ts            constantes du podz (remakes_bitter, Sophia, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses textes effacés et réécrits, ses images remplacées, le logo de Sophia
  polices.ts        Archivo Narrow (OFL) : regular, italique, medium
  cli-reprendre.ts  ses slides d'un post (cache de la veille, ou un dossier) dans images/siennes/<post>/
  cli-zones.ts      propose les zones d'une slide (blocs de texte, images), avec un aperçu
  cli-objet.ts      cherche et détoure un objet du Met (domaine public) dans images/objets/
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/sophia/      l'icône de Sophia
images/siennes/     ses slides, par post (1080 × 1080)
images/objets/      les objets du Met qui remplacent ses personnages sous licence
posts/bs-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
