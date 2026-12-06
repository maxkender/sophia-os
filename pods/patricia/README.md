# Podz 45 — Remakes @patricia_iz1 (Calyra)

Atelier du podz 45, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des séances de musculation de
[@patricia_iz1](https://www.tiktok.com/@patricia_iz1), **sans IA** : SES
images au pixel près (sa couverture en salle de sport, ses illustrations
d'exercices), ses textes effacés (retouche des seuls pixels du texte) et
réécrits à la main dans les 7 langues du palier 1, en TikTok Sans comme le
texte de TikTok qu'elle pose. Ses posts n'ont pas de slide d'appli : le
podz **ajoute une page Calyra** au milieu de la séance, dans son style (fond
blanc, son texte, la vraie capture de l'appli, libellés traduits). Les
slides finies partent au label `patricia_calyra` (Calyra seule, 0904).
Infra reprise du podz 42.

```
atelier/
  api.ts            constantes du podz (remakes_patricia, Calyra, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses textes retouchés et réécrits, la page Calyra ajoutée
  polices.ts        TikTok Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) posées en 1080 × 1920 dans images/source/<post>/
  cli-zones.ts      repère ses textes sur une grille, ou trace les zones d'un post
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/calyra/      la capture de l'accueil de Calyra (fond transparent) et son logo
images/source/      ses slides, par post (1080 × 1920)
posts/pa-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 29 posts : la preuve
```
