# Podz 47 — Remakes @coolgirllegacy (Artura)

Atelier du podz 47, lancé par Adrien le 01/12 au **palier 1** (7 langues).
Module **isolé** du reste de l'OS : ses propres dépendances (`package.json`),
aucun import depuis `src/` ni `supabase/`. L'agent suit `AGENT.md` ;
`ANALYSE.md` analyse le compte modèle.

## Ce qu'il fait

Des remakes des listes de
[@coolgirllegacy](https://www.tiktok.com/@coolgirllegacy) (« topics to
research when you're bored », ses listes d'habitudes), **sans IA** : SES
photos au pixel près, ses cartes blanches redessinées par-dessus les
siennes, ses titres et paragraphes effacés (retouche des seuls pixels clairs
du texte) et réécrits à la main dans les 7 langues du palier 1. Un de ses
points devient le **conseil Artura**, au milieu de sa liste : la carte
« Art » avec « Tip: … use an app like Artura… » et le logo, ou l'habitude
« learning one masterpiece a day ». Les slides finies partent au label
`coolgirl_art` (Artura seule, 0906). Infra reprise du podz 42.

```
atelier/
  api.ts            constantes du podz (remakes_coolgirl, Artura, les 7 langues), appels à la fonction `pods`
  slides.ts         le rendu : sa slide, ses cartes redessinées, ses textes retouchés et réécrits, le logo d'Artura
  polices.ts        Inter, Playfair Display, Open Sans (OFL)
  cli-source.ts     ses slides d'un post (cache de la veille) dans images/source/<post>/, en 1080 × 1350
  cli-zones.ts      repère ses cartes (au pixel près, avec la taille de ses puces) et ses textes, ou trace les zones d'un post
  cli-photos.ts     cherche et garde une photo de la banque de l'OS
  cli-*.ts          veille, rendu, livrer, etat, boite
assets/artura/      le logo d'Artura (jamais une capture de l'appli)
images/source/      ses slides, par post (1080 × 1350)
posts/cg-NNN.json   les remakes (versionnés) : zones et textes dans les 7 langues
sources/manifeste.json  ses 30 posts les plus vus : la preuve
```
