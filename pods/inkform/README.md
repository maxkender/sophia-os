# Podz 44 — Remakes @inkform.fit (Calyra)

Atelier du podz 44, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des guides de musculation pour femmes de
[@inkform.fit](https://www.tiktok.com/@inkform.fit), **sans IA** : SES
slides au pixel près (son personnage dessiné, ses icônes, ses illustrations
d'exercices), ses textes effacés sur son fond crème uni et réécrits à la
main dans les 7 langues du palier 1, avec ses polices. Sa slide de pub (une
autre appli) devient la **slide Calyra**, juste après sa slide nutrition :
son personnage tient la vraie capture de l'appli, libellés traduits. Les
slides finies partent au label `inkform_calyra` (Calyra seule, 0903). Infra
reprise des podz 40 à 42.

```
atelier/
  api.ts            constantes du podz (remakes_inkform, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses textes effacés et réécrits (pastilles, titres, items, textes), la capture de Calyra traduite
  polices.ts        Barlow Condensed, Nunito Sans, Abril Fatface, Montserrat, TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/, en 1080 × 1440
  cli-zones.ts      propose ses blocs de texte sur une grille
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (fond transparent) et son logo
images/source/      ses slides, par post (1080 × 1440)
posts/ik-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 9 posts : la preuve
```
